import React from "react";
import { describe, expect, it } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { server } from "@/test/server";
import Promotion from "./Promotion";

const base = "http://api.test/api/frebbys/v1";
const renderIt = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })}>
      <MemoryRouter>
        <Promotion />
      </MemoryRouter>
    </QueryClientProvider>
  );

const terms = [
  { _id: "t1", sessionId: "s1", name: "2025/2026 Term 3" },
  { _id: "t2", sessionId: "s2", name: "2026/2027 Term 1" },
];
const preview = {
  order: ["Class 1", "Class 2"],
  classes: [
    {
      levelId: "f1",
      levelName: "Class 1A",
      graduates: false,
      problem: "",
      promoteTo: { _id: "n2", name: "Class 2A", fee: null },
      repeatTo: { _id: "n1", name: "Class 1A", fee: 120 },
      owing: { total: 60, students: 1 },
      students: [
        { _id: "a", fullName: "AMA MENSAH", indexnumber: "S1", owing: 60, placedIn: "" },
        { _id: "b", fullName: "KOFI BOATENG", indexnumber: "S2", owing: 0, placedIn: "Class 2A" },
      ],
    },
  ],
};

// Handlers given first win, so a test can replace one of the defaults
const useHandlers = (extra = []) =>
  server.use(
    ...extra,
    http.get(`${base}/levels/class-order`, () => HttpResponse.json({ order: ["Class 1", "Class 2"], known: ["Class 1", "Class 2", "Class 3"] })),
    http.get(`${base}/terms`, () => HttpResponse.json(terms))
  );

const pickTerms = async () => {
  await userEvent.click(await screen.findByLabelText("From term"));
  await userEvent.click(await screen.findByRole("option", { name: "2025/2026 Term 3" }));
  await userEvent.click(screen.getByLabelText("Into term"));
  await userEvent.click(await screen.findByRole("option", { name: "2026/2027 Term 1" }));
};

describe("promotion screen", () => {
  it("shows the class order and offers classes that are not in it yet", async () => {
    useHandlers();
    renderIt();
    expect(await screen.findByText("Class 2")).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: "Class 3" })).toBeInTheDocument();
  });

  it("saves a changed order", async () => {
    let sent;
    useHandlers([http.put(`${base}/levels/class-order`, async ({ request }) => ((sent = await request.json()), HttpResponse.json({ order: sent.order })))]);
    renderIt();
    await userEvent.click(await screen.findByRole("button", { name: "Move Class 2 up" }));
    await userEvent.click(screen.getByRole("button", { name: "Save order" }));
    await waitFor(() => expect(sent).toEqual({ order: ["Class 2", "Class 1"] }));
  });

  it("previews, asks for confirmation, and sends only the students not yet placed", async () => {
    let sent;
    useHandlers([
      http.post(`${base}/levels/promotion/preview`, () => HttpResponse.json(preview)),
      http.post(`${base}/levels/promotion`, async ({ request }) => ((sent = await request.json()), HttpResponse.json({ promoted: 1, repeated: 0, graduated: 0, alreadyPlaced: 0 }))),
    ]);
    renderIt();
    await pickTerms();
    expect(await screen.findByText("Class 1A (2)")).toBeInTheDocument();
    expect(screen.getByText("Already in Class 2A")).toBeInTheDocument();

    expect(screen.getByText(/Class 2A: no fee set yet · Class 1A: GHS 120.00 a term/)).toBeInTheDocument();
    expect(screen.getByText("GHS 60.00")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Review and confirm" }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("1 promoted")).toBeInTheDocument();
    expect(within(dialog).getByText(/No fee is set for Class 2A/)).toBeInTheDocument();
    expect(within(dialog).getByText(/still owe GHS 60.00 from earlier terms/)).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole("button", { name: "Promote students" }));

    await waitFor(() => expect(sent).toMatchObject({ confirm: true, fromTerm: "t1", toTerm: "t2", choices: [{ student: "a", action: "promote" }] }));
    expect((await screen.findAllByText(/1 promoted/)).length).toBeGreaterThan(0);
  });

  it("shows the server's reason when promotion is refused", async () => {
    useHandlers([
      http.post(`${base}/levels/promotion/preview`, () => HttpResponse.json(preview)),
      http.post(`${base}/levels/promotion`, () => HttpResponse.json({ message: "1 student(s) cannot be promoted as chosen. Nothing was changed." }, { status: 400 })),
    ]);
    renderIt();
    await pickTerms();
    await userEvent.click(await screen.findByRole("button", { name: "Review and confirm" }));
    await userEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Promote students" }));
    expect(await screen.findByText(/Nothing was changed/)).toBeInTheDocument();
  });

  it("says when the terms cannot be loaded", async () => {
    useHandlers([http.get(`${base}/terms`, () => HttpResponse.json({ message: "down" }, { status: 500 }))]);
    renderIt();
    expect(await screen.findByText(/could not load the terms/i)).toBeInTheDocument();
  });
});

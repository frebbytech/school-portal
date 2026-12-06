import React from "react";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { http, HttpResponse } from "msw";
import { server } from "@/test/server";
import AttendanceHistory from "./attendance-history";

vi.mock("@/context/AuthProvider", () => ({ useAuth: () => ({ user: { _id: "me" } }) }));

const base = "http://api.test/api/frebbys/v1";
const renderIt = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <AttendanceHistory />
    </QueryClientProvider>
  );

const registers = [
  { date: "2026-09-02", status: [{ _id: "me", status: "Present" }] },
  { date: "2026-09-03", status: [{ _id: "me", status: "Absent", reasonCode: "sick", reason: "Malaria" }] },
  { date: "2026-10-01", status: [{ _id: "me", status: "Absent" }] },
];

describe("student attendance history", () => {
  it("lists the marked days newest first with reasons", async () => {
    server.use(http.get(`${base}/attendances/level/me`, () => HttpResponse.json(registers)));
    renderIt();
    const rows = await screen.findAllByRole("row");
    expect(rows).toHaveLength(4); // header + 3 days
    expect(within(rows[1]).getByText(/1 Oct 2026/)).toBeInTheDocument();
    expect(within(rows[1]).getByText("No reason given")).toBeInTheDocument();
    expect(screen.getByText("Sick: Malaria")).toBeInTheDocument();
    expect(screen.getByText("3 of 3 recorded days")).toBeInTheDocument();
  });

  it("filters by status", async () => {
    server.use(http.get(`${base}/attendances/level/me`, () => HttpResponse.json(registers)));
    renderIt();
    await screen.findByText("Sick: Malaria");
    await userEvent.click(screen.getByLabelText("Status"));
    await userEvent.click(await screen.findByRole("option", { name: "Present" }));
    expect(screen.getByText("1 of 3 recorded days")).toBeInTheDocument();
    expect(screen.queryByText("Sick: Malaria")).toBeNull();
  });

  it("shows an empty message and a retry message instead of placeholder text", async () => {
    server.use(http.get(`${base}/attendances/level/me`, () => HttpResponse.json([])));
    const { unmount } = renderIt();
    expect(await screen.findByText(/No attendance has been recorded/)).toBeInTheDocument();
    unmount();
    server.use(http.get(`${base}/attendances/level/me`, () => HttpResponse.json({ message: "Down" }, { status: 500 })));
    renderIt();
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not load your attendance history");
  });
});

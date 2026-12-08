import React from "react";
import { describe, expect, it } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { server } from "@/test/server";
import AbsenceReasons from "./AbsenceReasons";

const base = "http://api.test/api/frebbys/v1";
const renderIt = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter>
        <AbsenceReasons />
      </MemoryRouter>
    </QueryClientProvider>
  );

const report = {
  range: { from: "2026-09-01T00:00:00.000Z", to: "2026-12-15T23:59:59.999Z" },
  totals: { days: 40, marked: 400, present: 380, absent: 20, withReason: 15, noReason: 5 },
  byReason: [
    { code: "sick", label: "Sick", count: 10 },
    { code: "travel", label: "Travel", count: 5 },
    { code: "", label: "No reason given", count: 5 },
  ],
  classes: [{ levelId: "L1", levelName: "Class 1A" }, { levelId: "L2", levelName: "Class 2A" }],
  byLevel: [{ levelId: "L1", levelName: "Class 1A", absent: 20, byReason: { sick: 10, travel: 5, "": 5 } }],
  topStudents: [{ _id: "s1", fullName: "Ama Mensah", levelName: "Class 1A", absent: 4 }],
};

describe("absence reasons report", () => {
  it("shows the counts by reason, class and student", async () => {
    server.use(http.get(`${base}/attendances/reasons-report`, () => HttpResponse.json(report)));
    renderIt();
    expect(await screen.findByText("5% of 400 marks")).toBeInTheDocument();
    expect(screen.getByText("Sick")).toBeInTheDocument();
    expect(screen.getByText("50%")).toBeInTheDocument(); // sick: 10 of 20
    expect(screen.getByText("Sick (10)")).toBeInTheDocument(); // the class's most common reason
    expect(screen.getByText("Ama Mensah")).toBeInTheDocument();
  });

  it("asks the server for the chosen period, and does not ask for a bad one", async () => {
    const seen = [];
    server.use(
      http.get(`${base}/attendances/reasons-report`, ({ request }) => {
        seen.push(new URL(request.url).search);
        return HttpResponse.json(report);
      })
    );
    renderIt();
    await screen.findByText("By reason");
    await userEvent.type(screen.getByLabelText("From"), "2026-10-05");
    await userEvent.type(screen.getByLabelText("To"), "2026-10-01");
    expect(await screen.findByText("The start date must not be after the end date.")).toBeInTheDocument();
    expect(seen.some((s) => s.includes("from=2026-10-05") && s.includes("to=2026-10-01"))).toBe(false);
  });

  it("says when nothing was recorded, and shows a retry message on failure", async () => {
    server.use(
      http.get(`${base}/attendances/reasons-report`, () =>
        HttpResponse.json({ ...report, totals: { days: 0, marked: 0, present: 0, absent: 0, withReason: 0, noReason: 0 } })
      )
    );
    const { unmount } = renderIt();
    expect(await screen.findByText("No attendance was recorded in this period.")).toBeInTheDocument();
    unmount();
    server.use(http.get(`${base}/attendances/reasons-report`, () => HttpResponse.json({ message: "Down" }, { status: 500 })));
    renderIt();
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not load the absence report");
  });

  it("asks for one class when it is chosen and offers the download buttons", async () => {
    const asked = [];
    server.use(
      http.get(`${base}/attendances/reasons-report`, ({ request }) => {
        asked.push(new URL(request.url).searchParams.get("level"));
        return HttpResponse.json(report);
      })
    );
    renderIt();
    expect(await screen.findByRole("button", { name: "Download by class (CSV)" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Download students (CSV)" })).toBeInTheDocument();
    await userEvent.click(screen.getByLabelText("Class"));
    await userEvent.click(await screen.findByRole("option", { name: "Class 2A" }));
    await waitFor(() => expect(asked).toContain("L2"));
  });
});

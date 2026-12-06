import React from "react";
import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { http, HttpResponse } from "msw";
import { server } from "@/test/server";
import AttendanceDashboard from "./attendance-dashboard";

vi.mock("@/context/AuthProvider", () => ({ useAuth: () => ({ user: { _id: "me" } }) }));
vi.mock("react-chartjs-2", () => ({ Bar: () => <div>bar chart</div>, Doughnut: () => <div>doughnut chart</div> }));

const base = "http://api.test/api/frebbys/v1";
const renderIt = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <AttendanceDashboard />
    </QueryClientProvider>
  );

describe("student attendance dashboard", () => {
  it("shows the student's real figures", async () => {
    server.use(
      http.get(`${base}/attendances/level/me`, () =>
        HttpResponse.json([
          { date: "2026-10-01", status: [{ _id: "me", status: "Present" }] },
          { date: "2026-10-02", status: [{ _id: "me", status: "Absent", reasonCode: "family", reason: "Cousin's wedding" }] },
        ])
      )
    );
    renderIt();
    expect(await screen.findByText("50%")).toBeInTheDocument();
    expect(screen.getByText("2 days recorded")).toBeInTheDocument();
    expect(screen.getByText(/Friday, 2 October 2026/)).toBeInTheDocument();
    expect(screen.getByText("Family matter: Cousin's wedding")).toBeInTheDocument();
  });

  it("says so when nothing is recorded, instead of showing made-up numbers", async () => {
    server.use(http.get(`${base}/attendances/level/me`, () => HttpResponse.json([])));
    renderIt();
    expect(await screen.findByText(/No attendance has been recorded/)).toBeInTheDocument();
  });

  it("shows a retry message when loading fails", async () => {
    server.use(http.get(`${base}/attendances/level/me`, () => HttpResponse.json({ message: "Down" }, { status: 500 })));
    renderIt();
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not load your attendance");
  });
});

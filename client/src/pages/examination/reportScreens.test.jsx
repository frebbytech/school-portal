import React from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { server } from "@/test/server";
import { UserContext } from "@/context/providers/UserProvider";
import { StudentContext } from "@/context/providers/StudentProvider";
import ViewExamsReports from "./ViewExamsReports";
import ViewExamsRecord from "./ViewExamsRecord";

vi.mock("react-to-print", () => ({ useReactToPrint: () => vi.fn() }));
vi.mock("react-window", () => ({
  FixedSizeList: ({ itemData, itemCount, children: Row }) => (
    <div>{Array.from({ length: itemCount }, (_, index) => <Row key={index} data={itemData} index={index} />)}</div>
  ),
}));
vi.mock("./ReportCard", () => ({ default: ({ student }) => <p>card {student?.fullName}</p> }));
vi.mock("./ViewScoreSheet", () => ({ default: () => null }));
vi.mock("./usePublishing", () => ({ usePublishing: () => ({ publication: null, active: false, starting: false, start: vi.fn() }) }));
vi.mock("./PublishStatus", () => ({ default: () => null }));
vi.mock("@/components/modals/PublishResultOption", () => ({ default: () => null }));
vi.mock("@/components/custom/CustomTitle", () => ({ default: ({ title }) => <h1>{title}</h1> }));
vi.mock("@/components/spinners/LoadingSpinner", () => ({ default: ({ value }) => <p>{value}</p> }));
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ session: { exams: { scorePreference: "40/60" } } }) }));

const base = "http://api.test/api/frebbys/v1";
const session = { sessionId: "s1", termId: "t1" };

const wrap = (ui, path) => (
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <UserContext.Provider value={{ session }}>
      <StudentContext.Provider value={{ studentDispatch: vi.fn(), studentState: {} }}>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route path="/:levelId/reports" element={ui} />
            <Route path="/exams" element={ui} />
          </Routes>
        </MemoryRouter>
      </StudentContext.Provider>
    </UserContext.Provider>
  </QueryClientProvider>
);

describe("class report cards", () => {
  it("says it could not load, rather than 'No Report Available'", async () => {
    server.use(http.get(`${base}/examinations/reports`, () => HttpResponse.json({ message: "boom" }, { status: 500 })));
    render(wrap(<ViewExamsReports />, "/L1/reports"));
    expect(await screen.findByText(/Could not load the reports/)).toBeInTheDocument();
    expect(screen.queryByText(/No reports are available/)).toBeNull();
  });

  it("says so when the class has no reports, and disables printing", async () => {
    server.use(http.get(`${base}/examinations/reports`, () => HttpResponse.json({ results: [] })));
    render(wrap(<ViewExamsReports />, "/L1/reports"));
    expect(await screen.findByText(/No reports are available for this class yet/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Print Reports" })).toBeDisabled();
  });

  it("shows a card per student when reports load", async () => {
    server.use(http.get(`${base}/examinations/reports`, () => HttpResponse.json({ results: [{ _id: "a", fullName: "Ama" }, { _id: "b", fullName: "Kofi" }] })));
    render(wrap(<ViewExamsReports />, "/L1/reports"));
    expect((await screen.findAllByText("card Ama")).length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: "Print Reports" })).toBeEnabled();
  });
});

describe("single exam record dialog", () => {
  it("shows the load failure, not 'No Student Record Available'", async () => {
    server.use(http.get(`${base}/examinations/E1`, () => HttpResponse.json({ message: "boom" }, { status: 500 })));
    render(wrap(<ViewExamsRecord />, "/exams?report=E1"));
    expect(await screen.findByText(/Could not load this report/)).toBeInTheDocument();
    expect(screen.queryByText("No Student Record Available")).toBeNull();
    expect(screen.getByRole("button", { name: "Print Report" })).toBeDisabled();
  });
});

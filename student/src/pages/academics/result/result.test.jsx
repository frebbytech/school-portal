import React from "react";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { http, HttpResponse } from "msw";
import { server } from "@/test/server";
import Result from "./result";

vi.mock("@/context/AuthProvider", () => ({
  useAuth: () => ({ session: { academicYear: "2026/2027", term: "Term 1" }, school_info: {}, user: { _id: "me" } }),
}));

const base = "http://api.test/api/frebbys/v1";
const renderIt = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={["/academics/result/e1"]}>
        <Routes>
          <Route path="/academics/result/:id" element={<Result />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );

const exam = (extra = {}) => ({
  fullName: "Ama Mensah",
  indexnumber: "A1",
  level: "Class 1",
  overallScore: 172,
  scorePercentage: 86,
  scores: [
    { subject: "Maths", classScore: 40, examsScore: 60, totalScore: 100, position: "1st", grade: "A", remarks: "Excellent" },
    { subject: "English", classScore: 30, examsScore: 42, totalScore: 72, position: "3rd", grade: "B", remarks: "Good" },
  ],
  entry: { completed: 2, total: 4, percent: 50, bestScoreSubject: { subject: "Maths", totalScore: 100 }, worstScoreSubject: { subject: "English", totalScore: 72 } },
  session: { class: "40", exams: "60" },
  ...extra,
});

describe("student result page", () => {
  it("shows the server's totals and the subject list, in student wording", async () => {
    server.use(http.get(`${base}/examinations/e1`, () => HttpResponse.json(exam())));
    renderIt();
    expect(await screen.findByText("86%")).toBeInTheDocument();
    expect(screen.getByText("172")).toBeInTheDocument(); // the server's overall score, not re-added here
    expect(screen.getByText("Maths (100)")).toBeInTheDocument();
    expect(screen.getByText("English (72)")).toBeInTheDocument();
    expect(screen.getByText(/Results are available for 2 of\s+4 subjects so far/)).toBeInTheDocument();
    expect(screen.queryByText(/Result Entry Progress/)).toBeNull();
    expect(screen.getByText("Excellent")).toBeInTheDocument();
  });

  it("shows dashes, not NaN or undefined, when nothing has been entered", async () => {
    server.use(
      http.get(`${base}/examinations/e1`, () =>
        HttpResponse.json(exam({ overallScore: 0, scorePercentage: null, scores: [], entry: { completed: 0, total: 0, percent: null } }))
      )
    );
    renderIt();
    expect((await screen.findAllByText("—")).length).toBeGreaterThanOrEqual(3);
    expect(document.body.textContent).not.toMatch(/NaN|undefined/);
  });

  it("shows a retry message when the result cannot be loaded", async () => {
    server.use(http.get(`${base}/examinations/e1`, () => HttpResponse.json({ message: "Not allowed" }, { status: 403 })));
    renderIt();
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not load this result");
  });
});

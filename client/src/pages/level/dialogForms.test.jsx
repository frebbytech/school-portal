import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import Swal from "sweetalert2";
import { server } from "@/test/server";
import { SchoolSessionContext } from "@/context/providers/SchoolSessionProvider";
import { UserContext } from "@/context/providers/UserProvider";
import AssignTeacher from "./AssignTeacher";
import EditSubject from "../subject/EditSubject";
import GradeRatingForm from "@/components/forms/GradeRatingForm";
import AddStudentRecord from "../course/AddStudentRecord";
import UpdateUserProfile from "@/components/dialog/UpdateUserProfile";

vi.mock("sweetalert2", () => ({ default: { fire: vi.fn() } }));
vi.mock("@/components/inputs/CustomDatePicker", () => ({
  default: ({ label, date }) => <p>{label}: {date ? "set" : "empty"}</p>,
}));

const base = "http://api.test/api/frebbys/v1";
const dispatch = vi.fn();
const client = () => new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
const lastAlert = () => dispatch.mock.calls.filter(([a]) => a?.type === "showAlert").at(-1)?.[0]?.payload;

const shell = (ui, { state, user, path = "/level/L1" } = {}) => (
  <QueryClientProvider client={client()}>
    <UserContext.Provider value={{ session: { exams: { scorePreference: "40/60" } }, user, updateAccessToken: vi.fn() }}>
      <SchoolSessionContext.Provider value={{ schoolSessionDispatch: dispatch, schoolSessionState: state }}>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route path="/level/:id" element={ui} />
            <Route path="/exams/:levelId" element={ui} />
          </Routes>
        </MemoryRouter>
      </SchoolSessionContext.Provider>
    </UserContext.Provider>
  </QueryClientProvider>
);

beforeEach(() => {
  dispatch.mockClear();
  Swal.fire.mockReset().mockResolvedValue({ isConfirmed: true });
});

describe("assign a class teacher", () => {
  const teachers = [
    { _id: "t1", fullname: "Ama Mensah", active: true },
    { _id: "t2", fullname: "Kofi Gone", active: false },
  ];

  it("offers only active teachers and asks to choose one before sending", async () => {
    let sent = false;
    server.use(
      http.get(`${base}/teachers`, () => HttpResponse.json(teachers)),
      http.put(`${base}/levels/assign-teacher`, () => { sent = true; return HttpResponse.json("ok"); })
    );
    render(shell(<AssignTeacher levelName="Basic 1" />, { path: "/level/L1?_at=1" }));
    await userEvent.click(screen.getByRole("button", { name: "Assign Teacher" }));
    expect(await screen.findByText("Choose a teacher")).toBeInTheDocument();
    expect(sent).toBe(false);

    await userEvent.click(screen.getByRole("combobox"));
    expect(await screen.findByText("Ama Mensah")).toBeInTheDocument();
    expect(screen.queryByText("Kofi Gone")).toBeNull();
  });

  it("shows the server's reason above the fields when the assignment is refused", async () => {
    server.use(
      http.get(`${base}/teachers`, () => HttpResponse.json(teachers)),
      http.put(`${base}/levels/assign-teacher`, () => HttpResponse.json({ message: "This class already has a teacher" }, { status: 400 }))
    );
    render(shell(<AssignTeacher levelName="Basic 1" />, { path: "/level/L1?_at=1" }));
    await userEvent.click(screen.getByRole("combobox"));
    await userEvent.click(await screen.findByText("Ama Mensah"));
    await userEvent.click(screen.getByRole("button", { name: "Assign Teacher" }));
    expect(await screen.findByText("This class already has a teacher")).toBeInTheDocument();
  });

  it("says when the teachers cannot be loaded", async () => {
    server.use(http.get(`${base}/teachers`, () => HttpResponse.json({ message: "boom" }, { status: 500 })));
    render(shell(<AssignTeacher levelName="Basic 1" />, { path: "/level/L1?_at=1" }));
    expect(await screen.findByText(/Could not load the teachers/)).toBeInTheDocument();
  });
});

describe("edit subject", () => {
  const state = { editSubject: { open: true, data: { _id: "s1", name: "Maths", code: "MTH", isCore: false } } };

  it("keeps Save off until something changes, then sends the whole record with the change", async () => {
    let body;
    server.use(http.put(`${base}/subjects`, async ({ request }) => { body = await request.json(); return HttpResponse.json("Subject updated"); }));
    render(shell(<EditSubject />, { state }));
    const save = screen.getByRole("button", { name: /save changes/i });
    expect(save).toBeDisabled();
    await userEvent.click(screen.getByLabelText("Core Subject"));
    expect(save).toBeEnabled();
    await userEvent.click(save);
    await waitFor(() => expect(body).toMatchObject({ _id: "s1", name: "Maths", code: "MTH", isCore: true }));
  });

  it("shows the server's reason in the dialog and keeps it open", async () => {
    server.use(http.put(`${base}/subjects`, () => HttpResponse.json({ message: "Code already used" }, { status: 400 })));
    render(shell(<EditSubject />, { state }));
    await userEvent.clear(screen.getByLabelText("Code"));
    await userEvent.type(screen.getByLabelText("Code"), "MATH");
    await userEvent.click(screen.getByRole("button", { name: /save changes/i }));
    expect(await screen.findByText("Code already used")).toBeInTheDocument();
    expect(screen.getByLabelText("Code")).toHaveValue("MATH");
  });
});

describe("grade rating row", () => {
  const add = vi.fn();
  beforeEach(() => add.mockClear());
  const fill = async (low, high, grade, remarks) => {
    await userEvent.type(screen.getByLabelText("Lowest Mark"), String(low));
    await userEvent.type(screen.getByLabelText("Highest Mark"), String(high));
    await userEvent.type(screen.getByLabelText("Grade"), grade);
    await userEvent.type(screen.getByLabelText("Remarks"), remarks);
  };

  it("adds a valid row (with numbers and an id) and clears the fields", async () => {
    render(<GradeRatingForm existing={[]} onAdd={add} />);
    await fill(80, 100, "A", "Excellent");
    await userEvent.click(screen.getByRole("button", { name: "Add" }));
    await waitFor(() => expect(add).toHaveBeenCalledTimes(1));
    expect(add.mock.calls[0][0]).toMatchObject({ lowestMark: 80, highestMark: 100, grade: "A", remarks: "Excellent" });
    expect(add.mock.calls[0][0].id).toBeTruthy();
    expect(screen.getByLabelText("Lowest Mark")).toHaveValue(null);
  });

  it("refuses a range that overlaps an existing grade, and says which", async () => {
    render(<GradeRatingForm existing={[{ grade: "A", lowestMark: 80, highestMark: 100 }]} onAdd={add} />);
    await fill(70, 85, "B", "Good");
    await userEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(await screen.findByText(/overlaps A/)).toBeInTheDocument();
    expect(add).not.toHaveBeenCalled();
  });

  it("asks for the missing fields", async () => {
    render(<GradeRatingForm existing={[]} onAdd={add} />);
    await userEvent.click(screen.getByRole("button", { name: "Add" }));
    expect((await screen.findAllByText("Required*")).length).toBeGreaterThan(0);
    expect(add).not.toHaveBeenCalled();
  });
});

describe("add a student's record", () => {
  const state = { addStudentResults: { open: true, grade: { ratings: [] }, data: { _id: "E1", course: { _id: "c1", subject: "Maths", classScore: "", examsScore: "" } } } };

  it("limits the scores to the term's split", async () => {
    let sent = false;
    server.use(http.post(`${base}/examinations/update`, () => { sent = true; return HttpResponse.json("ok"); }));
    render(shell(<AddStudentRecord />, { state, path: "/exams/L1" }));
    await userEvent.type(screen.getByLabelText("Class Score"), "55");
    await userEvent.type(screen.getByLabelText("Exams Score"), "30");
    await userEvent.click(screen.getByRole("button", { name: /save record/i }));
    expect(await screen.findByText(/Class Score should be from 0 - 40/)).toBeInTheDocument();
    expect(sent).toBe(false);
  });

  it("shows the server's reason and keeps the dialog open when the save is refused", async () => {
    server.use(http.post(`${base}/examinations/update`, () => HttpResponse.json({ message: "Results are locked" }, { status: 403 })));
    render(shell(<AddStudentRecord />, { state, path: "/exams/L1" }));
    await userEvent.type(screen.getByLabelText("Class Score"), "30");
    await userEvent.type(screen.getByLabelText("Exams Score"), "50");
    await userEvent.click(screen.getByRole("button", { name: /save record/i }));
    expect(await screen.findByText("Results are locked")).toBeInTheDocument();
  });
});

describe("edit my account", () => {
  const user = { id: "u1", firstname: "Ama", lastname: "Mensah", username: "ama", email: "a@b.com", phonenumber: "0244123456", dateofbirth: "1990-05-01" };

  it("sends only the editable fields, and no password unless it is being changed", async () => {
    let body;
    server.use(http.put(`${base}/users`, async ({ request }) => { body = await request.json(); return HttpResponse.json({ token: "t" }); }));
    render(shell(<UpdateUserProfile />, { user, path: "/level/L1?e_p=1" }));
    await userEvent.clear(screen.getByLabelText("Firstname"));
    await userEvent.type(screen.getByLabelText("Firstname"), "Abena");
    await userEvent.click(screen.getByRole("button", { name: /save changes/i }));
    await waitFor(() => expect(body).toBeTruthy());
    expect(body).toMatchObject({ _id: "u1", firstname: "Abena", lastname: "Mensah" });
    expect(body).not.toHaveProperty("password");
    expect(body).not.toHaveProperty("confirmPassword");
    expect(body).not.toHaveProperty("exp");
  });

  it("checks the new password before sending", async () => {
    let sent = false;
    server.use(http.put(`${base}/users`, () => { sent = true; return HttpResponse.json({}); }));
    render(shell(<UpdateUserProfile />, { user, path: "/level/L1?e_p=1" }));
    await userEvent.click(screen.getByLabelText("Update Password"));
    await userEvent.type(screen.getByLabelText("Password"), "short");
    await userEvent.type(screen.getByLabelText("Confirm Password"), "different");
    await userEvent.click(screen.getByRole("button", { name: /save changes/i }));
    expect(await screen.findByText("Password must be at least 8 characters")).toBeInTheDocument();
    expect(await screen.findByText("Passwords do not match")).toBeInTheDocument();
    expect(sent).toBe(false);
  });

  it("shows the server's reason inside the dialog", async () => {
    server.use(http.put(`${base}/users`, () => HttpResponse.json({ message: "Email already in use" }, { status: 400 })));
    render(shell(<UpdateUserProfile />, { user, path: "/level/L1?e_p=1" }));
    await userEvent.click(screen.getByRole("button", { name: /save changes/i }));
    expect(await screen.findByText("Email already in use")).toBeInTheDocument();
    expect(lastAlert()).toMatchObject({ severity: "error" });
  });
});

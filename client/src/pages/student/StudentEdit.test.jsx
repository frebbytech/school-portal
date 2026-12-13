import React from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { server } from "@/test/server";
import { SchoolSessionContext } from "@/context/providers/SchoolSessionProvider";
import { StudentContext } from "@/context/providers/StudentProvider";
import { studentEditValidationSchema } from "@/config/validationSchema";
import StudentEdit from "./StudentEdit";

vi.mock("@/components/dialog/CustomDialogTitle", () => ({ default: ({ title }) => <h2>{title}</h2> }));
vi.mock("@/components/inputs/CustomDatePicker", () => ({ default: () => <div data-testid="dob" /> }));

const base = "http://api.test/api/frebbys/v1";

// The shape the student profile route really returns: the level is populated, so it carries the
// class's own `level` object ({ name, type }) and has no top-level `type`. House and department
// are often missing.
const student = {
  _id: "s1",
  indexnumber: "pw1",
  firstname: "Ama",
  surname: "Mensah",
  othername: "",
  gender: "female",
  dateofbirth: "2014-03-02",
  email: "",
  phonenumber: "0240000000",
  address: "12 Palm St",
  residence: "Accra",
  nationality: "Ghanaian",
  profile: "https://files.test/old.png",
  level: { _id: "l1", level: { name: "Basic 3", type: "primary" } },
  house: null,
  department: null,
};

const setup = () => {
  const dispatch = vi.fn();
  const studentDispatch = vi.fn();
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { mutations: { retry: false } } })}>
      <SchoolSessionContext.Provider value={{ schoolSessionDispatch: dispatch }}>
        <StudentContext.Provider value={{ studentState: { editStudentData: { open: true, data: student } }, studentDispatch }}>
          <StudentEdit />
        </StudentContext.Provider>
      </SchoolSessionContext.Provider>
    </QueryClientProvider>
  );
  return { dispatch, studentDispatch, user: userEvent.setup() };
};
const save = (user) => user.click(screen.getByRole("button", { name: /save changes/i }));

describe("studentEditValidationSchema", () => {
  it("accepts a student whose level, house and department are not edited here", () => {
    expect(studentEditValidationSchema.isValidSync(student)).toBe(true);
    expect(studentEditValidationSchema.isValidSync({ ...student, level: undefined, house: undefined })).toBe(true);
  });
  it("still needs the fields the dialog shows", () => {
    expect(studentEditValidationSchema.isValidSync({ ...student, address: "" })).toBe(false);
    expect(studentEditValidationSchema.isValidSync({ ...student, firstname: "" })).toBe(false);
  });
});

describe("Edit Student dialog", () => {
  it("saves the details for a student loaded the way the profile route returns them", async () => {
    let body;
    server.use(
      http.put(`${base}/students`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json("Changes Saved!!!");
      })
    );
    const { dispatch, studentDispatch, user } = setup();
    await user.click(await screen.findByRole("button", { name: /save changes/i }));
    await waitFor(() => expect(body).toBeDefined());
    expect(body._id).toBe("s1");
    expect(body.firstname).toBe("Ama");
    expect(body.profile).toBeUndefined(); // an unchanged photo is never re-sent as text
    await waitFor(() => expect(studentDispatch).toHaveBeenCalledWith({ type: "editStudent", payload: { open: false, data: {} } }));
    expect(dispatch.mock.calls[0][0].payload.severity).toBe("info");
  });

  it("uploads a newly chosen photo as a file after the details are saved", async () => {
    const order = [];
    let contentType;
    let rawBody = "";
    server.use(
      http.put(`${base}/students`, async () => (order.push("details"), HttpResponse.json("Changes Saved!!!"))),
      http.put(`${base}/students/profile`, async ({ request }) => {
        order.push("photo");
        contentType = request.headers.get("content-type") || "";
        // Read it as text: parsing multipart with request.formData() is not reliable under jsdom,
        // and a handler that throws would turn into a 500 and hide what this test is about.
        try {
          rawBody = await request.text();
        } catch {
          rawBody = "";
        }
        return HttpResponse.json("Profile image updated!!!", { status: 201 });
      })
    );
    const { studentDispatch, user } = setup();
    const file = new File(["img"], "me.png", { type: "image/png" });
    await user.upload(document.getElementById("profile"), file);
    await save(user);
    await waitFor(() => expect(studentDispatch).toHaveBeenCalled());
    expect(order).toEqual(["details", "photo"]);
    expect(contentType).toMatch(/multipart\/form-data/);
    expect(rawBody).toContain('name="_id"');
    expect(rawBody).toContain("s1");
    expect(rawBody).toContain('name="profile"');
    expect(rawBody).toContain('filename="me.png"');
  });

  it("says the details were saved when only the photo fails, and stays open", async () => {
    server.use(
      http.put(`${base}/students`, () => HttpResponse.json("Changes Saved!!!")),
      http.put(`${base}/students/profile`, () => HttpResponse.json("Error updating profile image.Try again later.", { status: 400 }))
    );
    const { dispatch, studentDispatch, user } = setup();
    await user.upload(document.getElementById("profile"), new File(["img"], "me.png", { type: "image/png" }));
    await save(user);
    await waitFor(() => expect(dispatch).toHaveBeenCalled());
    const alert = dispatch.mock.calls.at(-1)[0].payload;
    expect(alert.severity).toBe("error");
    expect(alert.message).toMatch(/details were saved, but the photo was not/);
    expect(studentDispatch).not.toHaveBeenCalled();
  });

  it("tells the person when the form is invalid instead of doing nothing", async () => {
    let called = false;
    server.use(http.put(`${base}/students`, () => ((called = true), HttpResponse.json("ok"))));
    const { dispatch, user } = setup();
    await user.clear(await screen.findByLabelText("Address"));
    await save(user);
    expect(await screen.findByText("Required*")).toBeInTheDocument();
    await waitFor(() => expect(dispatch).toHaveBeenCalled());
    expect(dispatch.mock.calls[0][0].payload.message).toMatch(/correct the form.*address/);
    expect(called).toBe(false);
  });

  it("shows the server's reason and stays open when the details are refused", async () => {
    server.use(http.put(`${base}/students`, () => HttpResponse.json("Error updating student info.Try again later.", { status: 404 })));
    const { dispatch, studentDispatch, user } = setup();
    await save(user);
    await waitFor(() => expect(dispatch).toHaveBeenCalled());
    expect(dispatch.mock.calls[0][0].payload.severity).toBe("error");
    expect(studentDispatch).not.toHaveBeenCalled();
  });
});

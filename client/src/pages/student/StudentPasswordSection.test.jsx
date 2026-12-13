import React from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { server } from "@/test/server";
import { SchoolSessionContext } from "@/context/providers/SchoolSessionProvider";
import StudentPasswordSection, { studentPasswordSchema } from "./StudentPasswordSection";

vi.mock("@/components/dialog/CustomDialogTitle", () => ({ default: ({ title }) => <h2>{title}</h2> }));

const base = "http://api.test/api/frebbys/v1";
const student = { _id: "s1", fullName: "AMA MENSAH", indexnumber: "pw1" };

const setup = () => {
  const dispatch = vi.fn();
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { mutations: { retry: false } } })}>
      <SchoolSessionContext.Provider value={{ schoolSessionDispatch: dispatch }}>
        <StudentPasswordSection student={student} />
      </SchoolSessionContext.Provider>
    </QueryClientProvider>
  );
  return { dispatch };
};
const openDialog = async () => {
  await userEvent.click(screen.getByRole("button", { name: "Set Password" }));
  return screen.findByRole("dialog");
};
const fill = async (password, confirm = password) => {
  await userEvent.type(screen.getByLabelText("New Password"), password);
  await userEvent.type(screen.getByLabelText("Confirm Password"), confirm);
};

describe("studentPasswordSchema", () => {
  const ok = (v) => studentPasswordSchema.isValidSync({ mustChange: true, ...v });
  it("needs 8 to 128 characters that match", () => {
    expect(ok({ password: "12345678", confirmPassword: "12345678" })).toBe(true);
    expect(ok({ password: "1234567", confirmPassword: "1234567" })).toBe(false);
    expect(ok({ password: "x".repeat(129), confirmPassword: "x".repeat(129) })).toBe(false);
    expect(ok({ password: "12345678", confirmPassword: "12345679" })).toBe(false);
  });
});

describe("StudentPasswordSection", () => {
  it("sends the password for this student, asking for a change by default, then closes", async () => {
    let sent;
    server.use(
      http.put(`${base}/student-auth/s1/password`, async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json({ message: "Password set. The student will be asked to choose a new one at the next sign-in." });
      })
    );
    const { dispatch } = setup();
    await openDialog();
    expect(screen.getByText("AMA MENSAH")).toBeInTheDocument();
    await fill("Fresh-pass-1");
    await userEvent.click(screen.getAllByRole("button", { name: "Set Password" }).at(-1));
    await waitFor(() => expect(sent).toEqual({ password: "Fresh-pass-1", mustChange: true, signOut: true, notify: "none" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(dispatch).toHaveBeenCalled();
  });

  it("can be sent without asking the student to change it", async () => {
    let sent;
    server.use(http.put(`${base}/student-auth/s1/password`, async ({ request }) => ((sent = await request.json()), HttpResponse.json({ message: "Password set." }))));
    setup();
    await openDialog();
    await fill("Fresh-pass-2");
    await userEvent.click(screen.getByRole("checkbox", { name: /choose a new password/ }));
    await userEvent.click(screen.getAllByRole("button", { name: "Set Password" }).at(-1));
    await waitFor(() => expect(sent).toEqual({ password: "Fresh-pass-2", mustChange: false, signOut: true, notify: "none" }));
  });

  it("does not send a short password or one that does not match", async () => {
    let calls = 0;
    server.use(http.put(`${base}/student-auth/s1/password`, () => (calls++, HttpResponse.json({ message: "x" }))));
    setup();
    await openDialog();
    await fill("short", "short");
    await userEvent.click(screen.getAllByRole("button", { name: "Set Password" }).at(-1));
    expect(await screen.findByText("Password must be at least 8 characters")).toBeInTheDocument();
    await userEvent.clear(screen.getByLabelText("New Password"));
    await userEvent.type(screen.getByLabelText("New Password"), "Long-enough-1");
    await userEvent.click(screen.getAllByRole("button", { name: "Set Password" }).at(-1));
    expect(await screen.findByText("Passwords do not match")).toBeInTheDocument();
    expect(calls).toBe(0);
  });

  it("shows the server's reason and keeps the dialog open", async () => {
    server.use(http.put(`${base}/student-auth/s1/password`, () => HttpResponse.json({ message: "This student has no sign-in account yet." }, { status: 404 })));
    setup();
    await openDialog();
    await fill("Fresh-pass-3");
    await userEvent.click(screen.getAllByRole("button", { name: "Set Password" }).at(-1));
    expect(await screen.findByRole("alert")).toHaveTextContent("no sign-in account");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("shows and hides the typed password, and forgets it when the dialog closes", async () => {
    setup();
    await openDialog();
    await fill("Fresh-pass-4");
    expect(screen.getByLabelText("New Password")).toHaveAttribute("type", "password");
    await userEvent.click(screen.getByRole("button", { name: "Show passwords" }));
    expect(screen.getByLabelText("New Password")).toHaveAttribute("type", "text");
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    await openDialog();
    expect(screen.getByLabelText("New Password")).toHaveValue("");
  });

  it("sends the new password by SMS to the parents when asked, and can leave sessions alone", async () => {
    let sent;
    server.use(
      http.put(`${base}/student-auth/s1/password`, async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json({ message: "Password set. The new password was accepted for delivery.", signedOut: false, notification: { requested: true, status: "sent" } });
      })
    );
    const { dispatch } = setup();
    await openDialog();
    expect(screen.queryByLabelText("Send it to")).not.toBeInTheDocument();
    await fill("Fresh-pass-5");
    await userEvent.click(screen.getByRole("checkbox", { name: /signed out|Sign the student out/ }));
    await userEvent.click(screen.getByLabelText("Send the new password by"));
    await userEvent.click(await screen.findByRole("option", { name: "SMS" }));
    await userEvent.click(await screen.findByLabelText("Send it to"));
    await userEvent.click(await screen.findByRole("option", { name: "The student's parents" }));
    expect(screen.getByText(/in plain text/)).toBeInTheDocument();
    await userEvent.click(screen.getAllByRole("button", { name: "Set Password" }).at(-1));
    await waitFor(() =>
      expect(sent).toEqual({ password: "Fresh-pass-5", mustChange: true, signOut: false, notify: "sms", notifyTo: "parents" })
    );
    await waitFor(() => expect(dispatch.mock.calls[0][0].payload.severity).toBe("info"));
  });

  it("raises the alert as an error when the password could not be sent, but still closes", async () => {
    server.use(
      http.put(`${base}/student-auth/s1/password`, () =>
        HttpResponse.json({
          message: "Password set. Nobody has a contact detail for that, so nothing was sent. Please give the password to the student yourself.",
          signedOut: true,
          notification: { requested: true, status: "no-recipients" },
        })
      )
    );
    const { dispatch } = setup();
    await openDialog();
    await fill("Fresh-pass-6");
    await userEvent.click(screen.getByLabelText("Send the new password by"));
    await userEvent.click(await screen.findByRole("option", { name: "Email" }));
    await userEvent.click(screen.getAllByRole("button", { name: "Set Password" }).at(-1));
    await waitFor(() => expect(dispatch).toHaveBeenCalled());
    expect(dispatch.mock.calls[0][0].payload.severity).toBe("error");
    expect(dispatch.mock.calls[0][0].payload.message).toMatch(/give the password to the student yourself/);
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("signs the student out of every device from the section", async () => {
    let called = 0;
    server.use(http.post(`${base}/student-auth/s1/sign-out`, () => (called++, HttpResponse.json({ message: "The student was signed out of every device." }))));
    const { dispatch } = setup();
    await userEvent.click(screen.getByRole("button", { name: "Sign Out of All Devices" }));
    await waitFor(() => expect(called).toBe(1));
    await waitFor(() => expect(dispatch.mock.calls[0][0].payload.message).toMatch(/signed out/));
  });
});

import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import Swal from "sweetalert2";
import { server } from "@/test/server";
import { SchoolSessionContext } from "@/context/providers/SchoolSessionProvider";
import { UserContext } from "@/context/providers/UserProvider";
import Holidays from "./Holidays";
import Logo from "./Logo";
import Headmaster from "./Headmaster";
import BasicInformation from "./BasicInformation";

vi.mock("sweetalert2", () => ({ default: { fire: vi.fn() } }));
vi.mock("@fullcalendar/react", () => ({ default: () => <div>calendar</div> }));
vi.mock("@fullcalendar/daygrid", () => ({ default: {} }));
vi.mock("@fullcalendar/timegrid", () => ({ default: {} }));
vi.mock("@fullcalendar/interaction", () => ({ default: {} }));
vi.mock("@fullcalendar/list", () => ({ default: {} }));
vi.mock("react-calendar/dist/Calendar.css", () => ({}));
vi.mock("@/theme/Calendar.css", () => ({}));

const base = "http://api.test/api/frebbys/v1";
const dispatch = vi.fn();
const updateSchoolInformation = vi.fn();
const updateSession = vi.fn();

const wrap = (ui, user = {}) => (
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })}>
    <SchoolSessionContext.Provider value={{ schoolSessionDispatch: dispatch }}>
      <UserContext.Provider
        value={{
          school_info: { code: "S1", name: "Old Name", address: "1 Road", location: "GPS", region: "Greater Accra", email: "a@b.com", phonenumber: "0244123456", badge: "" },
          session: { termId: "t1", headmaster: { name: "Mr Mensah", phone: "0244123456" } },
          updateSchoolInformation,
          updateSession,
          ...user,
        }}
      >
        {ui}
      </UserContext.Provider>
    </SchoolSessionContext.Provider>
  </QueryClientProvider>
);
const lastAlert = () => dispatch.mock.calls.at(-1)?.[0]?.payload;

beforeEach(() => {
  dispatch.mockClear();
  updateSchoolInformation.mockClear();
  updateSession.mockClear();
  Swal.fire.mockReset().mockResolvedValue({ isConfirmed: true });
});

describe("holidays screen", () => {
  it("says it could not load, instead of showing an empty list", async () => {
    server.use(http.get(`${base}/holidays`, () => HttpResponse.json({ message: "boom" }, { status: 500 })));
    render(wrap(<Holidays />));
    expect(await screen.findByText(/Could not load the holidays/)).toBeInTheDocument();
    expect(screen.queryByText(/No holidays have been added/)).toBeNull();
  });

  it("will not send a holiday without a name", async () => {
    let posted = false;
    server.use(
      http.get(`${base}/holidays`, () => HttpResponse.json([])),
      http.post(`${base}/holidays`, () => { posted = true; return HttpResponse.json({}); })
    );
    render(wrap(<Holidays />));
    await screen.findByText(/No holidays have been added/);
    await userEvent.click(screen.getByRole("button", { name: /add holiday/i }));
    await userEvent.click(screen.getByRole("button", { name: /^save$/i }));
    expect(await screen.findByText("Enter the holiday name.")).toBeInTheDocument();
    expect(posted).toBe(false);
  });

  it("only deletes after the person confirms", async () => {
    let deleted = 0;
    server.use(
      http.get(`${base}/holidays`, () => HttpResponse.json([{ _id: "h1", name: "Independence Day", date: "2026-03-06T00:00:00.000Z", recurring: true }])),
      http.delete(`${base}/holidays/h1`, () => { deleted += 1; return HttpResponse.json({ message: "Deleted" }); })
    );
    render(wrap(<Holidays />));
    const del = await screen.findByRole("button", { name: "Delete Independence Day" });

    Swal.fire.mockResolvedValueOnce({ isConfirmed: false });
    await userEvent.click(del);
    await waitFor(() => expect(Swal.fire).toHaveBeenCalledTimes(1));
    expect(deleted).toBe(0);

    await userEvent.click(del);
    await waitFor(() => expect(deleted).toBe(1));
  });

  it("shows the server's reason when a holiday is refused", async () => {
    server.use(
      http.get(`${base}/holidays`, () => HttpResponse.json([])),
      http.post(`${base}/holidays`, () => HttpResponse.json({ message: "Holiday already exists" }, { status: 400 }))
    );
    render(wrap(<Holidays />));
    await screen.findByText(/No holidays have been added/);
    await userEvent.click(screen.getByRole("button", { name: /add holiday/i }));
    await userEvent.type(screen.getByLabelText(/holiday name/i), "Easter");
    await userEvent.click(screen.getByRole("button", { name: /^save$/i }));
    await waitFor(() => expect(lastAlert()).toMatchObject({ severity: "error", message: "Holiday already exists" }));
  });
});

describe("school badge", () => {
  const pick = (file) => {
    const input = document.getElementById("profile");
    fireEvent.change(input, { target: { files: [file] } });
  };

  it("refuses a file that is not a PNG, JPG or WEBP, without calling the server", async () => {
    let called = false;
    server.use(http.put(`${base}/schools/badge`, () => { called = true; return HttpResponse.json("x"); }));
    render(wrap(<Logo />));
    pick(new File(["x"], "logo.gif", { type: "image/gif" }));
    await waitFor(() => expect(lastAlert()?.message).toMatch(/PNG, JPG or WEBP/));
    expect(called).toBe(false);
  });

  it("refuses a badge over 5 MB", async () => {
    render(wrap(<Logo />));
    const big = new File(["x"], "big.png", { type: "image/png" });
    Object.defineProperty(big, "size", { value: 6 * 1024 * 1024 });
    pick(big);
    await waitFor(() => expect(lastAlert()?.message).toMatch(/too large/));
  });
});

describe("headmaster signature", () => {
  it("refuses a signature over the size limit and shows why", async () => {
    render(wrap(<Headmaster />));
    const big = new File(["x"], "sig.png", { type: "image/png" });
    Object.defineProperty(big, "size", { value: 900 * 1024 });
    fireEvent.change(document.getElementById("signature"), { target: { files: [big] } });
    expect(await screen.findByText(/signature is too large/)).toBeInTheDocument();
  });

  it("will not save when no term is chosen", async () => {
    let patched = false;
    server.use(http.patch(`${base}/terms`, () => { patched = true; return HttpResponse.json("ok"); }));
    render(wrap(<Headmaster />, { session: { headmaster: { name: "Mr Mensah", phone: "0244123456" } } }));
    await userEvent.click(screen.getByRole("button", { name: /update changes/i }));
    await waitFor(() => expect(lastAlert()?.message).toMatch(/Choose the current term/));
    expect(patched).toBe(false);
  });
});

describe("school information", () => {
  it("updates the app's school details, not just browser storage, after saving", async () => {
    server.use(http.put(`${base}/schools`, () => HttpResponse.json({ code: "S1", name: "New Name", address: "1 Road", location: "GPS", region: "Greater Accra", email: "a@b.com", phonenumber: "0244123456" })));
    render(wrap(<BasicInformation />));
    const name = await screen.findByLabelText(/school name/i);
    await userEvent.clear(name);
    await userEvent.type(name, "New Name");
    await userEvent.click(screen.getByRole("button", { name: /save settings/i }));
    await waitFor(() => expect(updateSchoolInformation).toHaveBeenCalledWith(expect.objectContaining({ name: "New Name" })));
  });

  it("shows the server's reason in the form when the save is refused", async () => {
    server.use(http.put(`${base}/schools`, () => HttpResponse.json({ message: "Email must be valid" }, { status: 400 })));
    render(wrap(<BasicInformation />));
    await screen.findByLabelText(/school name/i);
    await userEvent.click(screen.getByRole("button", { name: /save settings/i }));
    expect(await screen.findByText("Email must be valid")).toBeInTheDocument();
    expect(updateSchoolInformation).not.toHaveBeenCalled();
  });
});

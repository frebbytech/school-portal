import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import Swal from "sweetalert2";
import { server } from "@/test/server";
import { SchoolSessionContext } from "@/context/providers/SchoolSessionProvider";
import PublicationDetails from "./PublicationDetails";

vi.mock("sweetalert2", () => ({ default: { fire: vi.fn() } }));

const base = "http://api.test/api/frebbys/v1";
const details = (extra = {}) => ({
  id: "p1",
  type: "sms",
  status: "completed",
  tracked: true,
  tally: { sms: { accepted: 1, delivered: 1, failed: 1, skipped: 0, waiting: 1, untracked: 0 } },
  entries: [
    { name: "Ama Mensah", channel: "sms", status: "accepted", waiting: true },
    { name: "Kofi Boateng", channel: "sms", status: "failed", waiting: false },
    { name: "Esi Owusu", channel: "sms", status: "delivered", waiting: false },
  ],
  canResend: true,
  ...extra,
});

const setup = (data, onClose = vi.fn()) => {
  server.use(http.get(`${base}/examinations/publications/p1`, () => (data ? HttpResponse.json(data) : HttpResponse.json("no", { status: 500 }))));
  const dispatch = vi.fn();
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })}>
      <SchoolSessionContext.Provider value={{ schoolSessionState: {}, schoolSessionDispatch: dispatch }}>
        <PublicationDetails open onClose={onClose} publicationId="p1" levelId="l1" />
      </SchoolSessionContext.Provider>
    </QueryClientProvider>
  );
  return { dispatch, onClose, user: userEvent.setup() };
};

beforeEach(() => Swal.fire.mockReset());

describe("PublicationDetails", () => {
  it("lists those who need attention and hides those who are fine", async () => {
    setup(details());
    expect(await screen.findByText("Kofi Boateng")).toBeInTheDocument();
    expect(screen.getByText("Ama Mensah")).toBeInTheDocument();
    expect(screen.queryByText("Esi Owusu")).not.toBeInTheDocument();
    expect(screen.getByText("Accepted, waiting for a report")).toBeInTheDocument();
    expect(screen.getByText(/SMS: 1 delivered, 1 failed, 1 waiting for a report/)).toBeInTheDocument();
  });

  it("shows everyone on request", async () => {
    const { user } = setup(details());
    await screen.findByText("Kofi Boateng");
    await user.click(screen.getByLabelText("Show everyone"));
    expect(screen.getByText("Esi Owusu")).toBeInTheDocument();
  });

  it("says so for a send made before delivery was recorded", async () => {
    setup(details({ tracked: false, entries: [], tally: {}, canResend: false }));
    expect(await screen.findByText(/were not recorded for this send/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Check delivery status" })).not.toBeInTheDocument();
  });

  it("says when the details cannot be loaded", async () => {
    setup(null);
    expect(await screen.findByText(/could not be loaded/)).toBeInTheDocument();
  });

  it("asks the provider and shows the new counts", async () => {
    let asked = 0;
    server.use(
      http.post(`${base}/examinations/publications/p1/refresh-delivery`, () => {
        asked++;
        return HttpResponse.json({
          checked: 1,
          updated: 1,
          message: "1 text updated.",
          details: details({
            tally: { sms: { accepted: 0, delivered: 2, failed: 1, skipped: 0, waiting: 0, untracked: 0 } },
            entries: [{ name: "Kofi Boateng", channel: "sms", status: "failed", waiting: false }],
          }),
        });
      })
    );
    const { dispatch, user } = setup(details());
    await user.click(await screen.findByRole("button", { name: "Check delivery status" }));
    await waitFor(() => expect(asked).toBe(1));
    expect(await screen.findByText(/SMS: 2 delivered, 1 failed/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Check delivery status" })).not.toBeInTheDocument();
    expect(dispatch).toHaveBeenCalledWith(expect.objectContaining({ payload: expect.objectContaining({ message: "1 text updated.", severity: "info" }) }));
  });

  it("says so when the provider cannot be reached", async () => {
    server.use(http.post(`${base}/examinations/publications/p1/refresh-delivery`, () => HttpResponse.json("The SMS provider could not be reached. Try again later.", { status: 502 })));
    const { dispatch, user } = setup(details());
    await user.click(await screen.findByRole("button", { name: "Check delivery status" }));
    await waitFor(() => expect(dispatch).toHaveBeenCalledWith(expect.objectContaining({ payload: expect.objectContaining({ severity: "error" }) })));
  });

  it("resends only after confirming, then closes and says sending has started", async () => {
    let resent = 0;
    server.use(http.post(`${base}/examinations/publications/p1/resend-failed`, () => { resent++; return HttpResponse.json({ publicationId: "p2", status: "queued" }, { status: 202 }); }));
    Swal.fire.mockResolvedValue({ isConfirmed: true });
    const { dispatch, onClose, user } = setup(details());
    await user.click(await screen.findByRole("button", { name: "Resend to failed" }));
    await waitFor(() => expect(resent).toBe(1));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(dispatch).toHaveBeenCalledWith(expect.objectContaining({ payload: expect.objectContaining({ severity: "info" }) }));
  });

  it("does not resend when the person cancels", async () => {
    let resent = 0;
    server.use(http.post(`${base}/examinations/publications/p1/resend-failed`, () => { resent++; return HttpResponse.json({}, { status: 202 }); }));
    Swal.fire.mockResolvedValue({ isConfirmed: false });
    const { user } = setup(details());
    await user.click(await screen.findByRole("button", { name: "Resend to failed" }));
    await new Promise((r) => setTimeout(r, 50));
    expect(resent).toBe(0);
  });

  it("has no resend button when nothing failed", async () => {
    setup(details({ canResend: false }));
    await screen.findByText("Ama Mensah");
    expect(screen.queryByRole("button", { name: "Resend to failed" })).not.toBeInTheDocument();
  });
});

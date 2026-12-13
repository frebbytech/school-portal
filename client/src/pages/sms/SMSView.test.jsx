import React from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { server } from "@/test/server";
import { SchoolSessionContext } from "@/context/providers/SchoolSessionProvider";
import SMSView from "./SMSView";

vi.mock("@/components/dialog/CustomDialogTitle", () => ({ default: ({ title }) => <h2>{title}</h2> }));
vi.mock("@/components/animations/Transition", () => ({ default: ({ children }) => children }));

const base = "http://api.test/api/frebbys/v1";
const message = (extra = {}) => ({
  _id: "m1",
  type: "sms",
  active: true,
  sent: { sms: 3 },
  tally: { tracked: 3, delivered: 1, failed: 0 },
  createdAt: "2026-12-01T10:00:00Z",
  body: { title: "t", message: "<p>Hello</p>" },
  ...extra,
});

const setup = (data) => {
  const dispatch = vi.fn();
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { mutations: { retry: false } } })}>
      <SchoolSessionContext.Provider value={{ schoolSessionState: { messageData: { open: true, data } }, schoolSessionDispatch: dispatch }}>
        <SMSView />
      </SchoolSessionContext.Provider>
    </QueryClientProvider>
  );
  return { dispatch, user: userEvent.setup() };
};

describe("SMSView: checking delivery", () => {
  it("shows what is known so far and a button while some SMS still wait for a report", () => {
    setup(message());
    expect(screen.getByText(/1 delivered, 2 awaiting a report/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Check delivery status" })).toBeInTheDocument();
  });

  it("asks the server, then shows the new counts", async () => {
    let asked = 0;
    server.use(
      http.post(`${base}/messages/m1/refresh-delivery`, () => {
        asked++;
        return HttpResponse.json({ checked: 2, updated: 2, tally: { tracked: 3, delivered: 2, failed: 1 }, message: "2 messages updated." });
      })
    );
    const { dispatch, user } = setup(message());
    await user.click(screen.getByRole("button", { name: "Check delivery status" }));
    await waitFor(() => expect(asked).toBe(1));
    await waitFor(() =>
      expect(dispatch).toHaveBeenCalledWith({
        type: "viewMessage",
        payload: { open: true, data: expect.objectContaining({ tally: { tracked: 3, delivered: 2, failed: 1 } }) },
      })
    );
    expect(dispatch).toHaveBeenCalledWith(expect.objectContaining({ payload: expect.objectContaining({ message: "2 messages updated.", severity: "info" }) }));
  });

  it("says so when the provider cannot be reached", async () => {
    server.use(http.post(`${base}/messages/m1/refresh-delivery`, () => HttpResponse.json("The SMS provider could not be reached. Try again later.", { status: 502 })));
    const { dispatch, user } = setup(message());
    await user.click(screen.getByRole("button", { name: "Check delivery status" }));
    await waitFor(() =>
      expect(dispatch).toHaveBeenCalledWith(expect.objectContaining({ payload: expect.objectContaining({ severity: "error" }) }))
    );
  });

  it("has no button when every SMS has its final state, or the message has no SMS", () => {
    setup(message({ tally: { tracked: 3, delivered: 2, failed: 1 } }));
    expect(screen.queryByRole("button", { name: "Check delivery status" })).not.toBeInTheDocument();
  });

  it("has no button for a message with nothing tracked", () => {
    setup(message({ tally: { tracked: 0, delivered: 0, failed: 0 } }));
    expect(screen.queryByRole("button", { name: "Check delivery status" })).not.toBeInTheDocument();
  });
});

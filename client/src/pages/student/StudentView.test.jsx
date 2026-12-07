import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { http, HttpResponse } from "msw";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { server } from "@/test/server";
import { UserContext } from "@/context/providers/UserProvider";
import StudentView from "./StudentView";

vi.mock("@/components/hooks/useLevel", () => ({
  default: () => ({ levelsOption: [{ _id: "l1", type: "Basic 1" }] }),
}));

const base = "http://api.test/api/frebbys/v1";
const row = (n) => ({ _id: `s${n}`, fullName: `STUDENT ${n}`, indexnumber: `ID${n}`, levelId: "l1", levelName: "Basic 1", gender: "female" });

const show = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <UserContext.Provider value={{ session: { sessionId: "se1", termId: "t1" } }}>
        <MemoryRouter>
          <StudentView />
        </MemoryRouter>
      </UserContext.Provider>
    </QueryClientProvider>
  );

describe("student list", () => {
  it("shows the page the server sent and the server's total", async () => {
    server.use(
      http.get(`${base}/levels/students/page`, () =>
        HttpResponse.json([row(1), row(2)], { headers: { "X-Total-Count": "52" } })
      )
    );
    show();
    expect(await screen.findByText("STUDENT 1")).toBeInTheDocument();
    expect(screen.getByText(/of 52/)).toBeInTheDocument(); // the label counts a full page (1–25), not the 2 rows sent
  });

  it("asks the server to search, not the browser", async () => {
    const seen = [];
    server.use(
      http.get(`${base}/levels/students/page`, ({ request }) => {
        seen.push(new URL(request.url).searchParams.get("search"));
        return HttpResponse.json([row(1)], { headers: { "X-Total-Count": "1" } });
      })
    );
    show();
    await screen.findByText("STUDENT 1");
    await userEvent.type(screen.getByLabelText("Search students"), "ama");
    await waitFor(() => expect(seen).toContain("ama"), { timeout: 2000 });
  });

  it("says when loading failed, with a retry", async () => {
    server.use(http.get(`${base}/levels/students/page`, () => HttpResponse.json({ message: "down" }, { status: 500 })));
    show();
    expect(await screen.findByRole("alert")).toHaveTextContent(/could not load the students/i);
    expect(screen.getByRole("button", { name: /try again/i })).toBeInTheDocument();
  });
});

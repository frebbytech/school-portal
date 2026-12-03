import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import QueryError from "./QueryError";

describe("QueryError", () => {
  it("says what could not be loaded, with the reason, and offers a retry", async () => {
    const retry = vi.fn();
    render(<QueryError error={{ message: "Server is down" }} onRetry={retry} what="your fees" />);
    expect(screen.getByRole("alert")).toHaveTextContent("Could not load your fees. Server is down");
    await userEvent.click(screen.getByRole("button", { name: /try again/i }));
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it("has no retry button when none is given", () => {
    render(<QueryError error="bad" />);
    expect(screen.queryByRole("button")).toBeNull();
  });
});

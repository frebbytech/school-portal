import React from "react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { UserContext } from "@/context/providers/UserProvider";
import { newStudentDefaultValues } from "@/config/initialValues";
import ConfirmStudent from "./ConfirmStudent";

const printOptions = vi.fn();
const print = vi.fn();
vi.mock("react-to-print", () => ({
  useReactToPrint: (options) => {
    printOptions(options);
    return print;
  },
}));

const academic = { ...newStudentDefaultValues.academic, level: { _id: "lvl1", type: "A" } };
const watch = () => ({ ...newStudentDefaultValues, academic });

const setup = (props = {}) => {
  const reset = vi.fn();
  render(
    <MemoryRouter>
      <UserContext.Provider value={{ school_info: { name: "Test School" } }}>
        <ConfirmStudent watch={watch} isPending={false} id="s1" hideSaveBtn reset={reset} {...props} />
      </UserContext.Provider>
    </MemoryRouter>
  );
  return { reset };
};

beforeEach(() => {
  printOptions.mockClear();
  print.mockClear();
});

describe("admission form after saving", () => {
  it("does not clear the form when printing ends (a cancelled print looks the same)", async () => {
    const { reset } = setup();
    // no after-print hook that could clear the form
    expect(printOptions.mock.calls.at(-1)[0].onAfterPrint).toBeUndefined();
    await userEvent.click(screen.getByRole("button", { name: "Print Form" }));
    expect(print).toHaveBeenCalled();
    expect(reset).not.toHaveBeenCalled();
    // the student can still be opened afterwards, with the class they were added to
    expect(screen.getByRole("button", { name: "View Student" })).toBeEnabled();
  });

  it("clears the form only when asked to add another student", async () => {
    const onStartAnother = vi.fn();
    const { reset } = setup({ onStartAnother });
    await userEvent.click(screen.getByRole("button", { name: "Add Another Student" }));
    expect(onStartAnother).toHaveBeenCalledTimes(1);
    expect(reset).not.toHaveBeenCalled();
  });
});

import { describe, it, expect, vi } from "vitest";
import { clickable } from "./a11y";

const press = (props, key, same = true) => {
  const el = {};
  const preventDefault = vi.fn();
  props.onKeyDown({ key, preventDefault, target: el, currentTarget: same ? el : {} });
  return preventDefault;
};

describe("clickable", () => {
  it("gives a button role and a tab stop", () => {
    const props = clickable(() => {});
    expect(props.role).toBe("button");
    expect(props.tabIndex).toBe(0);
  });

  it("adds a label only when one is given", () => {
    expect(clickable(() => {})["aria-label"]).toBeUndefined();
    expect(clickable(() => {}, "Open event")["aria-label"]).toBe("Open event");
  });

  it("activates on Enter and Space", () => {
    const fn = vi.fn();
    const props = clickable(fn);
    press(props, "Enter");
    press(props, " ");
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it("ignores other keys and keys pressed on inner controls", () => {
    const fn = vi.fn();
    const props = clickable(fn);
    press(props, "a");
    press(props, "Enter", false);
    expect(fn).not.toHaveBeenCalled();
  });
});

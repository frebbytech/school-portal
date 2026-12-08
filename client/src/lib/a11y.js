// Props that make a non-button element (Card, Stack, div) usable with a keyboard:
// it gets a button role, a tab stop, and Enter/Space activate it like a click.
export const clickable = (onClick, label) => ({
  role: "button",
  tabIndex: 0,
  ...(label ? { "aria-label": label } : {}),
  onClick,
  onKeyDown: (event) => {
    if (event.target !== event.currentTarget) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onClick?.(event);
    }
  },
});

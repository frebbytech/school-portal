import { radius, tokensFor } from "../tokens";

// ----------------------------------------------------------------------
// Menus and popovers: radius 8, a border and the Level 2 shadow; items are rounded and the selected
// item gets the accent tint.

export default function Menu(theme) {
  const t = tokensFor(theme);
  const panel = {
    borderRadius: radius.lg,
    border: `1px solid ${t.border}`,
    boxShadow: theme.customShadows.dropdown,
  };
  return {
    MuiPopover: { styleOverrides: { paper: panel } },
    MuiMenu: { styleOverrides: { paper: panel, list: { padding: theme.spacing(0.75) } } },
    MuiMenuItem: {
      styleOverrides: {
        root: {
          borderRadius: radius.md,
          minHeight: 40,
          "&.Mui-selected": {
            backgroundColor: t.accentTint,
            color: t.accentText,
            "&:hover": { backgroundColor: t.accentTint },
          },
        },
      },
    },
  };
}

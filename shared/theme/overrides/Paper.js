import { radius, tokensFor } from "../tokens";

// ----------------------------------------------------------------------
// A plain Paper is a flat card: border, no shadow. Menus, dialogs and drawers pass their own
// elevation, so they keep their shadow and are styled in Menu.js / Dialog.js.

export default function Paper(theme) {
  const t = tokensFor(theme);
  return {
    MuiPaper: {
      defaultProps: {
        elevation: 0,
      },
      styleOverrides: {
        root: {
          backgroundImage: "none", // MUI tints raised papers in dark mode; the design doesn't
        },
        rounded: { borderRadius: radius.xl },
        elevation0: { border: `1px solid ${t.border}` },
        outlined: { borderColor: t.border },
      },
    },
  };
}

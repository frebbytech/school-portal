import { radius, teal, tokensFor } from "../tokens";

// ----------------------------------------------------------------------
// Tabs: sentence case, the selected tab in the readable teal, a 3px teal indicator.

export default function Tabs(theme) {
  const t = tokensFor(theme);
  return {
    MuiTabs: {
      styleOverrides: {
        root: { minHeight: 44 },
        indicator: { height: 3, borderRadius: `${radius.sm}px ${radius.sm}px 0 0`, backgroundColor: teal.main },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: {
          minHeight: 44,
          textTransform: "none",
          fontWeight: 600,
          color: t.textSecondary,
          "&.Mui-selected": { color: t.accentText },
        },
      },
    },
  };
}

import { radius, tokensFor } from "../tokens";

// ----------------------------------------------------------------------
// Chips are soft: a tinted background with text in the status colour. In light mode the text uses
// the status colour's dark shade (about 6:1 on its tint); in dark mode the main colour is already light.

export default function Chip(theme) {
  const t = tokensFor(theme);
  const isDark = theme.palette.mode === "dark";
  const soft = (tint, light, dark) => ({
    backgroundColor: tint,
    color: isDark ? light : dark,
    "& .MuiChip-deleteIcon": { color: "inherit", opacity: 0.7 },
  });
  const s = t.status;
  return {
    MuiChip: {
      styleOverrides: {
        root: { borderRadius: radius.md, fontWeight: 500, height: 24 },
        sizeMedium: { height: 28 },
        filledDefault: { backgroundColor: t.muted, color: t.text },
        filledPrimary: soft(t.accentTint, t.accentText, t.accentText),
        filledSuccess: soft(s.success.tint, s.success.main, s.success.dark),
        filledWarning: soft(s.warning.tint, s.warning.main, s.warning.dark),
        filledError: soft(s.error.tint, s.error.main, s.error.dark),
        filledInfo: soft(s.info.tint, s.info.main, s.info.dark),
        outlined: { borderColor: t.border },
      },
    },
  };
}

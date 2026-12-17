import { tokensFor } from "../tokens";

// ----------------------------------------------------------------------
// Tables: a tinted header row, hairline row borders, tabular numbers so columns of figures line up.

export default function Table(theme) {
  const t = tokensFor(theme);
  return {
    MuiTableCell: {
      styleOverrides: {
        root: {
          borderBottomColor: t.border,
          fontVariantNumeric: "tabular-nums",
        },
        head: {
          color: t.textSecondary,
          backgroundColor: theme.palette.background.neutral,
          fontWeight: 600,
        },
      },
    },
    MuiTableRow: {
      styleOverrides: {
        root: {
          "&.MuiTableRow-hover:hover": { backgroundColor: t.hover },
          "&.Mui-selected, &.Mui-selected:hover": { backgroundColor: t.accentTint },
        },
      },
    },
  };
}

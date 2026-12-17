import { radius, tokensFor } from "../tokens";

// ----------------------------------------------------------------------
// Dialogs: radius 12, Level 2 shadow, roomier actions.

export default function Dialog(theme) {
  const t = tokensFor(theme);
  return {
    MuiDialog: {
      styleOverrides: {
        paper: {
          borderRadius: radius.xl,
          border: `1px solid ${t.border}`,
          boxShadow: theme.customShadows.dialog,
        },
      },
    },
    MuiDialogTitle: {
      styleOverrides: {
        root: { fontWeight: 600 },
      },
    },
    MuiDialogActions: {
      styleOverrides: {
        root: { padding: theme.spacing(2, 3) },
      },
    },
  };
}

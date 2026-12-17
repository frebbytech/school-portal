import { radius, tokensFor } from "../tokens";

// ----------------------------------------------------------------------
// Cards: the surface colour, a 1px border, radius 12 and the faint Level 1 shadow.

export default function Card(theme) {
  const t = tokensFor(theme);
  return {
    MuiCard: {
      styleOverrides: {
        root: {
          backgroundColor: t.surface,
          border: `1px solid ${t.border}`,
          boxShadow: theme.customShadows.card,
          borderRadius: radius.xl,
          position: "relative",
          zIndex: 0, // Fix Safari overflow: hidden with border radius
        },
      },
    },
    MuiCardHeader: {
      styleOverrides: {
        root: {
          padding: theme.spacing(2.5, 3, 0),
          "& .MuiCardHeader-title": { ...theme.typography.h4 },
          "& .MuiCardHeader-subheader": { ...theme.typography.body2, color: t.textSecondary },
        },
      },
    },
    MuiCardContent: {
      styleOverrides: {
        root: {
          padding: theme.spacing(3),
          "&:last-child": { paddingBottom: theme.spacing(3) },
        },
      },
    },
  };
}

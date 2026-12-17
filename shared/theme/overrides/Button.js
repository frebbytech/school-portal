import { alpha } from "@mui/material";
import { radius, teal, tokensFor } from "../tokens";

// ----------------------------------------------------------------------
// Buttons: sentence case, radius 8, 40px tall (36px small, 44px large). The filled teal button uses
// the darker teal (#007f92) so its white text passes 4.5:1; see tokens.js.

export default function Button(theme) {
  const t = tokensFor(theme);
  return {
    MuiButton: {
      defaultProps: {
        disableElevation: true,
      },
      styleOverrides: {
        root: {
          borderRadius: radius.lg,
          boxShadow: "none",
          textTransform: "none",
          whiteSpace: "nowrap",
          minHeight: 40,
          "&:hover": { boxShadow: "none" },
          "&.Mui-disabled": { boxShadow: "none" },
        },
        sizeSmall: { minHeight: 36 },
        sizeLarge: { minHeight: 44 },
        contained: { boxShadow: "none" },
        containedPrimary: {
          backgroundColor: teal.fill,
          color: "#ffffff",
          boxShadow: "none",
          "&:hover": { backgroundColor: teal.fillHover, boxShadow: "none" },
          "&:active": { backgroundColor: teal.fillPressed },
        },
        containedSecondary: { boxShadow: "none", "&:hover": { boxShadow: "none" } },
        containedInherit: {
          color: t.text,
          backgroundColor: t.muted,
          boxShadow: "none",
          "&:hover": { backgroundColor: t.mutedHover, boxShadow: "none" },
        },
        outlined: { borderColor: t.border },
        outlinedPrimary: {
          color: t.accentText,
          borderColor: alpha(teal.main, 0.5),
          "&:hover": { borderColor: teal.main, backgroundColor: t.accentTint },
        },
        outlinedInherit: {
          color: t.text,
          borderColor: t.border,
          "&:hover": { backgroundColor: t.hover, borderColor: t.border },
        },
        textPrimary: {
          color: t.accentText,
          "&:hover": { backgroundColor: t.accentTint },
        },
        textInherit: {
          "&:hover": { backgroundColor: t.hover },
        },
      },
    },
    MuiButtonBase: {
      styleOverrides: {
        root: {
          // One focus ring for everything clickable: 3px of the accent at 25%.
          "&.Mui-focusVisible": { boxShadow: `0 0 0 3px ${t.ring}` },
        },
      },
    },
  };
}

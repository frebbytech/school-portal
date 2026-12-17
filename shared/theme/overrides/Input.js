import { alpha } from "@mui/material";
import { radius, teal, tokensFor } from "../tokens";

// ----------------------------------------------------------------------
// Inputs: radius 6 (the design system's scale puts inputs at 6, buttons at 8), 1px border, 40px tall (34px small), a 3px accent ring when focused.
// Only the vertical padding is set (longhand), so start and end adornments keep their own spacing.

export default function Input(theme) {
  const t = tokensFor(theme);
  const error = theme.palette.error.main;
  return {
    MuiInputBase: {
      styleOverrides: {
        root: {
          "&.Mui-disabled": {
            "& svg": { color: t.textDisabled },
          },
        },
        input: {
          "&::placeholder": {
            opacity: 1,
            color: t.textDisabled,
          },
        },
      },
    },
    MuiInput: {
      styleOverrides: {
        underline: {
          "&:before": { borderBottomColor: t.border },
        },
      },
    },
    MuiFilledInput: {
      styleOverrides: {
        root: {
          borderRadius: radius.md,
          backgroundColor: t.muted,
          "&:hover": { backgroundColor: t.mutedHover },
          "&.Mui-focused": { backgroundColor: t.muted },
          "&.Mui-disabled": { backgroundColor: t.disabledSurface },
        },
        underline: {
          "&:before": { borderBottomColor: t.border },
        },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: radius.md,
          backgroundColor: t.surface,
          "& .MuiOutlinedInput-notchedOutline": { borderColor: t.border },
          "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: theme.palette.grey[400] },
          "&.Mui-focused": { boxShadow: `0 0 0 3px ${t.ring}` },
          "&.Mui-focused .MuiOutlinedInput-notchedOutline": { borderColor: teal.main, borderWidth: 1 },
          "&.Mui-error .MuiOutlinedInput-notchedOutline": { borderColor: error },
          "&.Mui-error.Mui-focused": { boxShadow: `0 0 0 3px ${alpha(error, 0.25)}` },
          "&.Mui-disabled": {
            backgroundColor: t.disabledSurface,
            "& .MuiOutlinedInput-notchedOutline": { borderColor: t.border },
          },
        },
        // 9 + 20 (line) + 9 + 2 (border) = 40px.
        input: { paddingTop: 9, paddingBottom: 9 },
        inputSizeSmall: { paddingTop: 6, paddingBottom: 6 },
        inputMultiline: { paddingTop: 0, paddingBottom: 0 },
        multiline: { paddingTop: 9, paddingBottom: 9 },
      },
    },
  };
}

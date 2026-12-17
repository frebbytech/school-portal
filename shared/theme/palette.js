import { alpha } from "@mui/material";
import { tokens, teal } from "./tokens";

// ----------------------------------------------------------------------
// The MUI palette for both apps, in light and dark. Colours come from tokens.js.
// `createPalette(mode)` is what the theme uses; the default export is the light palette, for
// older code that imports it directly.

// The grey scale many components use as "grey.200", "grey.500"... In dark mode it is flipped, so
// a surface written as grey.100 / grey.200 turns dark and text written as grey.700 turns light.
const GREY_LIGHT = {
  0: "#FFFFFF",
  100: "#F9FAFB",
  200: "#F3F4F6",
  300: "#E5E7EB",
  400: "#9CA3AF",
  500: "#6B7280",
  600: "#4B5563",
  700: "#374151",
  800: "#1F2937",
  900: "#111827",
};

const GREY_DARK = {
  0: "#111827",
  100: "#1F2937",
  200: "#273244",
  300: "#374151",
  400: "#6B7280",
  500: "#9CA3AF",
  600: "#B6BDC9",
  700: "#D1D5DB",
  800: "#E5E7EB",
  900: "#F9FAFB",
};

const ramp = (main, light, dark, lighter, darker) => ({ lighter, light, main, dark, darker });

export function createPalette(mode = "light") {
  const t = tokens[mode === "dark" ? "dark" : "light"];
  const isDark = t.mode === "dark";
  const s = t.status;
  return {
    mode: t.mode,
    common: { black: "#000", white: "#fff" },
    // contrastText is left for MUI to work out (the theme sets contrastThreshold to 4.5), so text on
    // the teal and on the amber is dark where white would be too faint to read.
    primary: ramp(isDark ? teal.light : teal.main, teal.light, teal.dark, teal.lighter, teal.darker),
    secondary: ramp("#f59e0b", "#f7b13c", "#c47e09", "#fbd89d", "#492f03"),
    info: ramp(s.info.main, s.info.light, s.info.dark, s.info.tint, "#0c4a6e"),
    success: ramp(s.success.main, s.success.light, s.success.dark, s.success.tint, "#14532d"),
    warning: ramp(s.warning.main, s.warning.light, s.warning.dark, s.warning.tint, "#78350f"),
    error: ramp(s.error.main, s.error.light, s.error.dark, s.error.tint, "#7f1d1d"),
    grey: isDark ? GREY_DARK : GREY_LIGHT,
    divider: t.border,
    text: {
      primary: t.text,
      secondary: t.textSecondary,
      disabled: t.textDisabled,
    },
    background: {
      paper: t.surface,
      default: t.page,
      neutral: t.muted,
    },
    action: {
      active: t.textSecondary,
      hover: t.hover,
      selected: t.selected,
      disabled: t.textDisabled,
      disabledBackground: t.disabledSurface,
      focus: alpha(teal.main, 0.16),
      hoverOpacity: 0.06,
      disabledOpacity: 0.48,
    },
  };
}

export default createPalette("light");

// Design tokens for both apps: the Uko-style design system (docs/uko-design-system.md), with the
// school's teal as the accent instead of indigo. Pure data, no imports, so tests and tools can read it.
//
// Two decisions worth knowing:
//  - Teal #009fb7 against white is only 3.2:1, below the 4.5:1 that small text needs. So the teal is
//    used for indicators, focus rings, tints and large elements, while anything with small text on
//    it (filled buttons) or small teal text on white (links, tabs) uses the darker shade (4.7:1).
//    tests check this (appTheme.test.jsx).
//  - The dark colours are not in the design document; they were read from the dark Uko screenshots.

export const fontFamily = '"Public Sans", "Inter", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

// Radius scale from the design system.
export const radius = { xs: 2, sm: 4, md: 6, lg: 8, xl: 12, round: "50%" };

// The teal ramp (owner's choice). `fill` is the button background, `main` the accent.
export const teal = {
  lighter: "#66c5d4",
  light: "#33b2c5",
  main: "#009fb7",
  dark: "#007f92",
  darker: "#003037",
  fill: "#007f92",
  fillHover: "#006d7e",
  fillPressed: "#005a69",
};

const light = {
  mode: "light",
  page: "#f4f5f7", // the page behind the cards
  surface: "#ffffff", // cards, panels, the sidebar
  muted: "#eceff1", // secondary surface: soft buttons, chips, table headers
  border: "#e5e7eb",
  divider: "#f3f4f6",
  text: "#111827",
  textSecondary: "#656c79", // the design system's #6b7280, a touch darker so it passes 4.5:1 on the soft grey too
  textMuted: "rgba(17, 24, 39, 0.54)",
  textSlate: "#373d3f",
  textDisabled: "#9ca3af",
  disabledSurface: "#f3f4f6",
  accentText: "#007a8d", // teal used as text on the surface (links, selected tab)
  accentTint: "#e6f6f9", // selected row, active nav pill
  ring: "rgba(0, 159, 183, 0.25)", // focus ring
  hover: "rgba(107, 114, 128, 0.08)",
  selected: "rgba(0, 159, 183, 0.12)",
  mutedHover: "#e2e7ea",
  shadowColor: "107, 114, 128", // r, g, b of the shadow in the design system
  status: {
    success: { main: "#15803d", dark: "#166534", light: "#4ade80", tint: "#dcfce7" },
    warning: { main: "#b45309", dark: "#92400e", light: "#fbbf24", tint: "#fef3c7" },
    error: { main: "#dc2626", dark: "#b91c1c", light: "#f87171", tint: "#fee2e2" },
    info: { main: "#0369a1", dark: "#075985", light: "#38bdf8", tint: "#e0f2fe" },
  },
};

const dark = {
  mode: "dark",
  page: "#111827",
  surface: "#1f2937",
  muted: "#273244",
  border: "#323d4f",
  divider: "#273244",
  text: "#f9fafb",
  textSecondary: "#9ca3af",
  textMuted: "rgba(249, 250, 251, 0.5)",
  textSlate: "#d1d5db",
  textDisabled: "#6b7280",
  disabledSurface: "#273244",
  accentText: "#33b2c5",
  accentTint: "rgba(0, 159, 183, 0.16)",
  ring: "rgba(51, 178, 197, 0.4)",
  hover: "rgba(255, 255, 255, 0.06)",
  selected: "rgba(0, 159, 183, 0.2)",
  mutedHover: "#323d4f",
  shadowColor: "0, 0, 0",
  status: {
    success: { main: "#4ade80", dark: "#22c55e", light: "#86efac", tint: "rgba(34, 197, 94, 0.18)" },
    warning: { main: "#fbbf24", dark: "#f59e0b", light: "#fcd34d", tint: "rgba(245, 158, 11, 0.2)" },
    error: { main: "#f87171", dark: "#ef4444", light: "#fca5a5", tint: "rgba(239, 68, 68, 0.2)" },
    info: { main: "#38bdf8", dark: "#0ea5e9", light: "#7dd3fc", tint: "rgba(14, 165, 233, 0.2)" },
  },
};

export const tokens = { light, dark };

// The token set for a MUI theme (theme.palette.mode is "light" or "dark").
export const tokensFor = (theme) => tokens[theme?.palette?.mode === "dark" ? "dark" : "light"];

// The two elevation levels from the design system, as box-shadow strings.
export const elevation = (mode) => {
  const c = tokens[mode === "dark" ? "dark" : "light"].shadowColor;
  const k = mode === "dark" ? 3 : 1; // shadows are weaker on a light page, stronger on a dark one
  const a = (n) => Math.min(0.9, n * k).toFixed(2);
  return {
    level1: `rgba(${c}, ${a(0.03)}) 0px 2px 1px -1px, rgba(${c}, ${a(0.04)}) 0px 1px 1px 0px, rgba(${c}, ${a(0.08)}) 0px 1px 3px 0px`,
    level2: `rgba(${c}, ${a(0.03)}) 0px 3px 3px -2px, rgba(${c}, ${a(0.04)}) 0px 2px 6px 0px, rgba(${c}, ${a(0.08)}) 0px 1px 12px 0px`,
  };
};

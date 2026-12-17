import { tokens } from "../tokens";

// ----------------------------------------------------------------------
// A dark tooltip in both modes, so it stands out from the page.

export default function Tooltip(theme) {
  const bg = theme.palette.mode === "dark" ? "#374151" : tokens.light.text;
  return {
    MuiTooltip: {
      styleOverrides: {
        tooltip: {
          backgroundColor: bg,
          color: "#f9fafb",
          borderRadius: 6,
          fontSize: 12,
        },
        arrow: {
          color: bg,
        },
      },
    },
  };
}

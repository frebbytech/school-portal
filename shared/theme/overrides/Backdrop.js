import { alpha } from "@mui/material";

// ----------------------------------------------------------------------

export default function Backdrop() {
  return {
    MuiBackdrop: {
      styleOverrides: {
        root: {
          backgroundColor: alpha("#111827", 0.5),
        },
        invisible: {
          background: "transparent",
        },
      },
    },
  };
}

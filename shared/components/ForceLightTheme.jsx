import PropTypes from "prop-types";
import React, { useMemo } from "react";
import { Box, ThemeProvider as MUIThemeProvider } from "@mui/material";

import createAppTheme from "../theme/createAppTheme";

// Anything that is printed (report cards, receipts, fee statements, the admission form) is paper:
// white with dark text, whichever mode the app is in. Wrapping it in this component gives it the
// light theme (so tables, text and inputs inside use dark-on-light colours) and, with `sheet`, a
// white background with dark text so it reads as a sheet of paper on a dark page.
export default function ForceLightTheme({ children, sheet = false }) {
  const theme = useMemo(() => createAppTheme("light"), []);
  return (
    <MUIThemeProvider theme={theme}>
      {sheet ? (
        <Box sx={{ bgcolor: "#ffffff", color: "#111827", borderRadius: "12px", overflowX: "auto" }}>{children}</Box>
      ) : (
        children
      )}
    </MUIThemeProvider>
  );
}

ForceLightTheme.propTypes = {
  children: PropTypes.node,
  sheet: PropTypes.bool,
};

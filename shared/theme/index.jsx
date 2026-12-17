import PropTypes from "prop-types";
import React, { useMemo } from "react";

import { StyledEngineProvider, CssBaseline, ThemeProvider as MUIThemeProvider } from "@mui/material";

import GlobalStyles from "./globalStyles";
import createAppTheme from "./createAppTheme";
import ColorModeProvider, { useColorMode } from "./ColorModeProvider";

// ----------------------------------------------------------------------
// The theme for both apps: Uko-style design in the school's teal, with a light and a dark mode.

function ThemedTree({ children }) {
  const { mode } = useColorMode();
  const theme = useMemo(() => createAppTheme(mode), [mode]);

  return (
    <StyledEngineProvider injectFirst>
      <MUIThemeProvider theme={theme}>
        <CssBaseline />
        <GlobalStyles />
        {children}
      </MUIThemeProvider>
    </StyledEngineProvider>
  );
}

ThemedTree.propTypes = { children: PropTypes.node };

ThemeProvider.propTypes = {
  children: PropTypes.node,
  defaultMode: PropTypes.oneOf(["light", "dark"]),
};

export default function ThemeProvider({ children, defaultMode }) {
  return (
    <ColorModeProvider defaultMode={defaultMode}>
      <ThemedTree>{children}</ThemedTree>
    </ColorModeProvider>
  );
}

export { useColorMode };
export { default as createAppTheme } from "./createAppTheme";

import { createTheme } from "@mui/material";

import { createPalette } from "./palette";
import shadows from "./shadows";
import typography from "./typography";
import customShadows from "./customShadows";
import componentsOverride from "./overrides";

// ----------------------------------------------------------------------
// The one place the MUI theme is built, for both apps and both colour modes.
// contrastThreshold 4.5 makes MUI choose dark text on the teal and the amber wherever white text
// would be too faint (it only matters for components that rely on `contrastText`).

export default function createAppTheme(mode = "light") {
  const theme = createTheme({
    palette: { ...createPalette(mode), contrastThreshold: 4.5 },
    shape: { borderRadius: 6 },
    typography,
    shadows: shadows(mode),
    customShadows: customShadows(mode),
  });
  theme.components = componentsOverride(theme);
  return theme;
}

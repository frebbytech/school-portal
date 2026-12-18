import React from "react";
import { IconButton, Tooltip } from "@mui/material";
import DarkModeRounded from "@mui/icons-material/DarkModeRounded";
import LightModeRounded from "@mui/icons-material/LightModeRounded";

import { useColorMode } from "../../theme/ColorModeProvider";

// A button that switches between the light and dark theme. Screen readers hear "Dark mode" with
// on/off state, so the label does not change under them when they press it.
export default function ColorModeToggle(props) {
  const { mode, toggleMode } = useColorMode();
  const dark = mode === "dark";
  return (
    <Tooltip title={dark ? "Switch to light mode" : "Switch to dark mode"}>
      <IconButton aria-label="Dark mode" aria-pressed={dark} onClick={toggleMode} {...props}>
        {dark ? <LightModeRounded /> : <DarkModeRounded />}
      </IconButton>
    </Tooltip>
  );
}

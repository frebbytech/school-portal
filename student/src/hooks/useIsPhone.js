import { useMediaQuery, useTheme } from "@mui/material";

// True on a phone-sized screen (under 600px). Dialogs use it to fill the screen.
export default function useIsPhone() {
  const { breakpoints } = useTheme();
  return useMediaQuery(breakpoints.down("sm"));
}

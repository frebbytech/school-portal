import React from "react";
import { GlobalStyles as MUIGlobalStyles } from "@mui/material";
import { tokensFor } from "./tokens";

// ----------------------------------------------------------------------

export default function GlobalStyles() {
  return (
    <MUIGlobalStyles
      styles={(theme) => ({
        // The theme's colours as CSS variables, so plain CSS files (index.css, the calendar and date
        // picker styles) follow light and dark mode without repeating the colours.
        ":root": {
          "--surface": theme.palette.background.paper,
          "--page": theme.palette.background.default,
          "--muted": theme.palette.background.neutral,
          "--border": theme.palette.divider,
          "--text": theme.palette.text.primary,
          "--text-secondary": theme.palette.text.secondary,
          "--error": theme.palette.error.main,
          "--accent-text": tokensFor(theme).accentText,
          "--hover": theme.palette.action.hover,
          "--selected": theme.palette.action.selected,
        },
        "*": {
          boxSizing: "border-box",
        },
        html: {
          margin: 0,
          padding: 0,
          width: "100%",
          height: "100%",
          WebkitOverflowScrolling: "touch",
          fontSize: "14px",
        },
        body: {
          margin: 0,
          padding: 0,
          width: "100%",
          height: "100%",
        },
        "#root": {
          width: "100%",
          height: "100%",
        },
        // No up/down arrows inside number fields.
        input: {
          "&[type=number]": {
            MozAppearance: "textfield",
            "&::-webkit-outer-spin-button": { margin: 0, WebkitAppearance: "none" },
            "&::-webkit-inner-spin-button": { margin: 0, WebkitAppearance: "none" },
          },
        },
        img: {
          display: "block",
          maxWidth: "100%",
        },
        ul: {
          margin: 0,
          padding: 0,
        },
        // Figures line up in tables and wherever `className="tabular"` is added.
        "td, th, .tabular": {
          fontVariantNumeric: "tabular-nums",
        },
      })}
    />
  );
}

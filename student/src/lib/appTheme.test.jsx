import React from "react";
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import ThemeProvider, { createAppTheme, useColorMode } from "@shared/theme/index.jsx";
import { contrastRatio } from "@shared/theme/contrast";
import { tokens, teal } from "@shared/theme/tokens";
import { STORAGE_KEY } from "@shared/theme/colorMode";

const AA = 4.5;

describe("design tokens meet WCAG AA for small text", () => {
  for (const mode of ["light", "dark"]) {
    const t = tokens[mode];
    it(`${mode}: text on every surface`, () => {
      for (const bg of [t.page, t.surface, t.muted]) {
        expect(contrastRatio(t.text, bg)).toBeGreaterThanOrEqual(AA);
        expect(contrastRatio(t.textSecondary, bg)).toBeGreaterThanOrEqual(AA);
      }
    });
    it(`${mode}: the readable teal on the page and on cards`, () => {
      expect(contrastRatio(t.accentText, t.surface)).toBeGreaterThanOrEqual(AA);
      expect(contrastRatio(t.accentText, t.page)).toBeGreaterThanOrEqual(AA);
    });
  }

  it("white text on the filled teal button, in every state", () => {
    for (const bg of [teal.fill, teal.fillHover, teal.fillPressed]) {
      expect(contrastRatio("#ffffff", bg)).toBeGreaterThanOrEqual(AA);
    }
  });

  it("light mode: chips and badges read on their tint", () => {
    const s = tokens.light.status;
    for (const k of Object.keys(s)) expect(contrastRatio(s[k].dark, s[k].tint)).toBeGreaterThanOrEqual(AA);
    expect(contrastRatio(tokens.light.accentText, tokens.light.accentTint)).toBeGreaterThanOrEqual(AA);
  });
});

describe("createAppTheme", () => {
  it("builds a light and a dark theme from the same tokens", () => {
    const light = createAppTheme("light");
    const dark = createAppTheme("dark");
    expect(light.palette.mode).toBe("light");
    expect(dark.palette.mode).toBe("dark");
    expect(light.palette.background.default).toBe(tokens.light.page);
    expect(dark.palette.background.default).toBe(tokens.dark.page);
    expect(light.palette.primary.main).toBe(teal.main);
    expect(light.palette.contrastThreshold).toBe(4.5);
  });

  it("uses Public Sans and the compact scale", () => {
    const { typography } = createAppTheme("light");
    expect(typography.fontFamily).toMatch(/Public Sans/);
    expect(typography.h3.fontSize).toBe("1.7142857142857142rem"); // 24px page title
    expect(typography.body1.fontSize).toBe("1rem"); // 14px
    expect(typography.button.textTransform).toBe("none");
  });

  it("keeps the custom shadows the apps read", () => {
    const theme = createAppTheme("light");
    for (const k of ["card", "dropdown", "dialog", "primary", "secondary", "z8", "z20"]) {
      expect(typeof theme.customShadows[k]).toBe("string");
    }
    expect(theme.shadows).toHaveLength(25);
  });

  it("styles the main components", () => {
    const c = createAppTheme("light").components;
    expect(c.MuiButton.styleOverrides.containedPrimary.backgroundColor).toBe(teal.fill);
    expect(c.MuiCard.styleOverrides.root.borderRadius).toBe(12);
    expect(c.MuiCard.styleOverrides.root.border).toContain(tokens.light.border);
    expect(c.MuiOutlinedInput.styleOverrides.root.borderRadius).toBe(6);
  });

  it("sets only the vertical input padding, so adornments keep their own", () => {
    const o = createAppTheme("light").components.MuiOutlinedInput.styleOverrides;
    for (const slot of ["input", "inputSizeSmall", "inputMultiline", "multiline"]) {
      expect(Object.keys(o[slot]).sort()).toEqual(["paddingBottom", "paddingTop"]);
    }
  });

  it("keeps both MuiBackdrop settings (the loader colour and the dim)", () => {
    const b = createAppTheme("light").components.MuiBackdrop;
    expect(b.defaultProps.sx.color).toBeDefined();
    expect(b.styleOverrides.root.backgroundColor).toBeDefined();
  });

  it("flips the grey scale in dark mode so grey surfaces turn dark", () => {
    expect(createAppTheme("light").palette.grey[200]).not.toBe(createAppTheme("dark").palette.grey[200]);
    expect(createAppTheme("dark").palette.grey[900].toLowerCase()).toBe("#f9fafb");
  });
});

function Probe() {
  const { mode, toggleMode } = useColorMode();
  return (
    <button type="button" onClick={toggleMode}>
      mode: {mode}
    </button>
  );
}

describe("ThemeProvider and the dark mode switch", () => {
  it("starts in light, switches, tells the page and remembers it", async () => {
    const user = userEvent.setup();
    render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>
    );
    expect(screen.getByRole("button", { name: "mode: light" })).toBeInTheDocument();
    expect(document.documentElement.dataset.theme).toBe("light");

    await user.click(screen.getByRole("button", { name: "mode: light" }));
    expect(screen.getByRole("button", { name: "mode: dark" })).toBeInTheDocument();
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(localStorage.getItem(STORAGE_KEY)).toBe("dark");
  });

  it("starts in the saved mode", () => {
    localStorage.setItem(STORAGE_KEY, "dark");
    render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>
    );
    expect(screen.getByRole("button", { name: "mode: dark" })).toBeInTheDocument();
  });
});

import { describe, expect, it, vi } from "vitest";
import { applyChartTheme, CHART_COLORS, currentMode } from "./chartTheme";

describe("chart theme", () => {
  it("reads the mode from the data-theme attribute and defaults to light", () => {
    expect(currentMode({ dataset: { theme: "dark" } })).toBe("dark");
    expect(currentMode({ dataset: { theme: "light" } })).toBe("light");
    expect(currentMode({ dataset: {} })).toBe("light");
    expect(currentMode(null)).toBe("light");
  });

  it("sets the text and grid colours and redraws every chart", () => {
    const update = vi.fn();
    const chart = { defaults: {}, instances: { 1: { update }, 2: { update } } };
    applyChartTheme("dark", chart);
    expect(chart.defaults.color).toBe(CHART_COLORS.dark.text);
    expect(chart.defaults.borderColor).toBe(CHART_COLORS.dark.grid);
    expect(update).toHaveBeenCalledTimes(2);
    applyChartTheme("light", chart);
    expect(chart.defaults.color).toBe(CHART_COLORS.light.text);
  });

  it("keeps going when a chart refuses to update", () => {
    const chart = { defaults: {}, instances: { 1: { update: () => { throw new Error("gone"); } } } };
    expect(() => applyChartTheme("dark", chart)).not.toThrow();
  });
});

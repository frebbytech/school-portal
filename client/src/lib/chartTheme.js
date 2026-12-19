// Chart.js draws on a <canvas>, so it cannot read the theme's colours the way the rest of the page does.
// This keeps its default text and grid colours in step with light / dark mode. It watches the
// `data-theme` attribute that the colour-mode provider sets on <html>, so no theme object is needed here
// (and the chart library stays out of the first download).
import { Chart } from "chart.js";

export const CHART_COLORS = {
  light: { text: "#656c79", grid: "rgba(17, 24, 39, 0.1)" },
  dark: { text: "#9ca3af", grid: "rgba(249, 250, 251, 0.12)" },
};

export function currentMode(root = typeof document !== "undefined" ? document.documentElement : null) {
  return root?.dataset?.theme === "dark" ? "dark" : "light";
}

export function applyChartTheme(mode, chart = Chart) {
  const colors = CHART_COLORS[mode === "dark" ? "dark" : "light"];
  chart.defaults.color = colors.text;
  chart.defaults.borderColor = colors.grid;
  Object.values(chart.instances || {}).forEach((instance) => {
    try {
      instance.update("none");
    } catch {
      // A chart that is being torn down can refuse an update; it will be redrawn with the new colours.
    }
  });
}

let watching = false;

export function watchChartTheme() {
  if (watching || typeof document === "undefined") return;
  watching = true;
  applyChartTheme(currentMode());
  if (typeof MutationObserver === "undefined") return;
  new MutationObserver(() => applyChartTheme(currentMode())).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });
}

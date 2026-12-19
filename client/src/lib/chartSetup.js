// Registers Chart.js's parts and the data-label plugin, once. Every chart component imports this
// file, so the (large) chart library is only downloaded with a screen that draws a chart, not
// with the first page. Importing it more than once is harmless: a module runs only once.
import { Chart, registerables } from "chart.js";
import ChartDataLabels from "chartjs-plugin-datalabels";
import { watchChartTheme } from "./chartTheme";

Chart.register(...registerables);
Chart.register(ChartDataLabels);
watchChartTheme();

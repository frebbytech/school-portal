import { describe, expect, it } from "vitest";
import { join } from "node:path";
import { eagerGraph } from "./importGraph";

// What loads before the first screen is drawn. Heavy libraries that only a few screens use must
// stay out of it: a plain `import` of any of them from the shell, the router or a shared
// component drags it into the first download for every user.
const srcRoot = join(process.cwd(), "src");
const { files, packages } = eagerGraph(join(srcRoot, "main.jsx"), srcRoot);

const HEAVY = [
  "xlsx",
  "chart.js",
  "react-chartjs-2",
  "chartjs-plugin-datalabels",
  "@hello-pangea/dnd",
  "@fullcalendar/core",
  "@fullcalendar/react",
  "@fullcalendar/daygrid",
  "@fullcalendar/timegrid",
  "@fullcalendar/interaction",
  "react-quill-new",
  "quill",
  "@mui/x-date-pickers",
  "@mui/lab",
  "react-to-print",
  "uuid",
];

describe("first-load imports", () => {
  it("reach the app entry", () => {
    expect(files.size).toBeGreaterThan(20);
    expect(packages.has("react")).toBe(true);
  });

  it("do not include heavy libraries that only some screens use", () => {
    const found = HEAVY.filter((name) => packages.has(name)).map(
      (name) => `${name} (imported by ${packages.get(name).replace(srcRoot, "src")})`
    );
    expect(found).toEqual([]);
  });

  it("do not include the lazy screens", () => {
    const eager = [...files].map((f) => f.replace(srcRoot, "src").replace(/\\/g, "/"));
    const pages = eager.filter((f) => /^src\/pages\/(fees|events|sections|session)\//.test(f) && /\.jsx$/.test(f));
    expect(pages).toEqual([]);
  });
});

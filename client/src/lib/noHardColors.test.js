// Dark mode only works if screens take their colours from the theme. This fails when a screen puts a
// fixed white or grey as a background, or a fixed black/grey as text, in a style that the theme could
// have supplied ("background.paper", "text.primary", "divider", ...).
//
// Left out on purpose (see ALLOWED): paper documents, which are forced light; user-picked colours;
// charts, which Chart.js draws itself; and hero or gradient banners that are the same in both modes.
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const SRC = path.resolve(__dirname, "..");
const SHARED = path.resolve(__dirname, "../../../shared");

const ALLOWED = [
  /\.test\./,
  /^mockup\//,
  /^lib\/chartSetup/,
  /report-card-2/,
  /FeeReportTemplate/,
  /particlesOption/,
  /^components\/charts\//,
  /^components\/cards\/.*Chart/,
  /gradeColor|overallScoreGradeColor/,
  /^pages\/teacher\/layout\/TeacherFooter/,
  /^components\/notes\/NoteForm/,
  /^pages\/notes\//,
  /^pages\/announcement\/(MoreAnnouncements|AddAnnouncementModal)/,
  /^components\/pages\/houses\/HouseForm/,
  /^pages\/(Login|FindSchool|PageNotFound|Error|About|SchoolSession)\.jsx$/,
  /^pages\/profile\/index/,
  /^pages\/(departments|houses)\//,
  /^components\/cards\/DepartmentCard/,
  /ForceLightTheme/,
];

const RULES = [
  { name: "white background", re: /(bgcolor|backgroundColor|background)\s*[:=]\s*\{?\s*["'](#fff|#ffffff|white)["']/i },
  { name: "grey background", re: /(bgcolor|backgroundColor|background)\s*[:=]\s*\{?\s*["'](whitesmoke|#f5f5f5|#f8f9fa|lightgr[ae]y)["']/i },
  { name: "fixed grey border", re: /border[A-Za-z]*\s*[:=]\s*\{?\s*["'][^"']*(#ccc|#ddd|#e0e0e0|lightgr[ae]y)/i },
  { name: "fixed dark text", re: /\bcolor\s*[:=]\s*\{?\s*["'](#000|#000000|black|#333|#333333)["']/i },
];

function walk(dir, base, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "node_modules") continue;
      walk(full, base, out);
    } else if (/\.(jsx|js)$/.test(entry.name)) {
      out.push(path.relative(base, full).split(path.sep).join("/"));
    }
  }
  return out;
}

export function findOffenders(files, read) {
  const offenders = [];
  for (const rel of files) {
    if (ALLOWED.some((re) => re.test(rel))) continue;
    read(rel)
      .split(/\r?\n/)
      .forEach((line, i) => {
        if (/^\s*\/\//.test(line)) return; // commented-out code
        for (const rule of RULES) {
          if (rule.re.test(line)) offenders.push(`${rel}:${i + 1} ${rule.name}: ${line.trim().slice(0, 90)}`);
        }
      });
  }
  return offenders;
}

describe("dark mode", () => {
  it("screens take backgrounds, borders and text colours from the theme", () => {
    const files = walk(SRC, SRC);
    expect(findOffenders(files, (rel) => fs.readFileSync(path.join(SRC, rel), "utf8"))).toEqual([]);
  });

  it("shared components do too", () => {
    const files = walk(SHARED, SHARED).filter((f) => !/^theme\//.test(f));
    expect(findOffenders(files, (rel) => fs.readFileSync(path.join(SHARED, rel), "utf8"))).toEqual([]);
  });

  it("the rules catch what they are meant to", () => {
    const read = () => 'sx={{ bgcolor: "#fff", color: "#333", border: "1px solid #ccc" }}\n// bgcolor: "white"\nsx={{ bgcolor: "background.paper" }}';
    expect(findOffenders(["pages/x.jsx"], read)).toHaveLength(3);
    expect(findOffenders(["pages/x.test.jsx"], read)).toHaveLength(0);
    expect(findOffenders(["components/charts/Bar.jsx"], read)).toHaveLength(0);
  });
});

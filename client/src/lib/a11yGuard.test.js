import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

// Static guard so the basics found in the U7f pass stay fixed.
// Tests run from the app folder (where package.json is).
const root = join(process.cwd(), "src");
// Code both apps use lives in ../shared; the same rules apply to it.
const shared = join(process.cwd(), "..", "shared");
const walk = (dir) =>
  readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : /\.jsx$/.test(n) && !/\.test\./.test(n) ? [p] : [];
  });

const stripComments = (s) =>
  s.replace(/\/\*[\s\S]*?\*\//g, (m) => "\n".repeat(m.split("\n").length - 1)).replace(/^[ \t]*\/\/.*$/gm, "");

const TAG = /<(img|IconButton|a|Card|Stack|Box|div|span|li|tr|td|Paper|CardContent|Typography)\b((?:[^<>{}]|\{(?:[^{}]|\{[^{}]*\})*\})*)>/g;

const findings = () => {
  const out = { iconButton: [], img: [], anchor: [], clickable: [] };
  for (const file of [...walk(root), ...walk(shared)]) {
    const src = stripComments(readFileSync(file, "utf8"));
    for (const m of src.matchAll(TAG)) {
      const [, tag, attrs] = m;
      const where = `${file.replace(root, "src")}:${src.slice(0, m.index).split("\n").length}`;
      if (tag === "IconButton" && !/aria-label|aria-labelledby|aria-hidden|title=/.test(attrs)) out.iconButton.push(where);
      if (tag === "img" && !/\balt=/.test(attrs)) out.img.push(where);
      if (tag === "a" && !/\bhref=|\brole=/.test(attrs)) out.anchor.push(where);
      if (tag !== "img" && tag !== "IconButton" && tag !== "a" && /\bonClick=/.test(attrs) && !/\brole=|\.\.\.clickable|component=\{?["'](a|button)/.test(attrs))
        out.clickable.push(where);
    }
  }
  return out;
};

describe("accessibility basics", () => {
  const found = findings();
  it("every icon-only button has a name", () => expect(found.iconButton).toEqual([]));
  it("every image has an alt attribute", () => expect(found.img).toEqual([]));
  it("no link without an href", () => expect(found.anchor).toEqual([]));
  it("clickable non-buttons use clickable() from lib/a11y", () => expect(found.clickable).toEqual([]));
});

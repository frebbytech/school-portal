import fs from "node:fs";
import path from "node:path";

// Students use phones. These patterns behave badly on a phone, so they must not come back.
const rules = [
  [/\b100vh\b/, "100vh is taller than the visible screen on a phone (use 100svh)"],
  [/\b100vw\b/, "100vw includes the scrollbar and causes sideways scrolling (use 100%)"],
];

describe("phone layout rules", () => {
  it("no component uses 100vh or 100vw", () => {
    const root = path.resolve(__dirname, "..");
    const offenders = [];
    const walk = (dir) => {
      for (const name of fs.readdirSync(dir)) {
        const full = path.join(dir, name);
        if (fs.statSync(full).isDirectory()) walk(full);
        else if (/\.jsx?$/.test(name) && !/\.test\.jsx?$/.test(name)) {
          const text = fs.readFileSync(full, "utf8");
          for (const [re, why] of rules) if (re.test(text)) offenders.push(`${path.relative(root, full)}: ${why}`);
        }
      }
    };
    walk(root);
    // Code both apps use lives in shared/; the same rules apply to it.
    walk(path.resolve(__dirname, "../../../shared"));
    expect(offenders).toEqual([]);
  });

  it("the page height falls back to 100vh only for old browsers, then uses 100svh", () => {
    const css = fs.readFileSync(path.resolve(__dirname, "../index.css"), "utf8");
    expect(css).toMatch(/min-height:\s*100vh;[^\n]*\n\s*min-height:\s*100svh;/);
  });
});

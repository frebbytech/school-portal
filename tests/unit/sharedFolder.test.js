// shared/ is used by both the admin app (client/) and the student app (student/).
// These tests keep that arrangement from breaking in ways only a build would show.
// Rules are written in shared/README.md.

const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..", "..");
const sharedDir = path.join(root, "shared");
const STUB_MARK = "// This file now lives in shared/";

const walk = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : [p];
  });
const rel = (p) => path.relative(sharedDir, p).split(path.sep).join("/");
const code = (p) => fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n");

const sharedFiles = walk(sharedDir).filter((p) => /\.(jsx?|css)$/.test(p));
const sharedCode = sharedFiles.filter((p) => /\.jsx?$/.test(p));

const dedupe = (() => {
  const m = code(path.join(sharedDir, "viteShared.mjs")).match(/const sharedDedupe = \[([\s\S]*?)\];/);
  return [...m[1].matchAll(/"([^"]+)"/g)].map((x) => x[1]);
})();

const importsOf = (src) =>
  [...src.matchAll(/(?:import\s+(?:[^'"]*?\s+from\s+)?|export\s+[^'"]*?\s+from\s+|import\()\s*['"]([^'"]+)['"]/g)].map((x) => x[1]);
const packageOf = (spec) => (spec.startsWith("@") ? spec.split("/").slice(0, 2).join("/") : spec.split("/")[0]);

describe("shared/ only depends on packages and on itself", () => {
  it.each(sharedCode.map(rel))("%s imports nothing from an app", (file) => {
    const full = path.join(sharedDir, file);
    for (const spec of importsOf(code(full))) {
      if (spec.startsWith("@shared/")) {
        expect(fs.existsSync(path.join(sharedDir, spec.slice("@shared/".length)))).toBe(true);
      } else if (spec.startsWith(".")) {
        const target = path.resolve(path.dirname(full), spec);
        // Must stay inside shared/ and point at a real file.
        expect(target.startsWith(sharedDir + path.sep)).toBe(true);
        const found = [target, target + ".js", target + ".jsx", path.join(target, "index.js"), path.join(target, "index.jsx")].some(
          (c) => fs.existsSync(c) && fs.statSync(c).isFile()
        );
        expect(found).toBe(true);
      } else {
        // A package: both builds must resolve it from their own node_modules.
        expect(dedupe).toContain(packageOf(spec));
      }
    }
  });
});

describe("each app re-exports the shared files it used to have", () => {
  const files = sharedCode.map(rel).filter((f) => f !== "viteShared.mjs");

  // A shared file that never existed in an app (new since U17) needs no stub. One that does exist
  // there must be a stub, never a second real copy that could drift.
  it.each(files)("%s: any copy in client/ or student/ is only a re-export", (file) => {
    for (const app of ["client", "student"]) {
      const stub = path.join(root, app, "src", file);
      if (!fs.existsSync(stub)) continue;
      const src = code(stub);
      expect(src.startsWith(STUB_MARK)).toBe(true);
      const shared = code(path.join(sharedDir, file));
      const wants = `@shared/${file}`;
      const lines = src.split("\n").filter((l) => l.startsWith("export"));
      expect(lines.length).toBeGreaterThan(0);
      for (const l of lines) {
        expect(l.includes(`"${wants}"`)).toBe(true);
        if (l.startsWith("export { default }")) expect(/export\s+default\b|as\s+default\b/.test(shared)).toBe(true);
        else {
          const names = l.match(/export \{([^}]*)\}/)[1].split(",").map((n) => n.trim());
          for (const n of names) expect(new RegExp(`export\\s+(?:async\\s+)?(?:const|let|var|function\\*?|class)\\s+${n}\\b|export\\s*\\{[^}]*\\b${n}\\b`).test(shared)).toBe(true);
        }
      }
    }
  });

  it("every re-export in an app points at a file that exists in shared/", () => {
    for (const app of ["client", "student"]) {
      const appFiles = walk(path.join(root, app, "src")).filter((p) => /\.jsx?$/.test(p));
      for (const f of appFiles) {
        const src = code(f);
        if (!src.startsWith(STUB_MARK)) continue;
        for (const spec of importsOf(src)) {
          expect(spec.startsWith("@shared/")).toBe(true);
          expect(fs.existsSync(path.join(sharedDir, spec.slice("@shared/".length)))).toBe(true);
        }
      }
    }
  });
});

describe("both builds are wired to shared/", () => {
  it.each(["client", "student"])("%s/vite.config.js uses the shared settings", (app) => {
    const cfg = code(path.join(root, app, "vite.config.js"));
    expect(cfg).toMatch(/from ['"]\.\.\/shared\/viteShared\.mjs['"]/);
    expect(cfg).toContain("...sharedResolve.alias");
    expect(cfg).toContain("dedupe: sharedResolve.dedupe");
    expect(cfg).toContain("...sharedServer");
  });

  it.each(["client", "student"])("%s/package.json lists every package shared/ imports", (app) => {
    const pkg = JSON.parse(code(path.join(root, app, "package.json")));
    const have = { ...pkg.dependencies, ...pkg.devDependencies };
    for (const name of dedupe) {
      // These come with MUI and React, so neither app has to list them. prop-types (3 shared
      // files) and @mui/system (1 shared file) are imported directly but only installed through
      // MUI. Run `npm install prop-types @mui/system` in each app to make that explicit.
      if (["@emotion/react", "@emotion/styled", "react-dom", "prop-types", "@mui/system"].includes(name)) continue;
      expect(Object.keys(have)).toContain(name);
    }
  });
});

// Walks the imports that run when the app first opens (main.jsx and everything it imports with a
// plain `import ... from`), and lists which libraries and files that pulls in. A lazy
// `import("...")` does not count, because it only runs when that screen opens.
import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";

const EXTENSIONS = ["", ".js", ".jsx", "/index.js", "/index.jsx", ".json"];
// `import x from "y"`, `import "y"`, `export ... from "y"` (not `import("y")`).
const STATIC_IMPORT = /(?:^|\n)\s*(?:import\s+(?:[^"';]*?\s+from\s+)?|export\s+[^"';]*?\s+from\s+)["']([^"']+)["']/g;

const resolveLocal = (spec, from, srcRoot) => {
  // "@shared/..." is the folder both apps use (repo-root/shared); srcRoot is client/src.
  const base = spec.startsWith("@/")
    ? join(srcRoot, spec.slice(2))
    : spec.startsWith("@shared/")
      ? join(srcRoot, "..", "..", "shared", spec.slice("@shared/".length))
      : join(dirname(from), spec);
  for (const ext of EXTENSIONS) {
    const file = base + ext;
    if (existsSync(file) && statSync(file).isFile()) return file;
  }
  return null;
};

const packageName = (spec) => (spec.startsWith("@") ? spec.split("/").slice(0, 2).join("/") : spec.split("/")[0]);

export function eagerGraph(entry, srcRoot) {
  const files = new Set();
  const packages = new Map(); // package -> first file that imports it
  const queue = [entry];
  while (queue.length) {
    const file = queue.pop();
    if (files.has(file)) continue;
    files.add(file);
    if (!/\.(jsx?|tsx?)$/.test(file)) continue;
    const source = readFileSync(file, "utf8");
    for (const match of source.matchAll(STATIC_IMPORT)) {
      const spec = match[1];
      if (spec.startsWith(".") || spec.startsWith("@/") || spec.startsWith("@shared/")) {
        const next = resolveLocal(spec, file, srcRoot);
        if (next) queue.push(next);
      } else if (!spec.startsWith("node:")) {
        const name = packageName(spec);
        if (!packages.has(name)) packages.set(name, file);
      }
    }
  }
  return { files, packages };
}

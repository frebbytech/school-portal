import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

// Tests run from the app folder (where package.json is).
const root = join(process.cwd(), "src");
// Code both apps use lives in ../shared; the same rules apply to it.
const shared = join(process.cwd(), "..", "shared");
const walk = (dir) =>
  readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : /\.(jsx?|tsx?)$/.test(n) ? [p] : [];
  });

describe("forms", () => {
  it("no screen uses Formik; forms are React Hook Form + Yup", () => {
    const bad = [...walk(root), ...walk(shared)]
      .filter((f) => !/noFormik\.test\.js$/.test(f)) // this file names the thing it forbids
      .filter((f) => /from\s+['"]formik|require\(['"]formik/.test(readFileSync(f, "utf8")));
    expect(bad).toEqual([]);
  });
});

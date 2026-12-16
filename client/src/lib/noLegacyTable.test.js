import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

// The old table library is gone; nothing in the app may bring it back.
const root = join(process.cwd(), "src");
// Code both apps use lives in ../shared; the same rules apply to it.
const shared = join(process.cwd(), "..", "shared");
const walk = (dir) =>
  readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : /\.(jsx?|tsx?)$/.test(n) && !/\.test\./.test(n) ? [p] : [];
  });

describe("legacy table library", () => {
  it("is not imported anywhere", () => {
    const offenders = [...walk(root), ...walk(shared)].filter((file) =>
      /from\s+["'](material-table|@material-table\/[^"']+|@mui\/styles)["']|require\(["'](material-table|@mui\/styles)["']\)/.test(readFileSync(file, "utf8"))
    );
    expect(offenders.map((f) => f.replace(root, "src"))).toEqual([]);
  });
});

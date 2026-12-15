import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// A flex item will not shrink below the width of its widest content. The page column in Root.jsx
// is a flex item, so without `minWidth: 0` one wide table (the fee history, a result sheet) makes
// the whole page wider than a phone and it scrolls sideways, with the header cut off on both
// sides. With it the column stays the width of the screen and the table scrolls inside its box.
describe("page layout on a phone", () => {
  const root = readFileSync(join(process.cwd(), "src", "pages", "Root.jsx"), "utf8");

  it("lets the page column shrink to the screen", () => {
    expect(root).toMatch(/flex:\s*1,\s*minWidth:\s*0/);
  });
});

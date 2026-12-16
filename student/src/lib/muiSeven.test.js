import fs from "node:fs";
import path from "node:path";

// The student app is on MUI 7. These patterns either do nothing there (the old Grid
// props make a layout fall apart without any error) or are deprecated or removed.
const rules = [
  [/<Grid\s+(?:[^>]*?\s)?item(?=[\s/>])/s, "legacy Grid `item` (use `size`)"],
  [/<Grid\s[^>]*?\b(xs|sm|md|lg|xl)=\{/s, "legacy Grid breakpoint props (use `size`)"],
  [/\bGrid2\b/, "Grid2 (it is `Grid` in MUI 7)"],
  [/\b(InputProps|inputProps|InputLabelProps|TransitionComponent)=/, "deprecated prop (use `slotProps` / `slots`)"],
  [/\brenderInput=/, "renderInput (removed from the date pickers)"],
  [/from\s+["'](@mui\/styles|@material-ui\/[^"']*|material-table|@material-table\/[^"']*)["']/, "legacy styling or table library"],
];

describe("MUI 7", () => {
  it("source uses no legacy or removed MUI patterns", () => {
    const root = path.resolve(__dirname, "..");
    const offenders = [];
    const walk = (dir) => {
      for (const name of fs.readdirSync(dir)) {
        const full = path.join(dir, name);
        if (fs.statSync(full).isDirectory()) walk(full);
        else if (/\.jsx?$/.test(name) && !name.endsWith(".test.js") && !name.endsWith(".test.jsx")) {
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
});

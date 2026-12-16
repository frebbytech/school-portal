import fs from "node:fs";
import path from "node:path";

// The student app now uses dayjs through "@/lib/dates" only.
describe("no moment", () => {
  it("no source file imports moment or its date-picker adapter", () => {
    const root = path.resolve(__dirname, "..");
    const offenders = [];
    const walk = (dir) => {
      for (const name of fs.readdirSync(dir)) {
        const full = path.join(dir, name);
        if (fs.statSync(full).isDirectory()) walk(full);
        else if (/\.(jsx?|tsx?)$/.test(name) && !name.endsWith("noMoment.test.js")) {
          if (/from\s+["'](moment|@mui\/x-date-pickers\/AdapterMoment)/.test(fs.readFileSync(full, "utf8"))) offenders.push(path.relative(root, full));
        }
      }
    };
    walk(root);
    // Code both apps use lives in shared/; the same rules apply to it.
    walk(path.resolve(__dirname, "../../../shared"));
    expect(offenders).toEqual([]);
  });
});

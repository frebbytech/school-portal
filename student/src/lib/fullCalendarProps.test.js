import fs from "node:fs";
import path from "node:path";

// FullCalendar's `loading` option is a callback (called with true or false). Handing it a
// flag such as `loading={query.isPending}` crashes the calendar as soon as the flag is true
// ("handler.apply is not a function"), which blanked the dashboard while events loaded.
describe("FullCalendar options", () => {
  it("never receives a flag where it expects a function", () => {
    const root = path.resolve(__dirname, "..");
    const offenders = [];
    const walk = (dir) => {
      for (const name of fs.readdirSync(dir)) {
        const full = path.join(dir, name);
        if (fs.statSync(full).isDirectory()) walk(full);
        else if (/\.jsx?$/.test(name) && !/\.test\.jsx?$/.test(name)) {
          const text = fs.readFileSync(full, "utf8");
          if (!text.includes("@fullcalendar/react")) continue;
          const body = text.slice(text.indexOf("<FullCalendar"));
          if (/\bloading=\{(?!\s*(\(|[A-Za-z_$][\w$]*\s*=>|function))/.test(body)) offenders.push(path.relative(root, full));
        }
      }
    };
    walk(root);
    // Code both apps use lives in shared/; the same rules apply to it.
    walk(path.resolve(__dirname, "../../../shared"));
    expect(offenders).toEqual([]);
  });
});

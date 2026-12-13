import { describe, expect, it } from "vitest";
import { compareValues, filterRows, rowKey, safeFileName, sortRows, toCsv } from "./tableLogic";

describe("compareValues", () => {
  it("orders numbers as numbers and text with numbers in order", () => {
    expect(compareValues(2, 10)).toBeLessThan(0);
    expect(compareValues("Class 2", "Class 10")).toBeLessThan(0);
    expect(compareValues("ama", "Kofi")).toBeLessThan(0); // not case-sensitive
  });
  it("orders dates by time, whether they are Date objects or ISO text", () => {
    expect(compareValues("2026-01-05", "2026-01-20")).toBeLessThan(0);
    expect(compareValues(new Date("2026-02-01"), new Date("2026-01-01"))).toBeGreaterThan(0);
  });
  it("puts blanks last", () => {
    expect(compareValues("", "a")).toBeGreaterThan(0);
    expect(compareValues(null, 0)).toBeGreaterThan(0);
    expect(compareValues(undefined, undefined)).toBe(0);
  });
});

describe("sortRows", () => {
  const rows = [{ n: "b", v: 10 }, { n: "a", v: 2 }, { n: "c", v: null }, { n: "d", v: 2 }];
  it("sorts ascending and descending without changing the original, equal values keep their order", () => {
    expect(sortRows(rows, "v", "asc").map((r) => r.n)).toEqual(["a", "d", "b", "c"]);
    expect(sortRows(rows, "v", "desc").map((r) => r.n)).toEqual(["b", "a", "d", "c"]);
    expect(rows.map((r) => r.n)).toEqual(["b", "a", "c", "d"]);
  });
  it("keeps the order when there is no field or direction", () => {
    expect(sortRows(rows, null, "asc")).toBe(rows);
    expect(sortRows(rows, "v", null)).toBe(rows);
  });
});

describe("filterRows", () => {
  const columns = [{ field: "name" }, { field: "code" }, { title: "Actions" }];
  const rows = [{ name: "Ama Mensah", code: "B3" }, { name: "Kofi", code: "B4" }];
  it("matches any searchable column, ignoring case and spaces around the text", () => {
    expect(filterRows(rows, columns, "  mens ")).toEqual([rows[0]]);
    expect(filterRows(rows, columns, "b4")).toEqual([rows[1]]);
  });
  it("returns everything for an empty search and skips columns marked not searchable", () => {
    expect(filterRows(rows, columns, "")).toBe(rows);
    expect(filterRows(rows, [{ field: "name" }, { field: "code", searchable: false }], "b3")).toEqual([]);
  });
});

describe("toCsv", () => {
  const columns = [{ title: "Name", field: "name" }, { title: "Note", field: "note" }, { title: "Actions" }, { title: "Hidden", field: "x", export: false }];
  it("writes a header and one line per row, quoting commas, quotes and line breaks", () => {
    const csv = toCsv([{ name: "Ama", note: 'said "hi", left\nnow', x: 1 }, { name: "Kofi", note: null }], columns);
    expect(csv).toBe('Name,Note\r\nAma,"said ""hi"", left\nnow"\r\nKofi,');
  });
  it("defuses spreadsheet formulas but leaves real numbers alone", () => {
    const csv = toCsv([{ name: "=HYPERLINK(\"x\")", note: "-5" }, { name: "+1+1", note: "@sum" }], columns);
    const lines = csv.split("\r\n");
    expect(lines[1]).toBe("\"'=HYPERLINK(\"\"x\"\")\",-5");
    expect(lines[2]).toBe("'+1+1,'@sum");
  });
});

describe("small helpers", () => {
  it("makes a safe file name", () => {
    expect(safeFileName("Maths / Term 1: 2026?")).toBe("Maths  Term 1 2026");
    expect(safeFileName("???", "table")).toBe("table");
    expect(safeFileName(undefined)).toBe("export");
  });
  it("keys a row by its id, else its place", () => {
    expect(rowKey({ _id: "a" }, 3)).toBe("a");
    expect(rowKey({ id: 7 }, 3)).toBe(7);
    expect(rowKey({}, 3)).toBe(3);
  });
});

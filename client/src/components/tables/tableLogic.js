// The rules of the data table, kept apart from the screen so they can be tested on their own.

// A column is shown, sorted and searched through its `field`; `render` only changes how a cell looks.

const isBlank = (value) => value === undefined || value === null || value === "";

const asTime = (value) => {
  if (value instanceof Date) return value.getTime();
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value)) {
    const time = Date.parse(value);
    return Number.isNaN(time) ? null : time;
  }
  return null;
};

/** Order two cell values: blanks last, numbers as numbers, dates as dates, text with numbers in order ("2" < "10"). */
export const compareValues = (a, b) => {
  const aBlank = isBlank(a);
  const bBlank = isBlank(b);
  if (aBlank || bBlank) return aBlank === bBlank ? 0 : aBlank ? 1 : -1;
  if (typeof a === "number" && typeof b === "number") return a - b;
  const ta = asTime(a);
  const tb = asTime(b);
  if (ta !== null && tb !== null) return ta - tb;
  return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: "base" });
};

/** A new array sorted by one field. `direction` is "asc" or "desc"; anything else keeps the order. Blanks stay last either way. */
export const sortRows = (rows, field, direction) => {
  if (!field || (direction !== "asc" && direction !== "desc")) return rows;
  const sign = direction === "asc" ? 1 : -1;
  return rows
    .map((row, index) => ({ row, index }))
    .sort((x, y) => {
      const a = x.row?.[field];
      const b = y.row?.[field];
      const blank = isBlank(a) || isBlank(b);
      const result = blank ? compareValues(a, b) : sign * compareValues(a, b);
      return result || x.index - y.index; // equal values keep their order
    })
    .map(({ row }) => row);
};

/** Rows where any searchable column's value contains the text (case-insensitive). */
export const filterRows = (rows, columns, query) => {
  const q = String(query ?? "").trim().toLowerCase();
  if (!q) return rows;
  const fields = columns.filter((c) => c.field && c.searchable !== false).map((c) => c.field);
  return rows.filter((row) => fields.some((field) => String(row?.[field] ?? "").toLowerCase().includes(q)));
};

// A cell that begins with = + - @ can run as a formula when a spreadsheet opens the file, so text
// like that is prefixed with an apostrophe. Real numbers are left alone.
const csvCell = (value) => {
  let text = value === undefined || value === null ? "" : value instanceof Date ? value.toISOString() : String(value);
  if (/^[=+\-@\t\r]/.test(text) && Number.isNaN(Number(text))) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

/** CSV text for the given rows and columns (only columns that have a field and are not turned off for export). */
export const toCsv = (rows, columns) => {
  const cols = columns.filter((c) => c.field && c.export !== false);
  const lines = [cols.map((c) => csvCell(c.title ?? c.field)).join(",")];
  rows.forEach((row) => lines.push(cols.map((c) => csvCell(row?.[c.field])).join(",")));
  return lines.join("\r\n");
};

/** A file name that is safe to download as: letters, digits, space, dash, underscore, dot. */
export const safeFileName = (name, fallback = "export") => {
  const cleaned = String(name ?? "").replace(/[^\w .-]+/g, "").trim();
  return cleaned || fallback;
};

/** The key that identifies a row for selection: its id when it has one, otherwise its place in the data. */
export const rowKey = (row, index) => row?._id ?? row?.id ?? index;

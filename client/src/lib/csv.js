// A small CSV writer for downloads. Excel and Sheets run a cell that starts with = + - @ as a
// formula, so a student's name or a note typed as "=HYPERLINK(...)" would execute when the
// file is opened: those cells are written with a leading apostrophe instead.

const cell = (value) => {
  let text = value === null || value === undefined ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(text) && !/^-?\d+(\.\d+)?$/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

/** Rows (arrays) to CSV text, with CRLF line ends as spreadsheets expect. */
export const toCsv = (rows) => rows.map((row) => row.map(cell).join(",")).join("\r\n");

/** Starts a download of CSV text (with a byte-order mark so Excel reads accents correctly). */
export const downloadCsv = (filename, rows) => {
  const blob = new Blob(["﻿", toCsv(rows)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

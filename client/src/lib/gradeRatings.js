// Rules for one row of a grading system (a mark range with its grade and remark),
// shared by the New and Edit grading dialogs and the file import.

// The mark ranges are inclusive (0-49 then 50-59), so two rows overlap when
// their ranges share any mark. `ignoreGrade` lets an edit replace its own row.
export const overlapProblem = (rating, existing = [], ignoreGrade) => {
  const low = Number(rating.lowestMark);
  const high = Number(rating.highestMark);
  if (low > high) return "The lowest mark cannot be higher than the highest mark.";
  const clash = existing.find(
    (row) =>
      row.grade !== ignoreGrade &&
      low <= Number(row.highestMark) &&
      high >= Number(row.lowestMark)
  );
  if (clash) {
    return `${low}-${high} overlaps ${clash.grade} (${clash.lowestMark}-${clash.highestMark}).`;
  }
  return "";
};

// Adds a rating; one with the same grade letter replaces the old row.
export const upsertRating = (list, rating) => {
  const without = list.filter((row) => row.grade !== rating.grade);
  return [...without, rating].sort((a, b) => Number(b.highestMark) - Number(a.highestMark));
};

// Checks every imported row; returns { rows, problems } with spreadsheet row numbers.
export const checkImportedRatings = (rows, schema) => {
  const problems = [];
  const clean = [];
  rows.forEach((row, index) => {
    const label = `Row ${index + 2}`; // row 1 of the sheet holds the headers
    try {
      const value = schema.validateSync(row, { abortEarly: true, stripUnknown: false });
      const clash = overlapProblem(value, clean);
      if (clash) problems.push(`${label}: ${clash}`);
      else clean.push({ ...row, ...value });
    } catch (error) {
      problems.push(`${label}: ${error.errors?.[0] ?? "invalid"}`);
    }
  });
  return { rows: clean, problems };
};

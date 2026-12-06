import dayjs from "@/lib/dates";

/** Age in whole years, or "" when the date of birth is missing or not a date. */
export const ageOf = (dateofbirth, today = dayjs()) => {
  const d = dayjs(dateofbirth);
  if (!dateofbirth || !d.isValid()) return "";
  return Math.max(0, today.diff(d, "year"));
};

/** "Female, 12 yrs", or just the gender when there is no usable date of birth. */
export const genderAge = (student, today) => {
  const gender = student?.gender ? student.gender[0].toUpperCase() + student.gender.slice(1) : "";
  const age = ageOf(student?.dateofbirth, today);
  return [gender, age === "" ? "" : `${age} yrs`].filter(Boolean).join(", ");
};

/** "1-25 of 130" style text for a page. */
export const rangeText = (page, pageSize, total) =>
  total ? `${(page - 1) * pageSize + 1}-${Math.min(page * pageSize, total)} of ${total}` : "0";

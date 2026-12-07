/**
 * Fee facts shown before a promotion. No database here: the route loads the records and
 * these functions add them up with the same money rules as the payment screen.
 */
const { sumAmounts } = require("./money");
const { remainingOf } = require("./feeAllocation");

/**
 * The fee of each class of a term: Map(levelId -> total of its fee items), or null for a
 * class that has no fee record or an empty one (so "not set" is not mistaken for "free").
 */
const feeByLevel = (levelIds, feeDocs) => {
  const totals = new Map();
  for (const id of levelIds) totals.set(String(id), null);
  for (const doc of feeDocs || []) {
    const total = sumAmounts(doc?.amount, "amount");
    if (total > 0 && totals.has(String(doc?.level))) totals.set(String(doc.level), total);
  }
  return totals;
};

/**
 * What each student still owes on earlier terms: the fee of the class each record was made
 * for, less the payments on it, summed over the student's records (never below zero for one
 * record, so an over-paid term cannot cancel another term's debt).
 * records: [{ student, level, payment }]; feeOfLevel: Map(levelId -> total or null).
 * Returns Map(studentId -> amount owed).
 */
const owingByStudent = (records, feeOfLevel) => {
  const owing = new Map();
  for (const r of records || []) {
    const id = String(r?.student);
    const fee = feeOfLevel.get(String(r?.level)) ?? 0;
    const left = remainingOf(fee, sumAmounts(r?.payment, "paid"));
    owing.set(id, sumAmounts([owing.get(id) || 0, left]));
  }
  return owing;
};

/** Total owed by the students in a list, and how many of them owe something. */
const owingTotals = (studentIds, owing) => {
  const amounts = studentIds.map((id) => owing.get(String(id)) || 0);
  return { total: sumAmounts(amounts), students: amounts.filter((a) => a > 0).length };
};

module.exports = { feeByLevel, owingByStudent, owingTotals };

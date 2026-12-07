/**
 * Fee facts shown before a promotion. No database here: the route loads the records and
 * these functions add them up with the same money rules as the payment screen.
 */
const { sumAmounts } = require("./money");
const { remainingOf } = require("./feeAllocation");
const { chargeable } = require("./feeTerms");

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
 * What each student still owes from terms before the new one, by the same rule as the
 * payment screen (feeTerms.js): every term they have a fee record for, plus every term they
 * were in a class even with no record. Each term charges that class's fee less its payments,
 * never below zero, so an over-paid term does not cancel another term's debt.
 * records: [{ student, level, term, payment }]; memberships: [{ student, level, term }];
 * feeOfLevel: Map(levelId -> total or null); exceptTerm: the new term, left out.
 * Returns Map(studentId -> amount owed).
 */
const owingByStudent = (records, feeOfLevel, memberships = [], exceptTerm = null) => {
  const keep = (x) => !exceptTerm || String(x?.term) !== String(exceptTerm);
  const recordsOf = new Map();
  const classesOf = new Map();
  for (const r of (records || []).filter(keep)) recordsOf.set(String(r.student), [...(recordsOf.get(String(r.student)) || []), r]);
  for (const m of (memberships || []).filter(keep)) classesOf.set(String(m.student), [...(classesOf.get(String(m.student)) || []), m]);

  const owing = new Map();
  for (const id of new Set([...recordsOf.keys(), ...classesOf.keys()])) {
    const items = chargeable(recordsOf.get(id) || [], classesOf.get(id) || []);
    const lefts = items.map((item) => {
      const fee = feeOfLevel.get(String(item.level)) ?? 0;
      return remainingOf(fee, sumAmounts(item.record?.payment, "paid"));
    });
    owing.set(id, sumAmounts(lefts));
  }
  return owing;
};

/** Total owed by the students in a list, and how many of them owe something. */
const owingTotals = (studentIds, owing) => {
  const amounts = studentIds.map((id) => owing.get(String(id)) || 0);
  return { total: sumAmounts(amounts), students: amounts.filter((a) => a > 0).length };
};

module.exports = { feeByLevel, owingByStudent, owingTotals };

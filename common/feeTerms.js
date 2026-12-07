/**
 * Which terms a student is charged for (owner decision 2026-12-07): every term for which
 * they have a fee record, AND every term in which they were in a class even though no fee
 * record was ever made (nobody paid or opened the payment screen). A fee unpaid in an
 * earlier term is carried to the next one. A student who joined a class in a later term is
 * not charged for the terms before they joined: they were not in a class then.
 *
 * No database here. records: the student's fee records ({ level, term, ... }).
 * memberships: the classes whose student list holds the student ({ level, term, ... }).
 * Returns one item per charged term: { level, term, record } with record = null when there
 * is none yet. A term's record always wins; for a term with no record the first class
 * found is used, so a student wrongly listed in two classes of one term is charged once.
 */
const chargeable = (records, memberships) => {
  const items = (records || []).map((record) => ({ level: record.level, term: record.term, session: record.session, record }));
  const have = new Set(items.map((i) => String(i.term)));
  for (const m of memberships || []) {
    const key = String(m.term);
    if (have.has(key)) continue;
    have.add(key);
    items.push({ level: m.level, term: m.term, session: m.session, record: null });
  }
  return items;
};

/** Stable id of a ledger row: the record's id, or a placeholder for a term with no record yet. */
const rowId = (item) => (item.record?._id ? String(item.record._id) : `new:${String(item.term)}`);

module.exports = { chargeable, rowId };

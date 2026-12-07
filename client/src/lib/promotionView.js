// Small helpers for the promotion screen. The server decides where each student goes;
// this only chooses defaults and writes the words.

/** What a class does by default: promote, or graduate for the final class; null when it cannot be done. */
export const defaultAction = (cls) => {
  if (cls.graduates) return "graduate";
  return cls.promoteTo ? "promote" : null;
};

/** The actions a class offers, in the order they are shown. */
export const actionsFor = (cls) => {
  const list = [];
  if (cls.graduates) list.push("graduate");
  else if (cls.promoteTo) list.push("promote");
  if (cls.repeatTo) list.push("repeat");
  return list;
};

export const actionLabel = (action, cls) => {
  if (action === "promote") return `Promote to ${cls.promoteTo?.name}`;
  if (action === "repeat") return `Repeat in ${cls.repeatTo?.name}`;
  if (action === "graduate") return "Graduate (leaves the school)";
  return "";
};

/**
 * The choices to send: one per student that is not already placed and whose class can be
 * moved. `picked` holds the person's own changes (student id to action).
 */
export const buildChoices = (classes, picked = {}) =>
  classes.flatMap((cls) => {
    const fallback = defaultAction(cls);
    return cls.students
      .filter((s) => !s.placedIn)
      .map((s) => ({ student: s._id, action: picked[s._id] || fallback }))
      .filter((c) => c.action && actionsFor(cls).includes(c.action));
  });

/** Counts for the confirmation: how many will be promoted, repeat and graduate. */
export const countChoices = (choices) =>
  choices.reduce((n, c) => ({ ...n, [c.action]: (n[c.action] || 0) + 1 }), { promote: 0, repeat: 0, graduate: 0 });

/** Moves an item of a list up or down; returns the same list when it cannot move. */
export const moveItem = (list, index, by) => {
  const to = index + by;
  if (index < 0 || to < 0 || to >= list.length) return list;
  const copy = [...list];
  [copy[index], copy[to]] = [copy[to], copy[index]];
  return copy;
};

/** Class names (without the stream) that exist in the term but are not in the order yet. */
export const missingFromOrder = (order, levelNames) => {
  const have = new Set(order.map((n) => n.trim().toLowerCase()));
  return [...new Set(levelNames.map((n) => n.trim()).filter(Boolean))].filter((n) => !have.has(n.toLowerCase()));
};

export const summaryText = (r) => {
  const parts = [];
  if (r.promoted) parts.push(`${r.promoted} promoted`);
  if (r.repeated) parts.push(`${r.repeated} repeating`);
  if (r.graduated) parts.push(`${r.graduated} graduated`);
  if (r.alreadyPlaced) parts.push(`${r.alreadyPlaced} already placed (left as they were)`);
  return parts.join(", ") || "Nothing needed changing";
};

// ---- Fees shown before promoting --------------------------------------------------------

export const money = (n) => `GHS ${Number(n || 0).toFixed(2)}`;

/** What a class charges in the new term, in words. `fee` is null when none is set. */
export const feeNote = (target) => (target ? (target.fee == null ? "no fee set yet" : `${money(target.fee)} a term`) : "");

const targetOf = (cls, action) => (action === "promote" ? cls.promoteTo : action === "repeat" ? cls.repeatTo : null);

/** Classes of the new term that students are about to enter but that have no fee set. */
export const classesWithoutFee = (classes, choices) => {
  const byStudent = new Map(choices.map((c) => [c.student, c.action]));
  const names = new Set();
  for (const cls of classes) {
    for (const s of cls.students) {
      const target = targetOf(cls, byStudent.get(s._id));
      if (target && target.fee == null) names.add(target.name);
    }
  }
  return [...names];
};

/**
 * What the chosen students already owe on earlier terms, which stays on their old records as
 * arrears: for those moving up or repeating, and for those leaving.
 */
export const owingOfChoices = (classes, choices) => {
  const byStudent = new Map(choices.map((c) => [c.student, c.action]));
  const out = { moving: { total: 0, students: 0 }, leaving: { total: 0, students: 0 } };
  for (const cls of classes) {
    for (const s of cls.students) {
      const action = byStudent.get(s._id);
      if (!action || !(s.owing > 0)) continue;
      const side = action === "graduate" ? out.leaving : out.moving;
      side.total = Math.round((side.total + s.owing) * 100) / 100;
      side.students += 1;
    }
  }
  return out;
};

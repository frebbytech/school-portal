/**
 * Promotion rules, kept free of the database so they can be tested and run on their own.
 *
 * The school keeps an ORDERED list of class names (lowest first), for example
 * ["Nursery", "KG 1", "Class 1", ... "JHS 3"]. The class after a name is the next one in
 * the list; the last one graduates. A class's stream ("A", "B") carries over, so
 * Class 1A is promoted to Class 2A.
 */

const MAX_CLASSES = 40;
const MAX_NAME = 60;

const key = (text) => String(text ?? "").trim().replace(/\s+/g, " ").toLowerCase();
const sameClass = (a, b) => key(a?.name) === key(b?.name) && key(a?.type) === key(b?.type);

/** The ordered list, tidied; or { error } when it is not usable. */
const cleanClassOrder = (input) => {
  if (!Array.isArray(input)) return { error: "The class order must be a list of class names." };
  if (input.length > MAX_CLASSES) return { error: `A school can have at most ${MAX_CLASSES} classes in its order.` };
  const order = [];
  const seen = new Set();
  for (const item of input) {
    if (typeof item !== "string") return { error: "Every class in the order must be text." };
    const name = item.trim().replace(/\s+/g, " ");
    if (!name) return { error: "A class name in the order is blank." };
    if (name.length > MAX_NAME) return { error: `A class name may have at most ${MAX_NAME} characters.` };
    if (seen.has(key(name))) return { error: `"${name}" appears twice in the order.` };
    seen.add(key(name));
    order.push(name);
  }
  return { order };
};

/**
 * What happens to a class at the end of the year.
 * { kind: "next", name } | { kind: "graduate" } | { kind: "unordered" }.
 */
const nextClass = (order, name) => {
  const at = (order || []).findIndex((item) => key(item) === key(name));
  if (at < 0) return { kind: "unordered" };
  if (at === order.length - 1) return { kind: "graduate" };
  return { kind: "next", name: order[at + 1] };
};

/** The class of the new term that matches a class name and stream, or undefined. */
const findTarget = (toLevels, name, type) => (toLevels || []).find((l) => sameClass(l.level, { name, type }));

/**
 * One line per class of the old term: what promotion would do, and where each kind of
 * move would land. `problem` explains why a class cannot be promoted yet.
 */
const planClasses = (order, fromLevels, toLevels) =>
  (fromLevels || []).map((from) => {
    const next = nextClass(order, from.level?.name);
    const repeat = findTarget(toLevels, from.level?.name, from.level?.type);
    const promote = next.kind === "next" ? findTarget(toLevels, next.name, from.level?.type) : undefined;
    let problem = "";
    if (next.kind === "unordered") problem = "This class is not in the class order.";
    else if (next.kind === "next" && !promote) problem = `The new term has no ${next.name}${from.level?.type ? " " + from.level.type : ""} class yet.`;
    return {
      from,
      next,
      promoteTo: promote || null,
      repeatTo: repeat || null,
      graduates: next.kind === "graduate",
      problem,
    };
  });

/**
 * Turns the person's choices into writes, or says why not. Nothing here trusts the
 * browser's idea of where a student goes: the destination is worked out from the class
 * order. Students already placed in the new term are skipped (so running it twice is safe).
 *
 * choices: [{ student, action }] with action promote | repeat | graduate
 * returns { moves: [{ student, to }], graduates: [student], skipped: [student], problems: [{student, reason}] }
 */
const resolveChoices = ({ choices, plan, classOf, placed }) => {
  const moves = [];
  const graduates = [];
  const skipped = [];
  const problems = [];
  const planOf = new Map(plan.map((p) => [String(p.from._id), p]));
  const done = new Set();

  for (const { student, action } of choices) {
    const id = String(student);
    if (done.has(id)) {
      problems.push({ student: id, reason: "The student appears twice." });
      continue;
    }
    done.add(id);
    const classId = classOf.get(id);
    const line = classId && planOf.get(String(classId));
    if (!line) {
      problems.push({ student: id, reason: "The student is not in a class of the old term." });
      continue;
    }
    if (placed.has(id)) {
      skipped.push(id);
      continue;
    }
    if (action === "promote") {
      if (line.next.kind === "graduate") problems.push({ student: id, reason: "This is the final class: choose Graduate or Repeat." });
      else if (!line.promoteTo) problems.push({ student: id, reason: line.problem || "There is no class to promote to." });
      else moves.push({ student: id, to: String(line.promoteTo._id) });
    } else if (action === "repeat") {
      if (!line.repeatTo) problems.push({ student: id, reason: "The new term has no matching class to repeat in." });
      else moves.push({ student: id, to: String(line.repeatTo._id) });
    } else if (action === "graduate") {
      if (!line.graduates) problems.push({ student: id, reason: "Only students of the final class can graduate." });
      else graduates.push(id);
    } else {
      problems.push({ student: id, reason: "Choose promote, repeat or graduate." });
    }
  }
  return { moves, graduates, skipped, problems };
};

module.exports = { cleanClassOrder, nextClass, findTarget, planClasses, resolveChoices, sameClass, MAX_CLASSES };

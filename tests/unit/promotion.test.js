const { cleanClassOrder, nextClass, planClasses, resolveChoices } = require("../../common/promotion");

const lv = (id, name, type = "A") => ({ _id: id, level: { name, type } });
const order = ["Class 1", "Class 2", "Class 3"];

describe("class order", () => {
  it("tidies names and refuses a list that cannot be used", () => {
    expect(cleanClassOrder([" Class  1 ", "Class 2"]).order).toEqual(["Class 1", "Class 2"]);
    expect(cleanClassOrder("x").error).toBeTruthy();
    expect(cleanClassOrder(["A", "a"]).error).toMatch(/twice/);
    expect(cleanClassOrder(["A", " "]).error).toMatch(/blank/);
    expect(cleanClassOrder([1]).error).toBeTruthy();
    expect(cleanClassOrder(new Array(41).fill(0).map((_, i) => `C${i}`)).error).toMatch(/at most 40/);
  });
  it("finds the next class, the end of the line, and a class that is not listed", () => {
    expect(nextClass(order, " class 1 ")).toEqual({ kind: "next", name: "Class 2" });
    expect(nextClass(order, "Class 3")).toEqual({ kind: "graduate" });
    expect(nextClass(order, "Nursery")).toEqual({ kind: "unordered" });
  });
});

describe("planning and resolving a promotion", () => {
  const from = [lv("f1", "Class 1", "A"), lv("f2", "Class 3", "A"), lv("f3", "Nursery", "A")];
  const to = [lv("t1", "Class 1", "A"), lv("t2", "Class 2", "A")];
  const plan = planClasses(order, from, to);

  it("keeps the stream and explains what is missing", () => {
    expect(plan[0].promoteTo._id).toBe("t2");
    expect(plan[0].repeatTo._id).toBe("t1");
    expect(plan[1].graduates).toBe(true);
    expect(plan[1].repeatTo).toBeNull();
    expect(plan[2].problem).toMatch(/not in the class order/);
    const noStream = planClasses(order, [lv("x", "Class 1", "B")], to);
    expect(noStream[0].problem).toMatch(/no Class 2 B class/);
  });

  const classOf = new Map([["s1", "f1"], ["s2", "f1"], ["s3", "f2"], ["s4", "f3"], ["s5", "f1"]]);
  it("works out destinations itself and skips students already placed", () => {
    const r = resolveChoices({
      choices: [
        { student: "s1", action: "promote" },
        { student: "s2", action: "repeat" },
        { student: "s3", action: "graduate" },
        { student: "s5", action: "promote" },
      ],
      plan,
      classOf,
      placed: new Set(["s5"]),
    });
    expect(r.moves).toEqual([{ student: "s1", to: "t2" }, { student: "s2", to: "t1" }]);
    expect(r.graduates).toEqual(["s3"]);
    expect(r.skipped).toEqual(["s5"]);
    expect(r.problems).toEqual([]);
  });
  it("reports every choice that cannot be done", () => {
    const r = resolveChoices({
      choices: [
        { student: "s3", action: "promote" }, // final class
        { student: "s1", action: "graduate" }, // not the final class
        { student: "s4", action: "promote" }, // class not in the order
        { student: "zz", action: "promote" }, // not in the old term
        { student: "s2", action: "fly" },
        { student: "s2", action: "repeat" }, // twice
      ],
      plan,
      classOf,
      placed: new Set(),
    });
    expect(r.problems.map((p) => p.student)).toEqual(["s3", "s1", "s4", "zz", "s2", "s2"]);
    expect(r.moves).toEqual([]);
  });
});

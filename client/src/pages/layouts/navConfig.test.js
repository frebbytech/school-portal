import { describe, expect, it } from "vitest";
import { buildNav, flattenNav, isCurrent, searchNav } from "./navConfig";
import { shellRoutes } from "@/routes/routeTable";
import { listPaths, visibleRoutes } from "@/routes/access";
import { SCHOOL_PERMISSION as P } from "@/mockup/columns/sessionColumns";

const ALL = Object.values(P);
const titles = (sections) => flattenNav(sections).map((p) => p.title);
const keys = (sections) => sections.map((s) => s.key);

describe("the menu a person sees", () => {
  it("gives an administrator every entry when all modules are on", () => {
    const t = titles(buildNav({ role: "administrator", permissions: ALL }));
    for (const name of ["Dashboard", "Sessions", "Levels", "Promotion", "Subjects & Grades", "Examination Portal", "Messages", "Events", "Announcements", "Users", "Settings", "Notes Board", "About"]) {
      expect(t).toContain(name);
    }
    expect(t).toContain("School Fees › Make Payments");
    expect(t).toContain("Students › New Student");
  });

  it("hides modules the school has not switched on, and a section left empty", () => {
    const sections = buildNav({ role: "administrator", permissions: [] });
    const t = titles(sections);
    for (const name of ["Departments & Houses", "Data Uploads", "Messages", "Events", "Announcements", "Users", "Notes Board"]) {
      expect(t).not.toContain(name);
    }
    expect(t.some((x) => x.startsWith("School Fees"))).toBe(false);
    expect(keys(sections)).not.toContain("communication");
    expect(t).toContain("Students › All Students");
  });

  it("gives a teacher only teacher entries", () => {
    const t = titles(buildNav({ role: "teacher", permissions: [P.EVENTS] }));
    expect(t).toEqual(expect.arrayContaining(["Dashboard", "Manage Students › Courses", "Absence Reasons", "Events", "Profile", "About"]));
    for (const name of ["Sessions", "Promotion", "Users", "Settings", "Messages"]) expect(t).not.toContain(name);
  });

  it("shows someone with no role only the pages everyone can open", () => {
    expect(titles(buildNav({}))).toEqual(["About"]);
  });

  it("never lists an empty section", () => {
    for (const role of ["administrator", "teacher", undefined]) {
      for (const permissions of [[], ALL]) {
        for (const s of buildNav({ role, permissions })) expect(s.items.length).toBeGreaterThan(0);
      }
    }
  });

  it.each(["administrator", "teacher"])("every %s entry is a real screen in the route table", (role) => {
    const real = new Set(listPaths(visibleRoutes(shellRoutes, { role, permissions: ALL })));
    const paths = flattenNav(buildNav({ role, permissions: ALL })).map((p) => p.to);
    for (const to of paths) expect(real.has(to)).toBe(true);
  });
});

describe("page search", () => {
  const pages = flattenNav(buildNav({ role: "administrator", permissions: ALL }));

  it("lists everything for an empty search", () => {
    expect(searchNav(pages, "")).toHaveLength(pages.length);
    expect(searchNav(pages, "   ")).toHaveLength(pages.length);
  });

  it("finds a page by part of its name, ignoring case", () => {
    expect(searchNav(pages, "promo").map((p) => p.to)).toEqual(["/promotion"]);
    expect(searchNav(pages, "PROMO").map((p) => p.to)).toEqual(["/promotion"]);
  });

  it("needs every word, in any order, and also looks at the section", () => {
    expect(searchNav(pages, "fee pay").map((p) => p.title)).toEqual(["School Fees › Make Payments"]);
    expect(searchNav(pages, "payments fees").map((p) => p.title)).toEqual(["School Fees › Make Payments"]);
    expect(searchNav(pages, "communication").map((p) => p.title)).toContain("Messages");
  });

  it("finds nothing for text that matches no page", () => {
    expect(searchNav(pages, "zzzz")).toEqual([]);
  });
});

describe("isCurrent", () => {
  it("matches the home page only on its own", () => {
    expect(isCurrent("/", "/")).toBe(true);
    expect(isCurrent("/student", "/")).toBe(false);
  });

  it("matches a page and the pages under it, not a lookalike", () => {
    expect(isCurrent("/student", "/student")).toBe(true);
    expect(isCurrent("/student/view/123", "/student")).toBe(true);
    expect(isCurrent("/students", "/student")).toBe(false);
  });
});

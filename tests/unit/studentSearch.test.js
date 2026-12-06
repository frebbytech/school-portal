const { searchFilter, escapeRegex } = require("../../common/studentSearch");

describe("student search", () => {
  it("needs every word to match one of the name or number fields", () => {
    const f = searchFilter("ama  mensah");
    expect(f.$and).toHaveLength(2);
    expect(f.$and[0].$or.map((c) => Object.keys(c)[0])).toEqual(["surname", "firstname", "othername", "indexnumber", "phonenumber"]);
  });
  it("escapes pattern characters and bounds the input", () => {
    expect(escapeRegex("a.b*(c)")).toBe("a\\.b\\*\\(c\\)");
    expect(searchFilter("x ".repeat(20)).$and).toHaveLength(5);
    expect(searchFilter("   ")).toBeNull();
    expect(searchFilter(undefined)).toBeNull();
    expect(searchFilter({ $ne: 1 })).toBeNull();
  });
});

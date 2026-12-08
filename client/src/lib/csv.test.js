import { toCsv } from "./csv";

describe("csv", () => {
  it("quotes commas, quotes and new lines", () => {
    expect(toCsv([["a,b", 'say "hi"', "line\nbreak", 3]])).toBe('"a,b","say ""hi""","line\nbreak",3');
  });
  it("joins rows with CRLF and writes empty for missing values", () => {
    expect(toCsv([["x", null], [undefined, 1]])).toBe("x,\r\n,1");
  });
  it("defuses cells a spreadsheet would run as a formula, but keeps plain negative numbers", () => {
    expect(toCsv([["=HYPERLINK(\"http://x\")", "+1 call", "@sum", "-5", "-name"]])).toBe(
      `"'=HYPERLINK(""http://x"")",'+1 call,'@sum,-5,'-name`
    );
  });
});

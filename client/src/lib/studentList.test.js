import dayjs from "dayjs";
import { ageOf, genderAge, rangeText } from "./studentList";

describe("student list helpers", () => {
  const today = dayjs("2026-12-05");
  it("works out age, and does not guess without a date", () => {
    expect(ageOf("2014-12-06", today)).toBe(11);
    expect(ageOf("2014-12-05", today)).toBe(12);
    expect(ageOf("", today)).toBe("");
    expect(ageOf("nope", today)).toBe("");
  });
  it("writes gender and age", () => {
    expect(genderAge({ gender: "female", dateofbirth: "2014-12-05" }, today)).toBe("Female, 12 yrs");
    expect(genderAge({ gender: "male" }, today)).toBe("Male");
    expect(genderAge({}, today)).toBe("");
  });
  it("writes the range of a page", () => {
    expect(rangeText(1, 25, 130)).toBe("1-25 of 130");
    expect(rangeText(6, 25, 130)).toBe("126-130 of 130");
    expect(rangeText(1, 25, 0)).toBe("0");
  });
});

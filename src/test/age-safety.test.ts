import { describe, it, expect } from "vitest";
import { isUnderage, safeText, safeLines, byAge, containsRestricted } from "@/lib/ageSafety";

describe("age safety", () => {
  it("treats users under 18 as minors", () => {
    expect(isUnderage(17)).toBe(true);
    expect(isUnderage(18)).toBe(false);
    expect(isUnderage(null)).toBe(false);
    expect(isUnderage(undefined)).toBe(false);
  });

  it("flags alcohol, drugs, nicotine and energy drinks but not plain caffeine or sleep advice", () => {
    expect(containsRestricted("avoid alcohol before hard training days")).toBe(true);
    expect(containsRestricted("Limit cannabis and vaping")).toBe(true);
    expect(containsRestricted("Avoid energy drink overload")).toBe(true);
    expect(containsRestricted("Cut caffeine 8h before bed")).toBe(false);
  });

  it("drops restricted text only for minors", () => {
    const line = "Avoid alcohol before hard training days.";
    expect(safeText(line, 16)).toBeNull();
    expect(safeText(line, 18)).toBe(line);
    expect(safeText(line, undefined)).toBe(line);
  });

  it("keeps safe lines for minors", () => {
    const lines = ["Cut caffeine 8h before bed.", "Avoid alcohol.", "Hydrate well."];
    expect(safeLines(lines, 15)).toEqual(["Cut caffeine 8h before bed.", "Hydrate well."]);
    expect(safeLines(lines, 30)).toEqual(lines);
  });

  it("picks minor-safe wording by age", () => {
    expect(byAge(16, "adult", "minor")).toBe("minor");
    expect(byAge(20, "adult", "minor")).toBe("adult");
  });
});

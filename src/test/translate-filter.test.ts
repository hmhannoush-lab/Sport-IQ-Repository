import { describe, it, expect } from "vitest";
import { isTranslatable } from "@/lib/translate-filter";

describe("auto-translation text filter", () => {
  it("translates ordinary English that contains words like 'for' or 'if'", () => {
    expect(isTranslatable("Your plan for today")).toBe(true);
    expect(isTranslatable("Log for today")).toBe(true);
    expect(isTranslatable("Sleep if awake")).toBe(true);
    expect(isTranslatable("Hydrate well")).toBe(true);
  });

  it("still skips code, numbers and units", () => {
    expect(isTranslatable("const x = 5;")).toBe(false);
    expect(isTranslatable("return (value);")).toBe(false);
    expect(isTranslatable("120 bpm")).toBe(false);
    expect(isTranslatable("8,432")).toBe(false);
  });
});

import { describe, expect, it } from "vitest";
import {
  checkLimit,
  checkLimitShown,
  checkPastDate,
  parseNumber,
  RECORD_LIMITS,
  WORKOUT_LIMITS,
  GOAL_LIMITS,
} from "@/lib/validation";

describe("workout limits", () => {
  it("rejects a million reps, zero and negative reps, and fractions", () => {
    expect(checkLimit(1_000_000, WORKOUT_LIMITS.reps)).toMatch(/between 1 and 1000/);
    expect(checkLimit(0, WORKOUT_LIMITS.reps)).not.toBeNull();
    expect(checkLimit(-5, WORKOUT_LIMITS.reps)).not.toBeNull();
    expect(checkLimit(8.5, WORKOUT_LIMITS.reps)).toMatch(/whole number/);
    expect(checkLimit(12, WORKOUT_LIMITS.reps)).toBeNull();
  });

  it("rejects impossible durations and set weights", () => {
    expect(checkLimit(0, WORKOUT_LIMITS.durationMin)).not.toBeNull();
    expect(checkLimit(5000, WORKOUT_LIMITS.durationMin)).not.toBeNull();
    expect(checkLimit(45, WORKOUT_LIMITS.durationMin)).toBeNull();
    expect(checkLimit(-10, WORKOUT_LIMITS.setWeightKg)).not.toBeNull();
    expect(checkLimit(9999, WORKOUT_LIMITS.setWeightKg)).not.toBeNull();
    expect(checkLimit(100, WORKOUT_LIMITS.setWeightKg)).toBeNull();
  });
});

describe("record limits", () => {
  it("depend on the unit", () => {
    expect(checkLimit(250, RECORD_LIMITS.kg)).toBeNull();
    expect(checkLimit(2000, RECORD_LIMITS.kg)).not.toBeNull();
    expect(checkLimit(42.2, RECORD_LIMITS.km)).toBeNull();
    expect(checkLimit(-1, RECORD_LIMITS.km)).not.toBeNull();
    expect(checkLimit(0, RECORD_LIMITS.s)).not.toBeNull();
  });

  it("names the limits in the user's own units", () => {
    const toLb = (kg: number) => kg * 2.20462;
    expect(checkLimitShown(2000, RECORD_LIMITS.kg, toLb, "lb")).toMatch(/lb\.$/);
  });
});

describe("goal limits", () => {
  it("cap the timeframe and daily water", () => {
    expect(checkLimit(500, GOAL_LIMITS.timeframeWeeks)).not.toBeNull();
    expect(checkLimit(12, GOAL_LIMITS.timeframeWeeks)).toBeNull();
    expect(checkLimit(20000, GOAL_LIMITS.dailyWaterMl)).not.toBeNull();
  });
});

describe("parsing and dates", () => {
  it("never turns blank or partial text into a number", () => {
    expect(parseNumber("")).toBeNaN();
    expect(parseNumber("  ")).toBeNaN();
    expect(parseNumber("1e6")).toBe(1_000_000);
    expect(parseNumber("12abc")).toBeNaN();
  });

  it("rejects future, ancient and malformed dates", () => {
    expect(checkPastDate("2026-12-30", "2026-12-29")).toMatch(/future/);
    expect(checkPastDate("1900-01-01", "2026-12-29")).not.toBeNull();
    expect(checkPastDate("not-a-date", "2026-12-29")).not.toBeNull();
    expect(checkPastDate("2026-12-29", "2026-12-29")).toBeNull();
  });
});

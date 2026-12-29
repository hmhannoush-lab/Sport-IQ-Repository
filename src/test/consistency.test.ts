import { describe, it, expect } from "vitest";
import { calculateReadiness } from "@/lib/readiness";
import type { TodaySignals } from "@/lib/todaySignals";

const freshSignals = (over: Partial<TodaySignals> = {}): TodaySignals =>
  ({
    fatigue: 1,
    soreness: null,
    soreZones: [],
    injuries: "",
    sleepQuality: 5,
    sleepHours: 8,
    restingHr: null,
    hasAnyData: true,
    ...over,
  }) as unknown as TodaySignals;

describe("readiness agrees with the advice verdict", () => {
  it("does not suggest hard training when the advice verdict is red", () => {
    const r = calculateReadiness(freshSignals(), undefined, [], "red");
    expect(r.workoutType).not.toBe("hard");
    expect(r.workoutType === "easy" || r.workoutType === "rest").toBe(true);
    expect(r.capped).toBe(true);
  });

  it("leaves the suggestion alone when the advice verdict is green", () => {
    const r = calculateReadiness(freshSignals(), undefined, [], "green");
    expect(r.capped).toBe(false);
  });

  it("has no readiness suggestion with no data today", () => {
    const r = calculateReadiness(
      freshSignals({ fatigue: null, sleepQuality: null, sleepHours: null, hasAnyData: false }),
      undefined,
      [],
      "unknown",
    );
    expect(r.overall).toBeNull();
    expect(r.workoutType).toBeNull();
  });
});

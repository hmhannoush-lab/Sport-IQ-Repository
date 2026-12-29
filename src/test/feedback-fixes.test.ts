import { describe, expect, it } from "vitest";
import { checkMetric, checkLimit, PROFILE_LIMITS } from "@/lib/validation";
import { resolveTodaySignals } from "@/lib/todaySignals";
import { calculateReadiness } from "@/lib/readiness";
import { personalAdvice } from "@/lib/advice";
import { buildSeries, seriesStats } from "@/lib/stats";
import { localDateKey, type DailyMetrics, type FatigueEntry, type Profile } from "@/lib/store";

const today = localDateKey(new Date());
const yesterday = localDateKey(new Date(Date.now() - 86_400_000));

const profile: Profile = {
  name: "Test", age: 30, sex: "female", heightCm: 170, weightKg: 68,
  lifestyle: "moderate", diet: "omnivore", goal: "maintain",
};

describe("input limits (validation)", () => {
  it("rejects the out-of-range values the tester entered", () => {
    expect(checkMetric("fatigueLevel", 15)).toMatch(/between 1 and 10/);
    expect(checkMetric("restingHr", 0)).toMatch(/between 30 and 120/);
    expect(checkMetric("sleepHours", 30)).toMatch(/between 0 and 16/);
    expect(checkLimit(-5, PROFILE_LIMITS.age)).toMatch(/Age/);
    expect(checkLimit(250, PROFILE_LIMITS.age)).toMatch(/Age/);
    expect(checkLimit(2000, PROFILE_LIMITS.weightKg)).toMatch(/Weight/);
    expect(checkLimit(50, PROFILE_LIMITS.sessionsPerWeek)).toMatch(/Sessions/);
  });

  it("accepts sensible values and rejects fractions for whole-number scales", () => {
    expect(checkMetric("steps", 8200)).toBeNull();
    expect(checkMetric("sleepHours", 7.5)).toBeNull();
    expect(checkMetric("fatigueLevel", 4)).toBeNull();
    expect(checkMetric("fatigueLevel", 4.5)).toMatch(/whole number/);
    expect(checkLimit(Number.NaN, PROFILE_LIMITS.age)).toMatch(/number/);
  });
});

describe("today's signals", () => {
  it("reports nothing when nothing is logged today", () => {
    const s = resolveTodaySignals({ metrics: {}, fatigue: [] }, today);
    expect(s.hasAnyData).toBe(false);
    expect(s.fatigue).toBeNull();
    expect(s.sleepQuality).toBeNull();
  });

  it("uses today's logged fatigue and ignores an old check-in", () => {
    const old: FatigueEntry = { id: "a", date: yesterday, fatigueLevel: 4, soreness: [], injuries: "", sleepQuality: 3 };
    const metrics: Record<string, DailyMetrics> = {
      [today]: { date: today, waterMl: 0, sleepHours: 0, steps: 0, restingHr: 0, mood: 3, fatigueLevel: 7 },
    };
    const s = resolveTodaySignals({ metrics, fatigue: [old] }, today);
    expect(s.fatigue).toBe(7);
    expect(s.sleepQuality).toBeNull(); // the old check-in must not leak into today
  });
});

describe("readiness and advice without data", () => {
  it("gives no readiness score when nothing is logged", () => {
    const s = resolveTodaySignals({ metrics: {}, fatigue: [] }, today);
    const r = calculateReadiness(s, undefined, []);
    expect(r.overall).toBeNull();
    expect(r.workoutType).toBeNull();
    expect(r.components.sleep).toBeNull();
  });

  it("does not call the user 'well recovered' before anything is logged", () => {
    const s = resolveTodaySignals({ metrics: {}, fatigue: [] }, today);
    const advice = personalAdvice(profile, s, [], {}, []);
    expect(advice.level).toBe("unknown");
    expect(advice.summary).toMatch(/No data yet/);
    expect(advice.training).toHaveLength(0);
    expect(advice.signals.find((x) => x.label === "Fatigue")?.value).toBe("—");
  });

  it("scores readiness only from the components that were logged", () => {
    const metrics: Record<string, DailyMetrics> = {
      [today]: { date: today, waterMl: 0, sleepHours: 8.5, steps: 0, restingHr: 0, mood: 0, fatigueLevel: 2 },
    };
    const s = resolveTodaySignals({ metrics, fatigue: [] }, today);
    const r = calculateReadiness(s, metrics[today], []);
    expect(r.overall).not.toBeNull();
    expect(r.components.nutrition).toBeNull();
    expect(r.components.mood).toBeNull();
  });
});

describe("history series", () => {
  it("treats zeros and empty workout days as not logged", () => {
    const metrics: Record<string, DailyMetrics> = {
      [today]: { date: today, waterMl: 0, sleepHours: 0, steps: 0, restingHr: 0, mood: 3, weightKg: 0 },
    };
    expect(seriesStats(buildSeries("restingHr", 7, metrics, [])).count).toBe(0);
    expect(seriesStats(buildSeries("weightKg", 7, metrics, [])).count).toBe(0);
    expect(seriesStats(buildSeries("workouts", 7, metrics, [])).count).toBe(0);
  });

  it("counts a workout day only when a session was logged", () => {
    const workouts = [{ id: "w", date: today, type: "Run", durationMin: 30, intensity: "medium" as const }];
    const stats = seriesStats(buildSeries("workouts", 7, {}, workouts));
    expect(stats.count).toBe(1);
    expect(stats.last).toBe(30);
  });
});

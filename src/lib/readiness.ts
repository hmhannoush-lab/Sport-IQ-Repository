import { DailyMetrics, Workout } from "./store";
import type { TodaySignals } from "./todaySignals";

/**
 * Readiness is only scored from numbers the user actually logged. A component
 * with no data is null and is left out of the average. If nothing is logged,
 * the whole score is null and the UI says "No data yet".
 */
export interface ReadinessScore {
  overall: number | null; // 0-100, null when nothing is logged
  components: {
    sleep: number | null;
    fatigue: number | null;
    soreness: number | null;
    nutrition: number | null;
    mood: number | null;
  };
  recommendation: string;
  workoutType: "rest" | "easy" | "moderate" | "hard" | null;
  /** True when the training suggestion was lowered to match today's advice verdict. */
  capped: boolean;
  riskFactors: string[];
}

type Components = ReadinessScore["components"];

const WEIGHTS: Record<keyof Components, number> = {
  sleep: 0.25,
  fatigue: 0.25,
  soreness: 0.2,
  nutrition: 0.15,
  mood: 0.15,
};

export function calculateReadiness(
  signals: TodaySignals,
  todaysMetrics: DailyMetrics | undefined,
  recentWorkouts: Workout[],
  adviceLevel: "green" | "amber" | "red" | "unknown" = "unknown",
): ReadinessScore {
  const hasCheckIn = signals.fatigue !== null || signals.sleepQuality !== null || signals.soreZones.length > 0;
  const components: Components = {
    sleep: calculateSleepScore(signals.sleepHours),
    fatigue: calculateFatigueScore(signals.fatigue),
    soreness: hasCheckIn ? calculateSorenessScore(signals.soreZones) : null,
    nutrition: calculateNutritionScore(todaysMetrics),
    mood: calculateMoodScore(todaysMetrics?.mood),
  };

  const available = (Object.keys(components) as (keyof Components)[]).filter((k) => components[k] !== null);
  if (available.length === 0) {
    return {
      overall: null,
      components,
      recommendation: "No data yet. Log today's numbers or a check-in to see your readiness.",
      workoutType: null,
      capped: false,
      riskFactors: [],
    };
  }

  // Average only the components that have data, so a missing value never counts as a score.
  const totalWeight = available.reduce((s, k) => s + WEIGHTS[k], 0);
  const overall = Math.round(
    available.reduce((s, k) => s + (components[k] as number) * WEIGHTS[k], 0) / totalWeight,
  );

  // The readiness score and the advice verdict must not contradict each other: a red advice verdict
  // caps the training suggestion at easy, an amber one at moderate.
  const raw = getWorkoutRecommendation(overall);
  const ceiling = adviceLevel === "red" ? "easy" : adviceLevel === "amber" ? "moderate" : null;
  const workoutType = ceiling && TRAINING_ORDER.indexOf(raw) > TRAINING_ORDER.indexOf(ceiling) ? ceiling : raw;
  const capped = workoutType !== raw;
  return {
    overall,
    components,
    recommendation: getReadinessMessage(overall, workoutType),
    workoutType,
    capped,
    riskFactors: identifyRiskFactors(components, recentWorkouts),
  };
}

function calculateSleepScore(sleepHours: number | null): number | null {
  if (sleepHours === null) return null;
  if (sleepHours >= 8 && sleepHours <= 9) return 100;
  if (sleepHours >= 7 && sleepHours < 8) return 85;
  if (sleepHours >= 6 && sleepHours < 7) return 70;
  if (sleepHours >= 5 && sleepHours < 6) return 50;
  if (sleepHours >= 9 && sleepHours <= 10) return 90;
  return Math.max(0, 100 - Math.abs(sleepHours - 8) * 15);
}

function calculateFatigueScore(fatigueLevel: number | null): number | null {
  if (fatigueLevel === null) return null;
  // 1-10 scale, invert so low fatigue = high score
  return Math.max(0, 100 - fatigueLevel * 10);
}

function calculateSorenessScore(soreness: string[]): number {
  if (soreness.length === 0) return 100;
  if (soreness.length === 1) return 70;
  if (soreness.length === 2) return 50;
  return 30;
}

function calculateNutritionScore(metrics?: DailyMetrics): number | null {
  const parts = [metrics?.proteinG, metrics?.carbG, metrics?.fatG, metrics?.calories];
  const logged = parts.filter((v) => typeof v === "number" && v > 0).length;
  if (logged === 0) return null;
  return logged * 25;
}

function calculateMoodScore(mood?: number): number | null {
  if (!mood) return null;
  // 1-5 scale
  return Math.round((mood / 5) * 100);
}

const TRAINING_ORDER: ("rest" | "easy" | "moderate" | "hard")[] = ["rest", "easy", "moderate", "hard"];

function getWorkoutRecommendation(overall: number): "rest" | "easy" | "moderate" | "hard" {
  if (overall >= 80) return "hard";
  if (overall >= 60) return "moderate";
  if (overall >= 40) return "easy";
  return "rest";
}

function getReadinessMessage(overall: number, workoutType: string): string {
  if (overall >= 85) return `You're in peak condition! ${workoutType === "hard" ? "Perfect day for a hard session." : ""}`;
  if (overall >= 70) return `Good readiness. Aim for ${workoutType} training today.`;
  if (overall >= 50) return `Moderate readiness. Consider ${workoutType} work or recovery focus.`;
  if (overall >= 30) return `Low readiness. Prioritize ${workoutType} training or active recovery.`;
  return "Recovery day recommended. Your body needs rest.";
}

function identifyRiskFactors(scores: Components, recentWorkouts: Workout[]): string[] {
  const risks: string[] = [];

  if (scores.sleep !== null && scores.sleep < 50) risks.push("⚠️ Insufficient sleep — injury risk elevated");
  if (scores.fatigue !== null && scores.fatigue < 40) risks.push("⚠️ High fatigue — deload recommended");
  if (scores.soreness !== null && scores.soreness < 50) risks.push("⚠️ Multiple sore areas — increase recovery");
  if (scores.nutrition !== null && scores.nutrition < 40) risks.push("⚠️ Poor nutrition tracking — fuel properly");

  const heavyDaysLastWeek = recentWorkouts.filter((w) => w.intensity === "high").length;
  if (heavyDaysLastWeek >= 4) risks.push("⚠️ High training frequency — overtraining risk");

  return risks;
}

import { DailyMetrics, Workout, FatigueEntry } from "./store";

export interface ReadinessScore {
  overall: number; // 0-100
  components: {
    sleep: number; // 0-100
    fatigue: number; // 0-100
    soreness: number; // 0-100
    nutrition: number; // 0-100
    mood: number; // 0-100
  };
  recommendation: string;
  workoutType: "rest" | "easy" | "moderate" | "hard";
  riskFactors: string[];
}

export function calculateReadiness(
  todaysMetrics: DailyMetrics | undefined,
  latestFatigue: FatigueEntry | undefined,
  recentWorkouts: Workout[]
): ReadinessScore {
  const scores = {
    sleep: calculateSleepScore(todaysMetrics?.sleepHours),
    fatigue: calculateFatigueScore(latestFatigue?.fatigueLevel),
    soreness: calculateSorenessScore(latestFatigue?.soreness || []),
    nutrition: calculateNutritionScore(todaysMetrics),
    mood: calculateMoodScore(todaysMetrics?.mood),
  };

  const overall = Math.round(
    (scores.sleep * 0.25 + scores.fatigue * 0.25 + scores.soreness * 0.2 + scores.nutrition * 0.15 + scores.mood * 0.15)
  );

  const workoutType = getWorkoutRecommendation(overall);
  const recommendation = getReadinessMessage(overall, workoutType);
  const riskFactors = identifyRiskFactors(scores, recentWorkouts);

  return {
    overall,
    components: scores,
    recommendation,
    workoutType,
    riskFactors,
  };
}

function calculateSleepScore(sleepHours?: number): number {
  if (!sleepHours) return 50;
  if (sleepHours >= 8 && sleepHours <= 9) return 100;
  if (sleepHours >= 7 && sleepHours < 8) return 85;
  if (sleepHours >= 6 && sleepHours < 7) return 70;
  if (sleepHours >= 5 && sleepHours < 6) return 50;
  if (sleepHours >= 9 && sleepHours <= 10) return 90;
  return Math.max(0, 100 - Math.abs(sleepHours - 8) * 15);
}

function calculateFatigueScore(fatigueLevel?: number): number {
  if (fatigueLevel === undefined) return 60;
  // 1-10 scale, invert so low fatigue = high score
  return Math.max(0, 100 - (fatigueLevel * 10));
}

function calculateSorenessScore(soreness: string[]): number {
  if (soreness.length === 0) return 100;
  if (soreness.length === 1) return 70;
  if (soreness.length === 2) return 50;
  return 30;
}

function calculateNutritionScore(metrics?: DailyMetrics): number {
  if (!metrics) return 60;
  const hasProtein = metrics.proteinG && metrics.proteinG > 0;
  const hasCarbs = metrics.carbG && metrics.carbG > 0;
  const hasFats = metrics.fatG && metrics.fatG > 0;
  const hasCalories = metrics.calories && metrics.calories > 0;

  let score = 0;
  if (hasProtein) score += 25;
  if (hasCarbs) score += 25;
  if (hasFats) score += 25;
  if (hasCalories) score += 25;
  return score || 60;
}

function calculateMoodScore(mood?: number): number {
  if (!mood) return 60;
  // 1-5 scale
  return Math.round((mood / 5) * 100);
}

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

function identifyRiskFactors(scores: ReturnType<typeof calculateReadiness>["components"], recentWorkouts: Workout[]): string[] {
  const risks: string[] = [];

  if (scores.sleep < 50) risks.push("⚠️ Insufficient sleep — injury risk elevated");
  if (scores.fatigue < 40) risks.push("⚠️ High fatigue — deload recommended");
  if (scores.soreness < 50) risks.push("⚠️ Multiple sore areas — increase recovery");
  if (scores.nutrition < 40) risks.push("⚠️ Poor nutrition tracking — fuel properly");

  const heavyDaysLastWeek = recentWorkouts.filter((w) => w.intensity === "high").length;
  if (heavyDaysLastWeek >= 4) risks.push("⚠️ High training frequency — overtraining risk");

  return risks;
}

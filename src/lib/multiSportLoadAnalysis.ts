import { Workout, SportPractice, localDateKey } from "./store";

export interface SportLoad {
  sportId: string;
  customName?: string;
  weeklyVolume: number; // minutes
  weeklyIntensityScore: number; // 0-100
  sessionsThisWeek: number;
  recommendation: string;
  conflictWarning?: string;
}

export interface MultiSportBalance {
  totalWeeklyVolume: number;
  intensityLoad: number; // 0-100
  balance: "balanced" | "sport1-heavy" | "sport2-heavy" | "unbalanced";
  sportLoads: SportLoad[];
  overallWarning?: string;
  recommendations: string[];
}

export function analyzeMultiSportLoad(
  workouts: Workout[],
  sports: SportPractice[]
): MultiSportBalance {
  if (sports.length === 0) {
    return {
      totalWeeklyVolume: 0,
      intensityLoad: 0,
      balance: "balanced",
      sportLoads: [],
      recommendations: ["Track your sports to get load analysis"],
    };
  }

  const last7Days = localDateKey(new Date(Date.now() - 7 * 24 * 60 * 60 * 1000));
  const recentWorkouts = workouts.filter((w) => w.date >= last7Days);

  const sportLoads = sports.map((sport) => {
    const sportWorkouts = recentWorkouts.filter((w) => w.type.toLowerCase().includes(sport.customName?.toLowerCase() || sport.sportId.toLowerCase()));

    const weeklyVolume = sportWorkouts.reduce((sum, w) => sum + w.durationMin, 0);
    const intensityScore =
      sportWorkouts.filter((w) => w.intensity === "high").length * 40 +
      sportWorkouts.filter((w) => w.intensity === "medium").length * 20 +
      sportWorkouts.filter((w) => w.intensity === "low").length * 10;

    return {
      sportId: sport.sportId,
      customName: sport.customName,
      weeklyVolume,
      weeklyIntensityScore: Math.min(100, intensityScore),
      sessionsThisWeek: sportWorkouts.length,
      recommendation: generateSportRecommendation(weeklyVolume, sport.sessionsPerWeek, intensityScore),
    };
  });

  const totalVolume = sportLoads.reduce((sum, s) => sum + s.weeklyVolume, 0);
  const totalIntensity = sportLoads.reduce((sum, s) => sum + s.weeklyIntensityScore, 0) / Math.max(1, sportLoads.length);

  const balance = getBalance(sportLoads);
  const recommendations = generateMultiSportRecommendations(sportLoads, totalVolume, balance);
  const overallWarning = detectConflicts(sportLoads);

  return {
    totalWeeklyVolume: totalVolume,
    intensityLoad: Math.round(totalIntensity),
    balance,
    sportLoads,
    overallWarning,
    recommendations,
  };
}

function generateSportRecommendation(weeklyVolume: number, plannedSessions: number, intensityScore: number): string {
  if (weeklyVolume === 0) return "No sessions logged — plan training";
  if (intensityScore > 80) return "High intensity — consider recovery focus next week";
  if (weeklyVolume > plannedSessions * 90) return "Above planned volume — monitor fatigue";
  if (weeklyVolume < plannedSessions * 60) return "Below planned volume — increase frequency";
  return "On track with plan";
}

function getBalance(sportLoads: SportLoad[]): "balanced" | "sport1-heavy" | "sport2-heavy" | "unbalanced" {
  if (sportLoads.length < 2) return "balanced";

  const volumes = sportLoads.map((s) => s.weeklyVolume);
  const max = Math.max(...volumes);
  const min = Math.min(...volumes);
  const ratio = max / Math.max(1, min);

  if (ratio > 3) {
    const dominantIndex = volumes.findIndex((v) => v === max);
    return dominantIndex === 0 ? "sport1-heavy" : dominantIndex === 1 ? "sport2-heavy" : "unbalanced";
  }
  return "balanced";
}

function generateMultiSportRecommendations(sportLoads: SportLoad[], totalVolume: number, balance: string): string[] {
  const recs: string[] = [];

  if (sportLoads.length > 1 && balance !== "balanced") {
    recs.push("⚖️ Unbalanced load — redistribute training across sports");
  }

  if (totalVolume > 420) {
    recs.push("🚨 Total weekly volume >6hrs — increase recovery focus");
  }

  const highIntensity = sportLoads.filter((s) => s.weeklyIntensityScore > 70).length;
  if (highIntensity > 1) {
    recs.push("🔥 Multiple high-intensity sports — space them out");
  }

  if (sportLoads.some((s) => s.sessionsThisWeek === 0 && s.weeklyVolume === 0)) {
    recs.push("Log training sessions to improve analysis");
  }

  return recs;
}

function detectConflicts(sportLoads: SportLoad[]): string | undefined {
  if (sportLoads.length < 2) return undefined;

  const conflicting = sportLoads.filter((s) => {
    const competing = ["running", "cycling", "soccer", "basketball"].some((sport) => s.customName?.toLowerCase().includes(sport) || s.sportId.includes(sport));
    return competing && s.weeklyIntensityScore > 60;
  });

  if (conflicting.length > 1) {
    return "⚠️ Multiple high-intensity lower-body sports — monitor knee/ankle stress";
  }

  return undefined;
}

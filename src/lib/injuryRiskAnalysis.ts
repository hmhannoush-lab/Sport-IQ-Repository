import { Workout, FatigueEntry, DailyMetrics } from "./store";

export interface InjuryRisk {
  overallRisk: number; // 0-100 percentage
  riskLevel: "low" | "moderate" | "high" | "critical";
  predictedInjuries: PredictedInjury[];
  recommendations: string[];
}

export interface PredictedInjury {
  area: string;
  riskPercentage: number;
  daysUntilRisk: number;
  cause: string;
}

export function analyzeInjuryRisk(
  workouts: Workout[],
  fatigueHistory: FatigueEntry[],
  metricsHistory: Record<string, DailyMetrics>,
  recentSoreness: string[] = []
): InjuryRisk {
  const risks = {
    overtraining: analyzeOvertrainingRisk(workouts, fatigueHistory),
    poorRecovery: analyzePoorRecoveryRisk(fatigueHistory, metricsHistory),
    compensationPattern: analyzeCompensationPatterns(recentSoreness, workouts),
    volumeSpike: analyzeVolumeSpike(workouts),
  };

  const predictedInjuries = generatePredictions(risks, recentSoreness);
  const overallRisk = calculateOverallRisk(risks);
  const riskLevel = getRiskLevel(overallRisk);
  const recommendations = generateRecommendations(overallRisk, predictedInjuries, risks);

  return {
    overallRisk,
    riskLevel,
    predictedInjuries,
    recommendations,
  };
}

function analyzeOvertrainingRisk(workouts: Workout[], fatigueHistory: FatigueEntry[]): number {
  const last7Days = workouts.filter((w) => {
    const daysDiff = (new Date().getTime() - new Date(w.date).getTime()) / (1000 * 60 * 60 * 24);
    return daysDiff <= 7;
  });

  const hardSessions = last7Days.filter((w) => w.intensity === "high").length;
  const totalVolume = last7Days.reduce((sum, w) => sum + w.durationMin, 0);
  const latestFatigue = fatigueHistory[0]?.fatigueLevel || 5;

  let risk = 0;
  if (hardSessions >= 4) risk += 35;
  if (totalVolume > 420) risk += 30; // >60min/day average
  if (latestFatigue >= 7) risk += 25;
  if (hardSessions >= 3 && latestFatigue >= 6) risk += 10;

  return Math.min(100, risk);
}

function analyzePoorRecoveryRisk(fatigueHistory: FatigueEntry[], metricsHistory: Record<string, DailyMetrics>): number {
  if (fatigueHistory.length === 0) return 20;

  const latestFatigue = fatigueHistory[0];
  const averageFatigue = fatigueHistory.slice(0, 7).reduce((sum, f) => sum + f.fatigueLevel, 0) / Math.min(7, fatigueHistory.length);

  let risk = 0;
  if (latestFatigue.sleepQuality <= 2) risk += 40;
  if (latestFatigue.fatigueLevel >= 8) risk += 30;
  if (averageFatigue >= 7) risk += 25;
  if (latestFatigue.soreness.length >= 2) risk += 15;

  return Math.min(100, risk);
}

function analyzeCompensationPatterns(soreness: string[], workouts: Workout[]): number {
  // Detect if same area is sore repeatedly
  let risk = 0;

  if (soreness.length > 0) {
    const isSingleArea = soreness.length === 1;
    const isMultipleWorkoutsSameMuscle = workouts
      .slice(0, 5)
      .filter((w) => w.type.toLowerCase().includes(soreness[0]?.toLowerCase() || "")).length >= 3;

    if (isSingleArea && isMultipleWorkoutsSameMuscle) risk += 50;
    if (soreness.length >= 2) risk += 25; // Multiple sore areas = compensation
  }

  return Math.min(100, risk);
}

function analyzeVolumeSpike(workouts: Workout[]): number {
  if (workouts.length < 7) return 0;

  const thisWeek = workouts.slice(0, 7).reduce((sum, w) => sum + w.durationMin, 0);
  const lastWeek = workouts.slice(7, 14).reduce((sum, w) => sum + w.durationMin, 0);

  if (lastWeek === 0) return 0;
  const volumeIncrease = ((thisWeek - lastWeek) / lastWeek) * 100;

  // >20% increase per week is risky (10% rule)
  if (volumeIncrease > 30) return 60;
  if (volumeIncrease > 20) return 40;
  if (volumeIncrease > 10) return 20;
  return 0;
}

function generatePredictions(
  risks: { overtraining: number; poorRecovery: number; compensationPattern: number; volumeSpike: number },
  soreness: string[]
): PredictedInjury[] {
  const predictions: PredictedInjury[] = [];

  if (risks.overtraining > 50) {
    predictions.push({
      area: "General fatigue-related",
      riskPercentage: risks.overtraining,
      daysUntilRisk: Math.max(3, 14 - Math.round(risks.overtraining / 10)),
      cause: "High training frequency without adequate recovery",
    });
  }

  if (risks.poorRecovery > 50) {
    predictions.push({
      area: "Joint/connective tissue",
      riskPercentage: risks.poorRecovery,
      daysUntilRisk: 7,
      cause: "Poor sleep and high fatigue compromising tissue repair",
    });
  }

  if (risks.compensationPattern > 40 && soreness.length > 0) {
    predictions.push({
      area: `Secondary injury near ${soreness[0] || "affected area"}`,
      riskPercentage: risks.compensationPattern,
      daysUntilRisk: 5,
      cause: `Compensation patterns from ${soreness[0] || "primary soreness"}`,
    });
  }

  if (risks.volumeSpike > 30) {
    predictions.push({
      area: "Stress fracture/overuse injury",
      riskPercentage: risks.volumeSpike,
      daysUntilRisk: 10,
      cause: "Rapid increase in training volume",
    });
  }

  return predictions.sort((a, b) => b.riskPercentage - a.riskPercentage);
}

function calculateOverallRisk(risks: { overtraining: number; poorRecovery: number; compensationPattern: number; volumeSpike: number }): number {
  return Math.round((risks.overtraining * 0.4 + risks.poorRecovery * 0.3 + risks.compensationPattern * 0.2 + risks.volumeSpike * 0.1));
}

function getRiskLevel(overall: number): "low" | "moderate" | "high" | "critical" {
  if (overall >= 70) return "critical";
  if (overall >= 50) return "high";
  if (overall >= 30) return "moderate";
  return "low";
}

function generateRecommendations(overall: number, predictions: PredictedInjury[], risks: any): string[] {
  const recs: string[] = [];

  if (overall >= 70) {
    recs.push("🚨 CRITICAL: Deload this week — reduce volume by 40% and intensity by 60%");
  } else if (overall >= 50) {
    recs.push("⚠️ HIGH RISK: Consider a deload week or reduce training frequency");
  }

  if (risks.overtraining > 50) {
    recs.push("Take 1-2 complete rest days this week");
  }

  if (risks.poorRecovery > 50) {
    recs.push("Prioritize sleep (8+ hours) and increase protein intake");
  }

  if (risks.compensationPattern > 40) {
    recs.push("Address mobility/flexibility in the sore area before returning to heavy training");
  }

  if (risks.volumeSpike > 30) {
    recs.push("Follow 10% rule: Increase weekly volume by max 10%");
  }

  if (predictions.length > 0) {
    recs.push(`Monitor for ${predictions[0].area.toLowerCase()} — high risk area`);
  }

  return recs;
}

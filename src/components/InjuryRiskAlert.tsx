import { useStore } from "@/lib/store";
import { analyzeInjuryRisk } from "@/lib/injuryRiskAnalysis";
import { resolveTodaySignals } from "@/lib/todaySignals";
import { Card } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertTriangle, AlertCircle, TrendingUp, Calendar } from "lucide-react";

export const InjuryRiskAlert = () => {
  const { store } = useStore();
  const signals = resolveTodaySignals(store);
  // No risk verdict until today has data, so this card never disagrees with the 'no data yet' cards.
  if (!signals.hasAnyData) return null;

  const injuryRisk = analyzeInjuryRisk(
    store.workouts,
    store.fatigue,
    store.metrics,
    signals.soreZones
  );

  if (injuryRisk.overallRisk < 30) return null; // Don't show if risk is minimal

  const alertVariant = {
    critical: "destructive" as const,
    high: "default" as const,
    moderate: "default" as const,
    low: "default" as const,
  }[injuryRisk.riskLevel];

  const bgColor = {
    critical: "bg-red-500/10 border-red-500/50",
    high: "bg-orange-500/10 border-orange-500/50",
    moderate: "bg-yellow-500/10 border-yellow-500/50",
    low: "bg-blue-500/10 border-blue-500/50",
  }[injuryRisk.riskLevel];

  const textColor = {
    critical: "text-red-700 dark:text-red-400",
    high: "text-orange-700 dark:text-orange-400",
    moderate: "text-yellow-700 dark:text-yellow-400",
    low: "text-blue-700 dark:text-blue-400",
  }[injuryRisk.riskLevel];

  const icon = {
    critical: AlertTriangle,
    high: AlertTriangle,
    moderate: AlertCircle,
    low: AlertCircle,
  }[injuryRisk.riskLevel];
  const Icon = icon;

  return (
    <Card className={`p-6 border-border/50 ${bgColor}`}>
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-start gap-3">
          <Icon className={`h-5 w-5 mt-0.5 flex-shrink-0 ${textColor}`} />
          <div className="flex-1">
            <h3 className={`font-semibold ${textColor}`}>
              {injuryRisk.riskLevel === "critical" && "🚨 CRITICAL Injury Risk"}
              {injuryRisk.riskLevel === "high" && "⚠️ HIGH Injury Risk"}
              {injuryRisk.riskLevel === "moderate" && "📊 Moderate Injury Risk"}
              {injuryRisk.riskLevel === "low" && "ℹ️ Monitor Injury Risk"}
            </h3>
            <p className="text-sm text-muted-foreground mt-1">
              {injuryRisk.overallRisk}% likelihood in the next 2 weeks
            </p>
          </div>
        </div>

        {/* Predicted Injuries */}
        {injuryRisk.predictedInjuries.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-current/10">
            <p className="text-xs uppercase tracking-widest text-muted-foreground font-semibold">
              High-Risk Areas
            </p>
            {injuryRisk.predictedInjuries.slice(0, 2).map((pred, i) => (
              <div key={i} className="text-sm space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium">{pred.area}</span>
                  <span className="text-xs font-mono text-muted-foreground">{pred.riskPercentage}%</span>
                </div>
                <div className="w-full bg-muted rounded-full h-1.5">
                  <div
                    className={`h-1.5 rounded-full transition-all ${
                      pred.riskPercentage >= 70
                        ? "bg-red-500"
                        : pred.riskPercentage >= 50
                          ? "bg-orange-500"
                          : "bg-yellow-500"
                    }`}
                    style={{ width: `${pred.riskPercentage}%` }}
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  <Calendar className="h-3 w-3 inline mr-1" />
                  ~{pred.daysUntilRisk} days if unchanged
                </p>
                <p className="text-xs text-muted-foreground italic">{pred.cause}</p>
              </div>
            ))}
          </div>
        )}

        {/* Recommendations */}
        <div className="space-y-2 pt-2 border-t border-current/10">
          <p className="text-xs uppercase tracking-widest text-muted-foreground font-semibold">
            Actions to Take
          </p>
          <ul className="space-y-1.5">
            {injuryRisk.recommendations.slice(0, 3).map((rec, i) => (
              <li key={i} className="text-sm flex gap-2">
                <span className="text-muted-foreground">▸</span>
                <span>{rec}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Card>
  );
};

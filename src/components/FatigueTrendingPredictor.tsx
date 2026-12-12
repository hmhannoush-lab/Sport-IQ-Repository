import { useStore } from "@/lib/store";
import { Card } from "@/components/ui/card";
import { AlertCircle, TrendingUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export const FatigueTrendingPredictor = () => {
  const { store } = useStore();
  const predictions = [...store.fatiguePredictions].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 1);

  const latest = predictions[0];

  if (!latest) {
    return (
      <Card className="p-6">
        <div className="flex items-center gap-2 mb-4">
          <TrendingUp className="h-5 w-5" />
          <h3 className="font-semibold">Fatigue Predictor</h3>
        </div>
        <p className="text-sm text-muted-foreground">Start logging workouts to see fatigue predictions.</p>
      </Card>
    );
  }

  const isHigh = latest.overtrainingRisk! > 70;

  return (
    <Card className={`p-6 space-y-4 ${isHigh ? "border-red-200 dark:border-red-800" : ""}`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5" />
          <h3 className="font-semibold">Fatigue Predictor</h3>
        </div>
        {isHigh && <Badge variant="destructive">High Risk</Badge>}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <p className="text-xs text-muted-foreground">Current</p>
          <p className="text-2xl font-bold">{latest.currentFatigue}/10</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Overtraining Risk</p>
          <p className="text-2xl font-bold text-orange-500">{latest.overtrainingRisk}%</p>
        </div>
      </div>

      {latest.recommendedRecoveryDays && (
        <div className="p-3 bg-muted/50 rounded-lg">
          <p className="text-sm font-medium">Recommended Rest Days: {latest.recommendedRecoveryDays}</p>
        </div>
      )}

      {latest.riskFactors && latest.riskFactors.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground">Risk Factors</p>
          {latest.riskFactors.map((factor, i) => (
            <div key={i} className="flex items-start gap-2">
              <AlertCircle className="h-4 w-4 text-orange-500 mt-0.5 flex-shrink-0" />
              <span className="text-xs">{factor}</span>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
};

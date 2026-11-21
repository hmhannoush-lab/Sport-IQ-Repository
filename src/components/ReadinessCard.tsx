import { useStore, localDateKey } from "@/lib/store";
import { calculateReadiness, type ReadinessScore } from "@/lib/readiness";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle, Zap, Heart, Flame, Droplets, Smile } from "lucide-react";

export const ReadinessCard = () => {
  const { store } = useStore();
  const today = localDateKey(new Date());
  const todaysMetrics = store.metrics[today];
  const latestFatigue = store.fatigue[0];
  const recentWorkouts = store.workouts.slice(0, 7);

  const readiness = calculateReadiness(todaysMetrics, latestFatigue, recentWorkouts);

  const getColor = (score: number) => {
    if (score >= 80) return "text-emerald-600 dark:text-emerald-400";
    if (score >= 60) return "text-amber-600 dark:text-amber-400";
    if (score >= 40) return "text-orange-600 dark:text-orange-400";
    return "text-red-600 dark:text-red-400";
  };

  const getWorkoutEmoji = (type: string) => {
    switch (type) {
      case "hard":
        return "🔥";
      case "moderate":
        return "⚡";
      case "easy":
        return "🌱";
      case "rest":
        return "😴";
    }
  };

  return (
    <Card className="p-6 border-border/50 bg-gradient-to-br from-card to-card/50">
      <div className="space-y-6">
        {/* Main Readiness Score */}
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-widest text-muted-foreground mb-1">
              Today's Readiness
            </p>
            <h3 className="text-3xl font-display">{readiness.overall}%</h3>
          </div>
          <div className="text-5xl">{getWorkoutEmoji(readiness.workoutType)}</div>
        </div>

        <Progress
          value={readiness.overall}
          className="h-3 rounded-full"
        />

        {/* Recommendation */}
        <div className="p-3 rounded-lg bg-muted/50 border border-border/50">
          <p className="text-sm font-medium text-foreground">
            {readiness.recommendation}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            Suggested: <span className="font-semibold capitalize">{readiness.workoutType}</span> training
          </p>
        </div>

        {/* Component Breakdown */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <ComponentScore icon={Droplets} label="Sleep" score={readiness.components.sleep} />
          <ComponentScore icon={Heart} label="Fatigue" score={readiness.components.fatigue} />
          <ComponentScore icon={Flame} label="Soreness" score={readiness.components.soreness} />
          <ComponentScore icon={Zap} label="Nutrition" score={readiness.components.nutrition} />
          <ComponentScore icon={Smile} label="Mood" score={readiness.components.mood} />
        </div>

        {/* Risk Factors */}
        {readiness.riskFactors.length > 0 && (
          <Alert variant="default" className="border-orange-500/50 bg-orange-500/10">
            <AlertCircle className="h-4 w-4 text-orange-600 dark:text-orange-400" />
            <AlertDescription className="text-xs">
              <div className="space-y-1">
                {readiness.riskFactors.map((risk, i) => (
                  <div key={i}>{risk}</div>
                ))}
              </div>
            </AlertDescription>
          </Alert>
        )}
      </div>
    </Card>
  );
};

function ComponentScore({ icon: Icon, label, score }: { icon: typeof Droplets; label: string; score: number }) {
  return (
    <div className="p-3 rounded-lg border border-border/50 bg-card/50">
      <Icon className="h-4 w-4 text-muted-foreground mb-1" />
      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="text-lg font-semibold mt-1">{score}</p>
      <div className="w-full bg-muted rounded-full h-1 mt-2">
        <div
          className="bg-primary h-1 rounded-full transition-all"
          style={{ width: `${score}%` }}
        />
      </div>
    </div>
  );
}

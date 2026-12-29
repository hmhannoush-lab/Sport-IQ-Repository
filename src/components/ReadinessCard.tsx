import { useStore, localDateKey } from "@/lib/store";
import { calculateReadiness } from "@/lib/readiness";
import { resolveTodaySignals } from "@/lib/todaySignals";
import { personalAdvice } from "@/lib/advice";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { AlertCircle, Zap, Heart, Flame, Droplets } from "lucide-react";

export const ReadinessCard = () => {
  const { store } = useStore();
  const today = localDateKey(new Date());
  const todaysMetrics = store.metrics[today];
  const signals = resolveTodaySignals(store, today);
  const recentWorkouts = store.workouts.slice(0, 7);

  // Same verdict the Today plan uses, so the training suggestion can never contradict it.
  const advice = store.profile ? personalAdvice(store.profile, signals, store.workouts, store.metrics, store.sports) : null;
  const readiness = calculateReadiness(signals, todaysMetrics, recentWorkouts, advice?.level ?? "unknown");

  const getWorkoutEmoji = (type: string | null) => {
    switch (type) {
      case "hard":
        return "🔥";
      case "moderate":
        return "⚡";
      case "easy":
        return "🌱";
      case "rest":
        return "😴";
      default:
        return "🩺";
    }
  };

  if (readiness.overall === null) {
    return (
      <Card className="p-6 border-border/50 bg-gradient-to-br from-card to-card/50">
        <p className="text-xs uppercase tracking-widest text-muted-foreground mb-1">Today's Readiness</p>
        <h3 className="text-2xl font-display text-muted-foreground">No data yet</h3>
        <p className="text-sm text-muted-foreground mt-2">
          Log sleep, fatigue or nutrition for today and your readiness score will appear here.
        </p>
        <Button
          size="sm"
          variant="outline"
          className="mt-4 rounded-full"
          onClick={() => document.getElementById("log-today")?.scrollIntoView({ behavior: "smooth", block: "start" })}
        >
          Log today
        </Button>
      </Card>
    );
  }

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
          <div className="text-5xl" aria-hidden>{getWorkoutEmoji(readiness.workoutType)}</div>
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
          {readiness.workoutType && (
            <p className="text-xs text-muted-foreground mt-1">
              Suggested: <span className="font-semibold capitalize">{readiness.workoutType}</span> training
            </p>
          )}
          {readiness.capped && (
            <p className="text-xs text-muted-foreground mt-1">
              Lowered to match today's plan: {advice?.summary}
            </p>
          )}
        </div>

        {/* Component Breakdown: components with no data show "No data yet" */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <ComponentScore icon={Droplets} label="Sleep" score={readiness.components.sleep} />
          <ComponentScore icon={Heart} label="Fatigue" score={readiness.components.fatigue} />
          <ComponentScore icon={Flame} label="Soreness" score={readiness.components.soreness} />
          <ComponentScore icon={Zap} label="Nutrition" score={readiness.components.nutrition} />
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

function ComponentScore({ icon: Icon, label, score }: { icon: typeof Droplets; label: string; score: number | null }) {
  return (
    <div className="p-3 rounded-lg border border-border/50 bg-card/50">
      <Icon className="h-4 w-4 text-muted-foreground mb-1" aria-hidden />
      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</p>
      {score === null ? (
        <p className="text-xs text-muted-foreground mt-1.5">No data yet</p>
      ) : (
        <p className="text-lg font-semibold mt-1">{score}</p>
      )}
      <div className="w-full bg-muted rounded-full h-1 mt-2">
        <div
          className="bg-primary h-1 rounded-full transition-all"
          style={{ width: `${score ?? 0}%` }}
        />
      </div>
    </div>
  );
}

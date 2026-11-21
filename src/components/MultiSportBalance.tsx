import { useStore } from "@/lib/store";
import { analyzeMultiSportLoad } from "@/lib/multiSportLoadAnalysis";
import { SPORTS } from "@/lib/sports";
import { Card } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle, TrendingDown, Clock, Zap } from "lucide-react";

export const MultiSportBalance = () => {
  const { store } = useStore();

  if (!store.sports || store.sports.length < 2) return null;

  const analysis = analyzeMultiSportLoad(store.workouts, store.sports);

  const getSportName = (sportId: string, customName?: string) => {
    if (customName) return customName;
    return SPORTS.find((s) => s.id === sportId)?.name || sportId;
  };

  return (
    <Card className="p-6 border-border/50 bg-gradient-to-br from-card to-card/50">
      <div className="space-y-6">
        {/* Header */}
        <div>
          <p className="text-xs uppercase tracking-widest text-muted-foreground mb-1">
            Multi-Sport Analysis
          </p>
          <h3 className="text-2xl font-display">Training Balance</h3>
        </div>

        {/* Overall Load */}
        <div className="grid grid-cols-3 gap-4">
          <div className="p-3 rounded-lg border border-border/50 bg-muted/30">
            <Clock className="h-4 w-4 text-muted-foreground mb-1" />
            <p className="text-xs uppercase tracking-wider text-muted-foreground">Weekly Volume</p>
            <p className="text-2xl font-semibold mt-1">{Math.round(analysis.totalWeeklyVolume / 60)}h</p>
          </div>
          <div className="p-3 rounded-lg border border-border/50 bg-muted/30">
            <Zap className="h-4 w-4 text-muted-foreground mb-1" />
            <p className="text-xs uppercase tracking-wider text-muted-foreground">Intensity Load</p>
            <p className="text-2xl font-semibold mt-1">{analysis.intensityLoad}%</p>
          </div>
          <div className="p-3 rounded-lg border border-border/50 bg-muted/30">
            <TrendingDown className="h-4 w-4 text-muted-foreground mb-1" />
            <p className="text-xs uppercase tracking-wider text-muted-foreground">Balance</p>
            <p className="text-xs font-semibold mt-2 capitalize">
              {analysis.balance === "balanced" ? "✅ Balanced" : "⚠️ " + analysis.balance.replace("-", " ")}
            </p>
          </div>
        </div>

        {/* Per-Sport Breakdown */}
        <div className="space-y-3 pt-2 border-t border-border/50">
          <p className="text-xs uppercase tracking-widest text-muted-foreground font-semibold">
            By Sport
          </p>
          {analysis.sportLoads.map((sport) => (
            <div key={sport.sportId} className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-medium text-sm">{getSportName(sport.sportId, sport.customName)}</span>
                <span className="text-xs text-muted-foreground">
                  {sport.sessionsThisWeek}x • {sport.weeklyVolume}min
                </span>
              </div>
              <div className="flex gap-2 text-xs">
                <div className="flex-1 space-y-1">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Volume</span>
                    <span className="font-mono">{sport.weeklyVolume}m</span>
                  </div>
                  <div className="w-full bg-muted rounded-full h-1">
                    <div
                      className="bg-blue-500 h-1 rounded-full"
                      style={{ width: `${Math.min(100, (sport.weeklyVolume / 300) * 100)}%` }}
                    />
                  </div>
                </div>
                <div className="flex-1 space-y-1">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Intensity</span>
                    <span className="font-mono">{sport.weeklyIntensityScore}%</span>
                  </div>
                  <div className="w-full bg-muted rounded-full h-1">
                    <div
                      className={`h-1 rounded-full ${
                        sport.weeklyIntensityScore >= 70 ? "bg-red-500" : sport.weeklyIntensityScore >= 50 ? "bg-orange-500" : "bg-green-500"
                      }`}
                      style={{ width: `${sport.weeklyIntensityScore}%` }}
                    />
                  </div>
                </div>
              </div>
              <p className="text-xs text-muted-foreground italic">{sport.recommendation}</p>
            </div>
          ))}
        </div>

        {/* Warnings */}
        {analysis.overallWarning && (
          <Alert variant="default" className="border-orange-500/50 bg-orange-500/10">
            <AlertCircle className="h-4 w-4 text-orange-600 dark:text-orange-400" />
            <AlertDescription className="text-xs">{analysis.overallWarning}</AlertDescription>
          </Alert>
        )}

        {/* Recommendations */}
        {analysis.recommendations.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-border/50">
            <p className="text-xs uppercase tracking-widest text-muted-foreground font-semibold">
              Recommendations
            </p>
            <ul className="space-y-1">
              {analysis.recommendations.map((rec, i) => (
                <li key={i} className="text-xs flex gap-2">
                  <span className="text-muted-foreground">▸</span>
                  <span>{rec}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </Card>
  );
};

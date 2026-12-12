import { useStore } from "@/lib/store";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Zap } from "lucide-react";

export const LiveCompetitionDashboard = () => {
  const { store } = useStore();
  const leaderboard = store.leaderboard.filter((e) => e.currentlyTraining).slice(0, 10);

  return (
    <Card className="p-6 space-y-4">
      <div className="flex items-center gap-2">
        <Zap className="h-5 w-5 text-yellow-500" />
        <h3 className="font-semibold">Live Workouts</h3>
      </div>

      {leaderboard.length === 0 ? (
        <p className="text-sm text-muted-foreground">No friends currently training.</p>
      ) : (
        <div className="space-y-3">
          {leaderboard.map((entry, idx) => (
            <div key={entry.athleteId} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
              <div className="flex items-center gap-3 flex-1">
                <Badge variant="outline" className="text-xs">
                  #{idx + 1}
                </Badge>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{entry.athleteName}</p>
                  <p className="text-xs text-muted-foreground">{entry.sport}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm font-semibold">{entry.value}</p>
                <p className="text-xs text-muted-foreground">{entry.metric}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
};

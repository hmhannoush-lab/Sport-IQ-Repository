import { useStore } from "@/lib/store";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Sparkles } from "lucide-react";

export const PostWorkoutDebrief = ({ workoutId }: { workoutId: string }) => {
  const { store } = useStore();
  const debrief = store.workoutDebriefs.find((d) => d.workoutId === workoutId);

  if (!debrief) {
    return null;
  }

  return (
    <Card className="p-4 space-y-3 bg-gradient-to-br from-primary/5 to-transparent border-primary/20">
      <div className="flex items-center gap-2">
        <Sparkles className="h-4 w-4 text-primary" />
        <h4 className="font-semibold text-sm">AI Debrief</h4>
      </div>

      {debrief.insights && debrief.insights.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">Key Insights</p>
          {debrief.insights.map((insight, i) => (
            <div key={i} className="text-sm p-2 bg-background/50 rounded border border-border/50">
              {insight}
            </div>
          ))}
        </div>
      )}

      {debrief.recommendations && debrief.recommendations.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">Recommendations</p>
          <div className="flex flex-wrap gap-2">
            {debrief.recommendations.map((rec, i) => (
              <Badge key={i} variant="secondary" className="text-xs">
                {rec}
              </Badge>
            ))}
          </div>
        </div>
      )}

      {debrief.hrRecoveryScore && (
        <div className="text-xs pt-2 border-t border-border/50">
          <p className="text-muted-foreground">HR Recovery Score: {debrief.hrRecoveryScore}%</p>
        </div>
      )}
    </Card>
  );
};

import { useStore, localDateKey } from "@/lib/store";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Zap } from "lucide-react";
import { useState } from "react";
import { Slider } from "@/components/ui/slider";

export const GoalWorkoutMapperFull = () => {
  const { store, addGoalWorkoutMap } = useStore();
  const [goal, setGoal] = useState("");
  const [sport, setSport] = useState("");
  const [weeks, setWeeks] = useState(4);
  const [generating, setGenerating] = useState(false);

  const sports = Array.from(new Set(store.sports.map((s) => s.sportId)));

  const handleGenerate = () => {
    if (!goal || !sport) return;

    setGenerating(true);

    // Simulate AI generation
    setTimeout(() => {
      const workouts: typeof store.goalWorkoutMaps[0]["generatedWorkouts"] = [
        { date: localDateKey(new Date()), type: "Base Building", durationMin: 60, intensity: "low", purpose: "Build aerobic base" },
        { date: localDateKey(new Date(Date.now() + 86400000)), type: "Speed Work", durationMin: 45, intensity: "high", purpose: "Develop speed" },
        { date: localDateKey(new Date(Date.now() + 172800000)), type: "Strength", durationMin: 50, intensity: "medium", purpose: "Build power" },
      ];

      addGoalWorkoutMap({
        date: localDateKey(new Date()),
        targetGoal: goal,
        sport,
        timeframeWeeks: weeks,
        generatedWorkouts: workouts,
      });

      setGoal("");
      setSport("");
      setWeeks(4);
      setGenerating(false);
    }, 1500);
  };

  return (
    <div className="space-y-6">
      <Card className="p-6 space-y-4">
        <h3 className="font-semibold">Goal → Workout Generator</h3>

        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium">Goal</label>
            <Input
              placeholder="e.g., Run a 5K in under 20 minutes"
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              className="mt-2"
            />
          </div>

          <div>
            <label className="text-sm font-medium">Sport</label>
            <Select value={sport} onValueChange={setSport}>
              <SelectTrigger>
                <SelectValue placeholder="Select sport" />
              </SelectTrigger>
              <SelectContent>
                {sports.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="text-sm font-medium">Timeframe: {weeks} weeks</label>
            <Slider value={[weeks]} onValueChange={([v]) => setWeeks(v)} min={1} max={24} step={1} className="mt-2" />
          </div>

          <Button
            onClick={handleGenerate}
            disabled={!goal || !sport || generating}
            className="w-full"
          >
            <Zap className="h-4 w-4 mr-2" />
            {generating ? "Generating..." : "Generate Workouts"}
          </Button>
        </div>
      </Card>

      {store.goalWorkoutMaps.length > 0 && (
        <Card className="p-6 space-y-4">
          <h4 className="font-semibold">Generated Plans</h4>
          {store.goalWorkoutMaps.slice(0, 3).map((map) => (
            <div key={map.date} className="p-4 bg-muted/50 rounded-lg space-y-3 border border-border">
              <div>
                <p className="font-medium">{map.targetGoal}</p>
                <p className="text-xs text-muted-foreground">
                  {map.sport} • {map.timeframeWeeks} weeks • {map.adherencePercent ? `${map.adherencePercent}% adherence` : "Just created"}
                </p>
              </div>

              <div className="space-y-2">
                {map.generatedWorkouts.map((wo, idx) => (
                  <div key={idx} className="text-sm p-2 bg-background rounded border border-border/50">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-medium">{wo.type}</p>
                        <p className="text-xs text-muted-foreground">{wo.purpose}</p>
                      </div>
                      <span className="text-xs text-muted-foreground">{wo.durationMin}min • {wo.intensity}</span>
                    </div>
                  </div>
                ))}
              </div>

              <Button size="sm" className="w-full" variant="outline">
                <Plus className="h-4 w-4 mr-2" />
                Add to Calendar
              </Button>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
};

import { useStore, localDateKey } from "@/lib/store";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Brain, Plus, TrendingDown, TrendingUp } from "lucide-react";
import { useState } from "react";
import { Slider } from "@/components/ui/slider";
import { toast } from "sonner";

export const MentalPerformanceTracker = () => {
  const { store, addCognitiveLoadEntry } = useStore();
  const [cogLoad, setCogLoad] = useState(5);
  const [stress, setStress] = useState(5);
  const [focus, setFocus] = useState(5);
  const [saved, setSaved] = useState(false);

  const today = localDateKey(new Date());
  const todayEntry = store.cognitiveLoad.find((e) => e.date === today);
  const recentEntries = store.cognitiveLoad.slice(0, 5);

  const handleSave = () => {
    addCognitiveLoadEntry({
      date: today,
      cognitiveLoad: cogLoad,
      stressLevel: stress,
      focusQuality: focus,
    });
    setSaved(true);
    toast.success("Mental performance logged! 🧠");
    setTimeout(() => setSaved(false), 2000);
  };

  const avgCogLoad = recentEntries.length > 0
    ? (recentEntries.reduce((sum, e) => sum + e.cognitiveLoad, 0) / recentEntries.length).toFixed(1)
    : 0;

  return (
    <div className="space-y-6 animate-fade-up">
      <Card className={`p-6 space-y-6 transition-all ${saved ? 'ring-2 ring-green-500' : ''}`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-blue-500" />
            <h3 className="font-semibold">Mental Performance</h3>
          </div>
          {todayEntry && <span className="text-xs bg-green-100 dark:bg-green-950 text-green-700 dark:text-green-300 px-2 py-1 rounded">Logged Today</span>}
        </div>

        <div className="space-y-5">
          <div>
            <div className="flex items-end justify-between mb-2">
              <label className="text-sm font-medium">Cognitive Load</label>
              <span className="text-lg font-bold text-blue-600">{cogLoad}/10</span>
            </div>
            <Slider value={[cogLoad]} onValueChange={([v]) => setCogLoad(v)} max={10} step={1} className="mt-2" />
            <p className="text-xs text-muted-foreground mt-2">{cogLoad <= 3 ? '✅ Well rested' : cogLoad <= 7 ? '⚠️ Normal workload' : '🔴 High cognitive demand'}</p>
          </div>

          <div>
            <div className="flex items-end justify-between mb-2">
              <label className="text-sm font-medium">Stress Level</label>
              <span className="text-lg font-bold text-orange-600">{stress}/10</span>
            </div>
            <Slider value={[stress]} onValueChange={([v]) => setStress(v)} max={10} step={1} className="mt-2" />
            <p className="text-xs text-muted-foreground mt-2">{stress <= 3 ? '😌 Relaxed' : stress <= 7 ? '😐 Moderate stress' : '😰 High stress'}</p>
          </div>

          <div>
            <div className="flex items-end justify-between mb-2">
              <label className="text-sm font-medium">Focus Quality</label>
              <span className="text-lg font-bold text-purple-600">{focus}/10</span>
            </div>
            <Slider value={[focus]} onValueChange={([v]) => setFocus(v)} max={10} step={1} className="mt-2" />
            <p className="text-xs text-muted-foreground mt-2">{focus <= 3 ? '😴 Distracted' : focus <= 7 ? '👁️ Normal focus' : '🎯 Laser focus'}</p>
          </div>
        </div>

        <Button size="sm" onClick={handleSave} className="w-full" disabled={saved}>
          <Plus className="h-4 w-4 mr-2" />
          {saved ? '✓ Logged!' : 'Log Today'}
        </Button>
      </Card>

      {recentEntries.length > 0 && (
        <Card className="p-6">
          <h4 className="font-semibold mb-4">Recent Trend (Last 5 Days)</h4>
          <div className="space-y-3">
            {recentEntries.slice(0, 3).map((entry, idx) => (
              <div key={idx} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                <div>
                  <p className="text-sm font-medium">{entry.date}</p>
                  <p className="text-xs text-muted-foreground">Cognitive: {entry.cognitiveLoad} • Stress: {entry.stressLevel}</p>
                </div>
                <div className="flex items-center gap-2">
                  {entry.focusQuality >= 7 ? (
                    <TrendingUp className="h-4 w-4 text-green-500" />
                  ) : (
                    <TrendingDown className="h-4 w-4 text-orange-500" />
                  )}
                  <span className="text-sm font-semibold text-purple-600">{entry.focusQuality}</span>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-950/20 rounded-lg">
            <p className="text-sm text-blue-700 dark:text-blue-300">
              <strong>Average Cognitive Load:</strong> {avgCogLoad}/10
            </p>
          </div>
        </Card>
      )}
    </div>
  );
};

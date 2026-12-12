import { useStore, localDateKey } from "@/lib/store";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Moon, Plus, Star, Zap } from "lucide-react";
import { useState } from "react";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

export const SleepQualityTracker = () => {
  const { store, addSleepEntry } = useStore();
  const [duration, setDuration] = useState(8);
  const [quality, setQuality] = useState(7);
  const [dreamQuality, setDreamQuality] = useState(5);
  const [notes, setNotes] = useState("");
  const [saved, setSaved] = useState(false);

  const today = localDateKey(new Date());
  const todayEntry = store.sleepData.find((e) => e.date === today);
  const recentSleep = store.sleepData.slice(0, 7);

  const handleSave = () => {
    addSleepEntry({
      date: today,
      duration,
      quality,
      dreamQuality,
      dreamNotes: notes,
    });
    setSaved(true);
    toast.success("Sleep logged! 😴");
    setTimeout(() => setSaved(false), 2000);
  };

  const avgQuality = recentSleep.length > 0
    ? (recentSleep.reduce((sum, e) => sum + e.quality, 0) / recentSleep.length).toFixed(1)
    : 0;

  const recoveryScore = Math.round((duration / 8) * 50 + (quality / 10) * 50);

  return (
    <div className="space-y-6 animate-fade-up">
      <Card className={`p-6 space-y-6 transition-all ${saved ? 'ring-2 ring-blue-500' : ''}`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Moon className="h-5 w-5 text-indigo-500" />
            <h3 className="font-semibold">Sleep Quality</h3>
          </div>
          {todayEntry && <span className="text-xs bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 px-2 py-1 rounded">Logged</span>}
        </div>

        <div className="space-y-5">
          <div>
            <div className="flex items-end justify-between mb-2">
              <label className="text-sm font-medium">Duration</label>
              <span className="text-lg font-bold text-blue-600">{duration.toFixed(1)}h</span>
            </div>
            <Slider value={[duration]} onValueChange={([v]) => setDuration(v)} max={12} step={0.5} />
            <p className="text-xs text-muted-foreground mt-2">{duration < 6 ? '⚠️ Insufficient' : duration >= 7 && duration <= 9 ? '✅ Optimal' : '⏱️ Over-slept'}</p>
          </div>

          <div>
            <div className="flex items-end justify-between mb-2">
              <label className="text-sm font-medium">Sleep Quality</label>
              <span className="text-lg font-bold text-purple-600">{quality}/10</span>
            </div>
            <Slider value={[quality]} onValueChange={([v]) => setQuality(v)} max={10} step={1} />
            <p className="text-xs text-muted-foreground mt-2">{quality <= 3 ? '😴 Poor' : quality <= 7 ? '👍 Good' : '⭐ Excellent'}</p>
          </div>

          <div>
            <div className="flex items-end justify-between mb-2">
              <label className="text-sm font-medium">Dream Quality</label>
              <span className="text-lg font-bold text-pink-600">{dreamQuality}/10</span>
            </div>
            <Slider value={[dreamQuality]} onValueChange={([v]) => setDreamQuality(v)} max={10} step={1} />
            <p className="text-xs text-muted-foreground mt-2">{dreamQuality <= 3 ? '😕 Vague' : dreamQuality <= 7 ? '🎬 Clear dreams' : '✨ Vivid dreams'}</p>
          </div>

          <div>
            <label className="text-sm font-medium">Dream Notes</label>
            <Input
              placeholder="Any memorable dreams or notes..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="mt-2"
            />
          </div>
        </div>

        <div className="p-3 bg-indigo-50 dark:bg-indigo-950/20 rounded-lg flex items-center justify-between">
          <span className="text-sm font-medium text-indigo-700 dark:text-indigo-300">Recovery Score</span>
          <div className="flex items-center gap-2">
            <Zap className="h-4 w-4 text-indigo-600" />
            <span className="text-lg font-bold text-indigo-600">{recoveryScore}%</span>
          </div>
        </div>

        <Button size="sm" onClick={handleSave} className="w-full" disabled={saved}>
          <Plus className="h-4 w-4 mr-2" />
          {saved ? '✓ Logged!' : 'Log Sleep'}
        </Button>
      </Card>

      {recentSleep.length > 0 && (
        <Card className="p-6">
          <div className="flex items-center gap-2 mb-4">
            <Star className="h-5 w-5 text-yellow-500" />
            <h4 className="font-semibold">Last 7 Nights</h4>
          </div>
          <div className="space-y-2">
            {recentSleep.slice(0, 5).map((entry, idx) => (
              <div key={idx} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg hover:bg-muted/80 transition-colors">
                <div className="flex-1">
                  <p className="text-sm font-medium">{entry.date}</p>
                  <p className="text-xs text-muted-foreground">{entry.duration}h sleep • Quality: {entry.quality}/10</p>
                </div>
                <div className="text-right">
                  {entry.quality >= 8 ? (
                    <div className="text-lg">⭐</div>
                  ) : entry.quality >= 6 ? (
                    <div className="text-lg">👍</div>
                  ) : (
                    <div className="text-lg">😴</div>
                  )}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 p-3 bg-indigo-50 dark:bg-indigo-950/20 rounded-lg">
            <p className="text-sm text-indigo-700 dark:text-indigo-300">
              <strong>Average Quality:</strong> {avgQuality}/10
            </p>
          </div>
        </Card>
      )}
    </div>
  );
};

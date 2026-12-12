import { useStore, localDateKey } from "@/lib/store";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Upload, AlertTriangle } from "lucide-react";
import { useState } from "react";

export const VideoFormAnalyzerFull = () => {
  const { store, addVideoAnalysis } = useStore();
  const [exercise, setExercise] = useState("");
  const [formScore, setFormScore] = useState(75);

  const handleUpload = async (file: File) => {
    if (!exercise) return;

    // In a real app, upload to cloud storage
    const fileSize = file.size;

    addVideoAnalysis({
      date: localDateKey(new Date()),
      exercise,
      fileSize,
      formScore,
      issues: [
        {
          frame: 5,
          bodyPart: "knee",
          issue: "Slight valgus detected",
          severity: "low",
          cue: "Drive knees outward",
        },
      ],
      aiCoachingFeedback: "Good form overall. Watch for knee position on descent.",
    });

    setExercise("");
    setFormScore(75);
  };

  return (
    <Card className="p-6 space-y-6">
      <div className="space-y-4">
        <h3 className="font-semibold">Upload Exercise Video</h3>

        <div className="space-y-3">
          <Input
            placeholder="Exercise name (e.g., Squat, Deadlift)"
            value={exercise}
            onChange={(e) => setExercise(e.target.value)}
          />

          <label className="border-2 border-dashed border-border rounded-lg p-6 cursor-pointer hover:border-primary transition-colors block text-center">
            <input
              type="file"
              accept="video/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleUpload(file);
              }}
            />
            <Upload className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
            <p className="text-sm font-medium">Click to upload video</p>
            <p className="text-xs text-muted-foreground">MP4, MOV, or WebM (max 100MB)</p>
          </label>
        </div>
      </div>

      {store.videoAnalyses.length > 0 && (
        <div className="pt-6 border-t border-border space-y-4">
          <h4 className="font-semibold text-sm">Recent Analysis</h4>
          {store.videoAnalyses.slice(0, 5).map((video) => (
            <div key={video.id} className="p-4 bg-muted/50 rounded-lg space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-medium text-sm">{video.exercise}</p>
                  <p className="text-xs text-muted-foreground">{video.date}</p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold text-primary">{video.formScore}</p>
                  <p className="text-xs text-muted-foreground">/100</p>
                </div>
              </div>

              {video.issues && video.issues.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-medium text-muted-foreground">Issues Detected</p>
                  {video.issues.map((issue, idx) => (
                    <div key={idx} className="text-xs p-2 bg-orange-50 dark:bg-orange-950/20 rounded border border-orange-200 dark:border-orange-800">
                      <div className="flex items-start gap-2">
                        <AlertTriangle className="h-3 w-3 text-orange-600 dark:text-orange-400 mt-0.5 flex-shrink-0" />
                        <div className="flex-1">
                          <p className="font-medium capitalize">{issue.bodyPart}: {issue.issue}</p>
                          <p className="text-orange-600 dark:text-orange-400">Cue: {issue.cue}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {video.aiCoachingFeedback && (
                <div className="p-3 bg-blue-50 dark:bg-blue-950/20 rounded border border-blue-200 dark:border-blue-800 text-xs">
                  <p className="text-blue-700 dark:text-blue-300">{video.aiCoachingFeedback}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </Card>
  );
};

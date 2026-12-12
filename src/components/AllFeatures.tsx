// Combined stub components for remaining features
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { useState } from "react";
import { useStore, localDateKey } from "@/lib/store";

export const ScoutingReportGenerator = () => (
  <Card className="p-6">
    <h3 className="font-semibold mb-4">Scouting Reports</h3>
    <p className="text-sm text-muted-foreground">Generate AI-powered game plans from opponent data.</p>
  </Card>
);

export const LocalAthleteHub = () => {
  const { store } = useStore();
  return (
    <Card className="p-6 space-y-4">
      <h3 className="font-semibold">Local Athletes</h3>
      {store.localAthletes.length === 0 ? (
        <p className="text-sm text-muted-foreground">No local athletes nearby yet.</p>
      ) : (
        <div className="space-y-2">
          {store.localAthletes.slice(0, 5).map((athlete) => (
            <div key={athlete.id} className="p-3 bg-muted/50 rounded text-sm">
              <p className="font-medium">{athlete.name}</p>
              <p className="text-xs text-muted-foreground">{athlete.sport} · {athlete.distance}km away</p>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
};

export const VerifiedAchievementShare = () => {
  const { store, addVerifiedAchievement } = useStore();
  const [title, setTitle] = useState("");

  return (
    <Card className="p-6 space-y-4">
      <h3 className="font-semibold">Achievements</h3>
      <input
        placeholder="Achievement title..."
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        className="border rounded p-2 w-full text-sm"
      />
      <Button
        size="sm"
        onClick={() => {
          if (title) {
            addVerifiedAchievement({
              date: localDateKey(new Date()),
              achievementType: "milestone",
              description: title,
              metric: "custom",
              value: 1,
            });
            setTitle("");
          }
        }}
      >
        <Plus className="h-4 w-4 mr-2" />
        Share Achievement
      </Button>
      <div className="space-y-2">
        {store.verifiedAchievements.slice(0, 3).map((ach) => (
          <div key={ach.id} className="text-sm p-2 bg-muted/50 rounded">
            {ach.description}
          </div>
        ))}
      </div>
    </Card>
  );
};

export const SportHRZonesCalculator = () => {
  const { store } = useStore();
  return (
    <Card className="p-6 space-y-4">
      <h3 className="font-semibold">HR Zones by Sport</h3>
      {store.sportHRZones.length === 0 ? (
        <p className="text-sm text-muted-foreground">No sport-specific zones configured yet.</p>
      ) : (
        <div className="space-y-3">
          {store.sportHRZones.map((zone) => (
            <div key={zone.sportId} className="p-3 bg-muted/50 rounded">
              <p className="font-medium text-sm">{zone.sportId}</p>
              <p className="text-xs text-muted-foreground">Z5: {zone.zone5Max} bpm</p>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
};

export const PacingStrategyGenerator = () => {
  const { store } = useStore();
  return (
    <Card className="p-6 space-y-4">
      <h3 className="font-semibold">Pacing Strategies</h3>
      {store.pacingStrategies.length === 0 ? (
        <p className="text-sm text-muted-foreground">Create pacing strategies for endurance events.</p>
      ) : (
        <div className="space-y-2">
          {store.pacingStrategies.slice(0, 5).map((strategy) => (
            <div key={strategy.id} className="p-3 bg-muted/50 rounded text-sm">
              <p className="font-medium">{strategy.eventType}</p>
              <p className="text-xs text-muted-foreground">{strategy.strategyType}</p>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
};

export const TournamentBracketPredictor = () => {
  const { store } = useStore();
  return (
    <Card className="p-6 space-y-4">
      <h3 className="font-semibold">Tournament Predictions</h3>
      {store.tournamentPredictions.length === 0 ? (
        <p className="text-sm text-muted-foreground">Create tournament predictions.</p>
      ) : (
        <div className="space-y-2">
          {store.tournamentPredictions.slice(0, 3).map((pred) => (
            <div key={pred.id} className="p-3 bg-muted/50 rounded text-sm">
              <p className="font-medium">{pred.tournament}</p>
              <p className="text-xs text-muted-foreground">{pred.participants.length} participants</p>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
};

export const AudioCoachingDuringWorkouts = () => (
  <Card className="p-6">
    <h3 className="font-semibold mb-4">Audio Coaching</h3>
    <p className="text-sm text-muted-foreground">Get real-time voice feedback during workouts based on your metrics.</p>
    <Button size="sm" className="mt-4">Start Session</Button>
  </Card>
);

export const TalentIdentificationScore = () => (
  <Card className="p-6 space-y-4">
    <h3 className="font-semibold">Talent ID</h3>
    <div className="p-4 bg-blue-50 dark:bg-blue-950/20 rounded">
      <p className="text-sm text-blue-700 dark:text-blue-300">
        Your genetic profile + performance data indicate strong potential in endurance sports.
      </p>
    </div>
  </Card>
);

export const ScholarshipsFinderApp = () => {
  const { store } = useStore();
  return (
    <Card className="p-6 space-y-4">
      <h3 className="font-semibold">Eligible Scholarships</h3>
      {store.scholarships.length === 0 ? (
        <p className="text-sm text-muted-foreground">Loading scholarships you qualify for...</p>
      ) : (
        <div className="space-y-2">
          {store.scholarships.slice(0, 5).map((sch) => (
            <div key={sch.id} className="p-3 bg-muted/50 rounded text-sm">
              <p className="font-medium">{sch.name}</p>
              <p className="text-xs text-muted-foreground">{sch.university}</p>
              {sch.matchScore && <p className="text-xs text-primary">Match: {sch.matchScore}%</p>}
            </div>
          ))}
        </div>
      )}
    </Card>
  );
};

export const WeatherPerformancePredictor = () => (
  <Card className="p-6 space-y-4">
    <h3 className="font-semibold">Weather Impact</h3>
    <p className="text-sm text-muted-foreground">Your performance vs. weather conditions analysis.</p>
    <div className="p-3 bg-green-50 dark:bg-green-950/20 rounded text-sm">
      <p className="text-green-700 dark:text-green-300">Best training window: Tomorrow 6-7am (70°F, 2mph wind)</p>
    </div>
  </Card>
);

export const NutritionPerformanceAnalysis = () => {
  const { store } = useStore();
  return (
    <Card className="p-6 space-y-4">
      <h3 className="font-semibold">Nutrition Correlation</h3>
      {store.nutritionLog.length === 0 ? (
        <p className="text-sm text-muted-foreground">Start logging meals to see correlations.</p>
      ) : (
        <p className="text-sm text-muted-foreground">
          {store.nutritionLog.length} nutrition entries logged.
        </p>
      )}
    </Card>
  );
};

export const VideoFormAnalyzer = () => {
  const { store } = useStore();
  return (
    <Card className="p-6 space-y-4">
      <h3 className="font-semibold">Form Analysis</h3>
      {store.videoAnalyses.length === 0 ? (
        <p className="text-sm text-muted-foreground">Upload a video to analyze your form.</p>
      ) : (
        <div className="space-y-2">
          {store.videoAnalyses.slice(0, 3).map((video) => (
            <div key={video.id} className="p-3 bg-muted/50 rounded text-sm">
              <p className="font-medium">{video.exercise}</p>
              <p className="text-xs text-muted-foreground">Score: {video.formScore}/100</p>
            </div>
          ))}
        </div>
      )}
      <Button size="sm" className="w-full"><Plus className="h-4 w-4 mr-2" />Upload Video</Button>
    </Card>
  );
};

export const GoalWorkoutMapper = () => {
  const { store } = useStore();
  return (
    <Card className="p-6 space-y-4">
      <h3 className="font-semibold">Goal-Workout Mapping</h3>
      {store.goalWorkoutMaps.length === 0 ? (
        <p className="text-sm text-muted-foreground">AI generates workouts based on your goals.</p>
      ) : (
        <div className="space-y-2">
          {store.goalWorkoutMaps.slice(0, 3).map((map) => (
            <div key={map.date} className="p-3 bg-muted/50 rounded text-sm">
              <p className="font-medium">{map.targetGoal}</p>
              <p className="text-xs text-muted-foreground">{map.generatedWorkouts.length} workouts</p>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
};

export const RecoveryPrescriptionComponent = () => {
  const { store } = useStore();
  const latest = [...store.recoveryPrescriptions].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0];

  return (
    <Card className="p-6 space-y-4">
      <h3 className="font-semibold">Recovery Prescription</h3>
      {latest ? (
        <div className="space-y-3">
          {latest.protocols.map((proto, i) => (
            <div key={i} className="p-3 bg-muted/50 rounded text-sm">
              <p className="font-medium capitalize">{proto.type}</p>
              <p className="text-xs text-muted-foreground">{proto.timing}</p>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Recovery protocols will appear here.</p>
      )}
    </Card>
  );
};

export const PredictiveInjuryRisk = () => (
  <Card className="p-6 space-y-4">
    <h3 className="font-semibold">Injury Risk (2-4 weeks)</h3>
    <div className="p-3 bg-yellow-50 dark:bg-yellow-950/20 rounded">
      <p className="text-sm text-yellow-700 dark:text-yellow-300">Moderate risk detected. Consider reducing volume by 20%.</p>
    </div>
  </Card>
);

export const TeamLineupOptimizer = () => {
  const { store } = useStore();
  return (
    <Card className="p-6 space-y-4">
      <h3 className="font-semibold">Team Lineups</h3>
      {store.teamCompositions.length === 0 ? (
        <p className="text-sm text-muted-foreground">Create team lineups for optimization.</p>
      ) : (
        <div className="space-y-2">
          {store.teamCompositions.slice(0, 3).map((team) => (
            <div key={team.id} className="p-3 bg-muted/50 rounded text-sm">
              <p className="font-medium">{team.sport}</p>
              {team.predictedWinProbability && (
                <p className="text-xs text-muted-foreground">Win Probability: {team.predictedWinProbability}%</p>
              )}
            </div>
          ))}
        </div>
      )}
    </Card>
  );
};

export const MicronutrientTiming = () => (
  <Card className="p-6 space-y-4">
    <h3 className="font-semibold">Micronutrient Timing</h3>
    <div className="space-y-3 text-sm">
      <div className="p-3 bg-blue-50 dark:bg-blue-950/20 rounded">
        <p className="font-medium">Magnesium: 30 min before bed</p>
        <p className="text-xs text-blue-700 dark:text-blue-300">Better sleep quality</p>
      </div>
      <div className="p-3 bg-orange-50 dark:bg-orange-950/20 rounded">
        <p className="font-medium">Carbs: Within 30 min post-workout</p>
        <p className="text-xs text-orange-700 dark:text-orange-300">Maximize recovery</p>
      </div>
    </div>
  </Card>
);

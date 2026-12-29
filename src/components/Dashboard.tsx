import { useStore, todayKey, type DailyMetrics } from "@/lib/store";
import { calcBMI, bmiCategory, calcMacros, hydrationTargetMl } from "@/lib/health";
import { buildSeries, seriesStats } from "@/lib/stats";
import { METRIC_LIMITS } from "@/lib/validation";
import { useUnits, displayWater, kgTo, mlFrom } from "@/lib/units";
import { MetricCard } from "./MetricCard";
import { Motivation } from "./Motivation";
import { AiRecommendations } from "./AiRecommendations";
import { CoachBrief } from "./CoachBrief";
import { ProgressCompare } from "./ProgressCompare";
import { LogToday } from "./LogToday";
import { Trends } from "./Trends";
import { MetricStats } from "./MetricStats";
import { MetricAlerts } from "./MetricAlerts";
import { AlertHistory } from "./AlertHistory";
import { useMetricAlertNotifier } from "@/hooks/use-metric-alert-notifier";
import { ReadinessCard } from "./ReadinessCard";
import { InjuryRiskAlert } from "./InjuryRiskAlert";
import { PersonalAdvice } from "./PersonalAdvice";
import { InjuryPrevention } from "./InjuryPrevention";
import { TodayPlan } from "./TodayPlan";
import { SeeMore } from "./SeeMore";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Droplets, Moon, Footprints, HeartPulse, Scale, Flame, Dumbbell } from "lucide-react";

export const Dashboard = () => {
  const { store, upsertMetrics } = useStore();
  useMetricAlertNotifier();
  const profile = store.profile!;
  const { units, labels } = useUnits();
  const imperial = units === "imperial";
  // Quick-add buttons: a glass and a bottle in the user's units.
  const glass = imperial ? Math.round(mlFrom(8, units)) : 250;
  const bottle = imperial ? Math.round(mlFrom(16, units)) : 500;

  // Only values the user actually logged today. Nothing is filled in with made-up defaults.
  const today: Partial<DailyMetrics> = store.metrics[todayKey()] ?? {};
  const waterMl = today.waterMl ?? 0;

  const bmi = calcBMI(profile);
  const cat = bmiCategory(bmi);
  const macros = calcMacros(profile);
  const hydroTarget = hydrationTargetMl(profile);

  // 7-day series for sparklines
  const stepsSeries = buildSeries("steps", 7, store.metrics, store.workouts);
  const sleepSeries = buildSeries("sleepHours", 7, store.metrics, store.workouts);
  const waterSeries = buildSeries("waterMl", 7, store.metrics, store.workouts);
  const hrSeries = buildSeries("restingHr", 7, store.metrics, store.workouts);
  const weightSeries = buildSeries("weightKg", 7, store.metrics, store.workouts);
  const calSeries = buildSeries("calories", 7, store.metrics, store.workouts);
  const workoutSeries = buildSeries("workouts", 7, store.metrics, store.workouts);

  const stepsStats = seriesStats(stepsSeries);
  const sleepStats = seriesStats(sleepSeries);
  const waterStats = seriesStats(waterSeries);
  const hrStats = seriesStats(hrSeries);
  const weightStats = seriesStats(weightSeries);
  const calStats = seriesStats(calSeries);
  const workoutStats = seriesStats(workoutSeries);

  // Water stays between 0 and the daily maximum (10 L), however often the buttons are pressed.
  const maxWaterMl = METRIC_LIMITS.waterMl.max;
  const addWater = (ml: number) => upsertMetrics(todayKey(), { waterMl: Math.min(maxWaterMl, Math.max(0, waterMl + ml)) });

  // Weight: today's log, else the last logged day, else the weight from setup (labelled as such).
  const weightFromSetup = today.weightKg === undefined && weightStats.count === 0;
  const currentWeight = today.weightKg ?? (weightStats.count > 0 ? weightStats.last : profile.weightKg);
  const currentCalories = today.calories ?? 0;
  const restingHrToday = today.restingHr ?? 0;
  const workoutMinToday = store.workouts
    .filter((w) => w.date === todayKey())
    .reduce((s, w) => s + w.durationMin, 0);

  return (
    <div className="space-y-7 animate-fade-up">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground mb-1">Today · {new Date().toLocaleDateString(undefined, { weekday: "long" })}</p>
          <h2 className="font-display text-4xl sm:text-5xl text-foreground leading-relaxed tracking-tight overflow-visible">
            How you're <span className="text-gradient-sage italic">doing</span>
          </h2>
        </div>
        <p className="text-sm text-muted-foreground">{new Date().toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" })}</p>
      </div>

      {/* Athlete quote and streak at the very top of the page. */}
      <Motivation />

      {/* Essentials first: the plan for today, then readiness, then the numbers. */}
      <TodayPlan />

      <ReadinessCard />

      <InjuryRiskAlert />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          icon={Footprints}
          label="Steps"
          value={today.steps ? today.steps.toLocaleString() : "—"}
          hint={stepsStats.count > 1 ? `7-day avg ${Math.round(stepsStats.avg).toLocaleString()}` : undefined}
          tone={today.steps && today.steps >= 8000 ? "good" : today.steps && today.steps >= 5000 ? "warning" : "default"}
          series={stepsSeries}
          trend={stepsStats.trend}
          trendGoodWhen="up"
        />
        <MetricCard
          icon={Moon}
          label="Sleep"
          value={today.sleepHours ? today.sleepHours.toString() : "—"}
          unit={today.sleepHours ? "h" : ""}
          hint={sleepStats.count > 1 ? `7-day avg ${sleepStats.avg.toFixed(1)} h` : undefined}
          tone={today.sleepHours && today.sleepHours >= 7 ? "good" : today.sleepHours && today.sleepHours >= 6 ? "warning" : "default"}
          series={sleepSeries}
          trend={sleepStats.trend}
          trendGoodWhen="up"
        />
        <MetricCard
          icon={Droplets}
          label="Hydration"
          value={`${displayWater(waterMl, units)}`}
          unit={`/ ${displayWater(hydroTarget, units)} ${labels.water}`}
          tone={waterMl >= hydroTarget ? "good" : waterMl >= hydroTarget * 0.5 ? "warning" : "alert"}
          series={waterSeries}
          trend={waterStats.trend}
          trendGoodWhen="up"
        >
          <Progress value={Math.min(100, (waterMl / hydroTarget) * 100)} className="mt-3 h-2" />
          <div className="flex gap-2 mt-3">
            <Button size="sm" variant="outline" className="flex-1 h-8 text-xs" onClick={() => addWater(glass)} disabled={waterMl + glass > maxWaterMl}>{imperial ? "+8 oz" : "+250"}</Button>
            <Button size="sm" variant="outline" className="flex-1 h-8 text-xs" onClick={() => addWater(bottle)} disabled={waterMl + bottle > maxWaterMl}>{imperial ? "+16 oz" : "+500"}</Button>
            <Button size="sm" variant="ghost" className="h-8 px-2 text-xs" onClick={() => addWater(-glass)} aria-label="Remove one glass">−</Button>
          </div>
        </MetricCard>
        <MetricCard
          icon={HeartPulse}
          label="Resting HR"
          value={restingHrToday ? restingHrToday.toString() : "—"}
          unit={restingHrToday ? "bpm" : ""}
          hint={
            restingHrToday
              ? hrStats.count > 1 ? `7-day avg ${Math.round(hrStats.avg)} bpm` : undefined
              : hrStats.count > 0 ? `Last logged ${Math.round(hrStats.last)} bpm` : "Not logged yet"
          }
          series={hrSeries}
          trend={hrStats.trend}
          trendGoodWhen="down"
        />
        <MetricCard
          icon={Flame}
          label="Calories"
          value={currentCalories ? currentCalories.toLocaleString() : "—"}
          unit={currentCalories ? `/ ${macros.calories.toLocaleString()}` : `target ${macros.calories.toLocaleString()}`}
          hint={`${macros.proteinG}P · ${macros.carbG}C · ${macros.fatG}F`}
          tone={currentCalories === 0 ? "default" : Math.abs(currentCalories - macros.calories) < 200 ? "good" : "warning"}
          series={calSeries}
          trend={calStats.trend}
        />
        <MetricCard
          icon={Scale}
          label="Weight"
          value={kgTo(currentWeight, units).toFixed(1)}
          unit={labels.weight}
          hint={weightFromSetup ? `From setup · BMI ${bmi.toFixed(1)}` : `BMI ${bmi.toFixed(1)} · ${cat.label}`}
          tone={cat.tone === "good" ? "good" : cat.tone === "warning" ? "warning" : "alert"}
          series={weightSeries}
          trend={weightStats.trend}
          trendGoodWhen={profile.goal === "lose" ? "down" : profile.goal === "gain" ? "up" : "down"}
        />
        <MetricCard
          icon={Dumbbell}
          label="Workout min"
          value={workoutMinToday ? Math.round(workoutMinToday).toString() : "—"}
          unit={workoutMinToday ? "today" : ""}
          hint={workoutStats.count > 1 ? `7-day total ${Math.round(workoutStats.avg * workoutStats.count)} min` : "Log a session"}
          tone={workoutMinToday ? "good" : "default"}
          series={workoutSeries}
          trend={workoutStats.trend}
          trendGoodWhen="up"
        />
      </div>

      {/* Remount on unit change so typed values aren't saved in the wrong units. */}
      <div id="log-today" className="scroll-mt-24">
        <LogToday key={units} />
      </div>

      <AiRecommendations />

      {/* Everything else is one tap away, so the page stays short on a phone. */}
      <SeeMore label="More for today" hint="Coach tips, personal plan, trends and alerts">
        <CoachBrief />
        <ProgressCompare />
        <PersonalAdvice compact />
        <InjuryPrevention />
        <MetricAlerts />
        <AlertHistory />
        <MetricStats />
        <Trends />
      </SeeMore>
    </div>
  );
};

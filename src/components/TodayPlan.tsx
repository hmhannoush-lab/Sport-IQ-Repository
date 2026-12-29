import { useStore, todayKey, type DailyMetrics } from "@/lib/store";
import { calcMacros, hydrationTargetMl, getSelectedSports } from "@/lib/health";
import { personalAdvice } from "@/lib/advice";
import { resolveTodaySignals } from "@/lib/todaySignals";
import { useUnits, displayWater } from "@/lib/units";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Check, ArrowRight } from "lucide-react";

type Target = { tab: string } | { scrollTo: string };

interface PlanStep {
  key: string;
  title: string;
  detail: string;
  done: boolean;
  action: string;
  target: Target;
}

const TRACKED_KEYS = [
  "sleepHours", "steps", "restingHr", "weightKg", "calories",
  "proteinG", "activeMinutes", "fatigueLevel", "soreness",
] as const;

const positive = (v: unknown) => typeof v === "number" && Number.isFinite(v) && v > 0;

/** Days since the goal started, counted from 1. Falls back to day 1. */
function planDay(startedAt: string | undefined, today: string) {
  if (!startedAt) return 1;
  const start = new Date(`${startedAt.slice(0, 10)}T00:00:00`).getTime();
  const now = new Date(`${today}T00:00:00`).getTime();
  const days = Math.floor((now - start) / 86_400_000);
  return Number.isFinite(days) && days >= 0 ? days + 1 : 1;
}

/** Tells the user, in order, what to do today. Each step reads the same data as the cards below. */
export const TodayPlan = () => {
  const { store } = useStore();
  const { units, labels } = useUnits();
  const profile = store.profile!;
  const day = todayKey();

  const signals = resolveTodaySignals(store, day);
  const advice = personalAdvice(profile, signals, store.workouts, store.metrics, store.sports);
  const macros = calcMacros(profile);
  const hydroTarget = hydrationTargetMl(profile);
  const todayMetrics: Partial<DailyMetrics> = store.metrics[day] ?? {};
  const primary = getSelectedSports(store.sports)[0];

  const loggedCount = TRACKED_KEYS.filter((k) => positive(todayMetrics[k])).length;
  const trainedToday = store.workouts.some((w) => w.date === day);
  const sessionsPerWeek = store.sports.find((s) => s.sportId === primary?.id)?.sessionsPerWeek;

  const firstTraining = advice.training[0];
  const trainingDetail = firstTraining
    ? `${firstTraining.duration} · ${firstTraining.steps[0] ?? firstTraining.why}`
    : primary
      ? `${sessionsPerWeek ? `${sessionsPerWeek} session${sessionsPerWeek === 1 ? "" : "s"} a week planned` : "Sessions planned for your week"}. Log today's check-in to adjust the intensity.`
      : "Add a sport or log a workout to get a session suggestion.";

  const steps: PlanStep[] = [
    {
      key: "log",
      title: "Log today's numbers",
      detail: loggedCount
        ? `${loggedCount} logged so far. Add anything else you have; blank boxes are skipped.`
        : "Start with sleep, steps and fatigue. Blank boxes are skipped.",
      done: loggedCount >= 3,
      action: "Open log",
      target: { scrollTo: "log-today" },
    },
    {
      key: "train",
      title: advice.level === "red"
        ? "Recover instead of hard training"
        : primary ? `Train: ${primary.name}` : "Train",
      detail: trainingDetail,
      done: trainedToday,
      action: "Plan workout",
      target: { tab: "workouts" },
    },
    {
      key: "fuel",
      title: "Fuel",
      detail: `Protein ${macros.proteinG} g · Carbs about ${macros.carbG} g · Water ${displayWater(hydroTarget, units)} ${labels.water}`,
      done: positive(todayMetrics.calories) || positive(todayMetrics.proteinG),
      action: "See meals",
      target: { tab: "diet" },
    },
    {
      key: "recover",
      title: "Recover",
      detail: advice.lifestyle[0] ?? "Aim for 7–9 hours of sleep tonight and wind down an hour before bed.",
      done: positive(todayMetrics.sleepHours),
      action: "Recovery",
      target: { tab: "fatigue" },
    },
  ];

  const doneCount = steps.filter((s) => s.done).length;
  const nextStep = steps.find((s) => !s.done);

  const go = (target: Target) => {
    if ("tab" in target) {
      window.dispatchEvent(new CustomEvent("sport-iq:goto-tab", { detail: { tab: target.tab } }));
    } else {
      document.getElementById(target.scrollTo)?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <Card className="p-5 sm:p-6 border-border/50 shadow-card rounded-3xl bg-card/90" aria-labelledby="today-plan-title">
      <div className="flex flex-wrap items-end justify-between gap-2 mb-1">
        <h3 id="today-plan-title" className="font-display text-xl">Your plan for today</h3>
        <p className="text-xs text-muted-foreground">Day {planDay(profile.goalStartedAt, day)} · {doneCount} of {steps.length} done</p>
      </div>
      <p className="text-sm text-muted-foreground mb-4">{advice.summary}</p>
      <Progress value={(doneCount / steps.length) * 100} className="h-1.5 mb-5" aria-label="Today's progress" />

      <ol className="space-y-3">
        {steps.map((step, i) => {
          const isNext = nextStep?.key === step.key;
          return (
            <li
              key={step.key}
              className={`flex items-start gap-3 rounded-2xl border p-3 sm:p-4 transition-zen ${
                isNext ? "border-primary/50 bg-primary-soft/30" : "border-border/50 bg-card/60"
              }`}
            >
              <span
                className={`mt-0.5 h-7 w-7 shrink-0 rounded-full flex items-center justify-center text-xs font-semibold ${
                  step.done ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                }`}
                aria-hidden
              >
                {step.done ? <Check className="h-4 w-4" /> : i + 1}
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground">
                  {step.title}
                  {isNext && <span className="ml-2 text-[10px] uppercase tracking-wider text-primary">Next</span>}
                  {step.done && <span className="ml-2 text-[10px] uppercase tracking-wider text-muted-foreground">Done</span>}
                </p>
                <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{step.detail}</p>
              </div>
              <Button
                size="sm"
                variant={isNext ? "default" : "outline"}
                className="rounded-full shrink-0 h-8 text-xs"
                onClick={() => go(step.target)}
              >
                {step.action}
                <ArrowRight className="ml-1 h-3 w-3" aria-hidden />
              </Button>
            </li>
          );
        })}
      </ol>
    </Card>
  );
};

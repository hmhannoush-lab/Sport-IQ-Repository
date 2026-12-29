import type { DailyMetrics, FatigueEntry } from "./store";
import { todayKey } from "./store";

/**
 * The one set of "how am I today" numbers every card reads from.
 *
 * Each value is null until the user actually logs it. Cards must show
 * "No data yet" for a null instead of falling back to a made-up default, so
 * the Today, Recovery and Coach cards can never disagree.
 */
export interface TodaySignals {
  fatigue: number | null; // 1–10, from the Log today form or the Recovery check-in
  soreness: number | null; // 1–10, from the Log today form
  soreZones: string[]; // from today's Recovery check-in
  injuries: string; // free-text, from today's Recovery check-in
  sleepQuality: number | null; // 1–5, from today's Recovery check-in
  sleepHours: number | null;
  restingHr: number | null;
  /** True when anything about today has been logged. */
  hasAnyData: boolean;
}

interface SignalSource {
  metrics: Record<string, DailyMetrics>;
  fatigue: FatigueEntry[];
}

const positive = (v: number | undefined | null): number | null =>
  typeof v === "number" && Number.isFinite(v) && v > 0 ? v : null;

export function resolveTodaySignals(store: SignalSource, day: string = todayKey()): TodaySignals {
  const m = store.metrics[day];
  // Only a check-in dated today counts. An old check-in must not drive today's advice.
  const checkIn = store.fatigue.find((f) => f.date === day);

  const fatigue = positive(m?.fatigueLevel) ?? positive(checkIn?.fatigueLevel);
  const soreness = positive(m?.soreness);
  const sleepHours = positive(m?.sleepHours);
  const restingHr = positive(m?.restingHr);
  const sleepQuality = positive(checkIn?.sleepQuality);
  const soreZones = checkIn?.soreness ?? [];
  const injuries = checkIn?.injuries ?? "";

  const hasAnyData =
    fatigue !== null || soreness !== null || sleepHours !== null || restingHr !== null ||
    sleepQuality !== null || soreZones.length > 0 || injuries.trim() !== "";

  return { fatigue, soreness, soreZones, injuries, sleepQuality, sleepHours, restingHr, hasAnyData };
}

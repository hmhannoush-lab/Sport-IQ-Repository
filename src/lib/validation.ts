/**
 * Sensible input limits for everything the user types. A value outside these
 * limits is rejected with a short message instead of being saved and shown as
 * fact on the dashboard.
 *
 * Blank boxes are never validated: they mean "not logged today".
 */

export interface Limit {
  min: number;
  max: number;
  /** Whole numbers only (e.g. a 1–10 rating). */
  integer?: boolean;
  /** Shown in the message, e.g. "bpm". */
  unit?: string;
}

export const METRIC_LIMITS: Record<string, Limit & { label: string }> = {
  sleepHours: { label: "Sleep", min: 0, max: 16, unit: "h" },
  steps: { label: "Steps", min: 0, max: 100000, integer: true },
  activeMinutes: { label: "Active minutes", min: 0, max: 1440, integer: true, unit: "min" },
  restingHr: { label: "Resting heart rate", min: 30, max: 120, integer: true, unit: "bpm" },
  weightKg: { label: "Weight", min: 30, max: 250, unit: "kg" },
  calories: { label: "Calories", min: 0, max: 10000, integer: true, unit: "kcal" },
  proteinG: { label: "Protein", min: 0, max: 500, unit: "g" },
  fatigueLevel: { label: "Fatigue", min: 1, max: 10, integer: true },
  soreness: { label: "Soreness", min: 1, max: 10, integer: true },
  waterMl: { label: "Water", min: 0, max: 10000, integer: true, unit: "ml" },
};

/** Logging a workout session and its sets. Weight is in kg. */
export const WORKOUT_LIMITS = {
  durationMin: { label: "Duration", min: 1, max: 1440, integer: true, unit: "min" } as Limit & { label: string },
  reps: { label: "Reps", min: 1, max: 1000, integer: true } as Limit & { label: string },
  setWeightKg: { label: "Weight", min: 0, max: 500, unit: "kg" } as Limit & { label: string },
  /** Most sets one session can hold. */
  maxSets: 100,
};

/** Personal-record results, by unit (stored units: kg and km). */
export const RECORD_LIMITS: Record<"kg" | "reps" | "km" | "min" | "s", Limit & { label: string }> = {
  kg: { label: "Weight", min: 0.5, max: 500, unit: "kg" },
  reps: { label: "Reps", min: 1, max: 10000, integer: true },
  km: { label: "Distance", min: 0.01, max: 1000, unit: "km" },
  min: { label: "Time", min: 0.1, max: 1440, unit: "min" },
  s: { label: "Time", min: 0.1, max: 86400, unit: "s" },
};

/** Goal settings from onboarding. */
export const GOAL_LIMITS = {
  timeframeWeeks: { label: "Timeframe", min: 1, max: 104, integer: true, unit: "weeks" } as Limit & { label: string },
  dailyWaterMl: { label: "Daily water", min: 0, max: 6000, unit: "ml" } as Limit & { label: string },
};

const trim = (n: number) => String(Math.round(n * 100) / 100);

/**
 * Like checkLimit, but for a value stored in one unit (kg, km, ml) and typed in another
 * (lb, mi, fl oz). `toShown` converts a stored value to the user's unit, so the
 * message names the limits the user can actually type.
 */
export function checkLimitShown(
  stored: number,
  limit: Limit & { label: string },
  toShown: (v: number) => number,
  shownUnit: string,
): string | null {
  const msg = checkLimit(stored, limit);
  if (!msg || !Number.isFinite(stored) || (limit.integer && !Number.isInteger(stored))) return msg;
  return `${limit.label} must be between ${trim(toShown(limit.min))} and ${trim(toShown(limit.max))} ${shownUnit}.`;
}

/** Parses a typed number. Blank or non-numeric text gives NaN (never a silent 0 or a truncated value). */
export const parseNumber = (raw: string): number => (raw.trim() === "" ? NaN : Number(raw.trim()));

/** A logged activity date must be a real date, not in the future, and not before 1950. */
export function checkPastDate(date: string, today: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(new Date(`${date}T00:00:00`).getTime())) return "Pick a valid date.";
  if (date > today) return "The date can't be in the future.";
  if (date < "1950-01-01") return "The date must be after 1950.";
  return null;
}

export const PROFILE_LIMITS = {
  age: { label: "Age", min: 10, max: 100, integer: true, unit: "years" } as Limit & { label: string },
  heightCm: { label: "Height", min: 100, max: 230, unit: "cm" } as Limit & { label: string },
  weightKg: { label: "Weight", min: 30, max: 250, unit: "kg" } as Limit & { label: string },
  restingHr: { label: "Resting heart rate", min: 30, max: 120, integer: true, unit: "bpm" } as Limit & { label: string },
  sessionsPerWeek: { label: "Sessions per week", min: 0, max: 14, integer: true } as Limit & { label: string },
};

/** Returns a message if `value` is outside `limit`, otherwise null. */
export function checkLimit(value: number, limit: Limit & { label: string }): string | null {
  if (!Number.isFinite(value)) return `${limit.label} must be a number.`;
  const unit = limit.unit ? ` ${limit.unit}` : "";
  if (limit.integer && !Number.isInteger(value)) {
    return `${limit.label} must be a whole number.`;
  }
  if (value < limit.min || value > limit.max) {
    return `${limit.label} must be between ${limit.min} and ${limit.max}${unit}.`;
  }
  return null;
}

/**
 * Checks a daily-log value. `value` is in the unit the field is stored in
 * (kg for weight). Returns the message to show, or null when it's fine.
 */
export function checkMetric(key: string, value: number): string | null {
  const limit = METRIC_LIMITS[key];
  return limit ? checkLimit(value, limit) : null;
}

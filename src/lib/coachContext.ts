import { allergenLabels } from "@/lib/allergies";
import { useStore } from "@/lib/store";
import { SPORTS } from "@/lib/sports";
import { formatSets } from "@/lib/workoutSets";
import { formatHeight, formatWeight, unitLabels } from "@/lib/units";
import { tournamentContext } from "@/lib/tournament";
import { coachToneInstruction } from "@/lib/motivation";
import { isUnderage } from "@/lib/ageSafety";

import { streamCoachReply, DEFAULT_COACH_MODEL, type CoachMessage } from "@/lib/ai";

export type { CoachMessage };

/** Builds the user context the AI coach receives with every request. Shared by the coach and daily recommendations. */
export function buildContext(store: ReturnType<typeof useStore>["store"]) {
  const p = store.profile;
  if (!p) return "";
  const latestFatigue = store.fatigue[0];
  const sportLines = store.sports.map((sp) => {
    const info = SPORTS.find((s) => s.id === sp.sportId);
    return `- ${info?.name ?? sp.sportId} (${sp.level}, ${sp.sessionsPerWeek}x/wk)${sp.notes ? ` — ${sp.notes}` : ""}`;
  });
  const units = store.preferences?.units ?? "metric";
  const recentWorkouts = store.workouts.slice(0, 5).map(
    (w) => `- ${w.date}: ${w.type} ${w.durationMin}min @ ${w.intensity}${w.sets?.length ? ` — ${formatSets(w.sets, units)}` : ""}`,
  );
  const allergyList = [
    ...allergenLabels(store.healthBaseline?.allergies ?? []),
    ...(store.healthBaseline?.allergyNotes?.trim() ? [store.healthBaseline.allergyNotes.trim()] : []),
  ];
  return [
    `Name: ${p.name}, ${p.age}y ${p.sex}, ${formatHeight(p.heightCm, units)}/${formatWeight(p.weightKg, units)}`,
    `Preferred units: ${units} (${Object.values(unitLabels(units)).join(", ")}) — use these in every answer.`,
    coachToneInstruction(store.preferences?.motivationStyle),
    `Lifestyle: ${p.lifestyle}, Diet: ${p.diet}, Goal: ${p.goal}`,
    isUnderage(p.age)
      ? "MINOR USER (under 18): never suggest or discuss alcohol, drugs, nicotine, vaping, energy drinks or pre-workout products. If asked, decline politely and suggest talking to a parent, guardian or doctor."
      : "",
    allergyList.length
      ? `ALLERGIES / INTOLERANCES (never suggest these foods): ${allergyList.join(", ")}`
      : "Allergies: none reported",
    sportLines.length ? `Sports:\n${sportLines.join("\n")}` : "Sports: none logged",
    tournamentContext(store.tournament),
    latestFatigue
      ? `Latest recovery: fatigue ${latestFatigue.fatigueLevel}/10, sleep ${latestFatigue.sleepQuality}/5, sore: ${latestFatigue.soreness.join(", ") || "none"}${latestFatigue.injuries ? `, injuries: ${latestFatigue.injuries}` : ""}`
      : "No recovery check-in yet",
    recentWorkouts.length ? `Recent workouts:\n${recentWorkouts.join("\n")}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

/** Sends messages to the coach (Firebase AI Logic) and returns the complete reply (no streaming UI). */
export function requestCoachText(messages: CoachMessage[], context: string, model = DEFAULT_COACH_MODEL): Promise<string> {
  return streamCoachReply(messages, context, model);
}

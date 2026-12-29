import { todayKey, useStore } from "@/lib/store";

type Store = ReturnType<typeof useStore>["store"];
import { NUTRITION_SOURCES, TRAINING_SOURCES } from "@/lib/evidence";

/**
 * Built-in guidance used when the AI coach can't be reached (no internet,
 * service down, or not configured). It is rule-based, not AI: it answers from
 * the user's saved profile and numbers, and cites only the trusted sources
 * already listed in evidence.ts.
 */

const RED_FLAG = /chest pain|faint|pass(ed)? out|short(ness)? of breath|numb|tingl|can'?t (bear|put) weight|severe pain|swelling|blood/i;
const INJURY = /knee|ankle|hamstring|shoulder|back|hip|pain|ache|sprain|injur|strain|sore/i;
const NUTRITION = /eat|food|meal|macro|protein|diet|calori|carb|fat|hungry|fuel|nutrition/i;
const TAPER = /taper|tournament|competition|race|match|event|game|meet/i;
const RECOVERY = /sleep|tired|fatigue|recover|rest|exhaust/i;
const TRAINING = /train|workout|session|exercise|plan|lift|run|gym/i;

const SOURCES = [
  NUTRITION_SOURCES.acsmNutrition,
  NUTRITION_SOURCES.issnProtein,
  NUTRITION_SOURCES.whoHealthyDiet,
  TRAINING_SOURCES[0],
  TRAINING_SOURCES[2],
  TRAINING_SOURCES[3],
];

function todaySummary(store: Store): string[] {
  const m = store.metrics[todayKey()];
  const f = store.fatigue[0];
  const lines: string[] = [];
  if (m?.sleepHours) lines.push(`Sleep logged today: ${m.sleepHours} h`);
  if (m?.fatigueLevel) lines.push(`Fatigue logged today: ${m.fatigueLevel}/10`);
  if (m?.soreness) lines.push(`Soreness logged today: ${m.soreness}/10`);
  if (m?.steps) lines.push(`Steps today: ${m.steps}`);
  if (!lines.length && f) lines.push(`Latest check-in: fatigue ${f.fatigueLevel}/10, sleep quality ${f.sleepQuality}/5`);
  return lines;
}

function proteinRange(store: Store): string {
  const kg = store.profile?.weightKg;
  if (!kg) return "1.6–2.0 g per kg of body weight per day (add your weight in your profile for a number)";
  return `${Math.round(kg * 1.6)}–${Math.round(kg * 2.0)} g per day (1.6–2.0 g/kg at ${kg} kg)`;
}

/** Returns a complete, offline answer for the user's message. */
export function offlineCoachReply(message: string, store: Store): string {
  const text = message.trim();
  const parts: string[] = [];
  parts.push("*Offline guidance: the AI coach can't be reached right now, so this answer comes from built-in guidance based on your saved data.*");

  if (RED_FLAG.test(text)) {
    parts.push(
      "## Please get medical care\nWhat you describe can be a warning sign. Stop training and contact a doctor or emergency services now if you have chest pain, fainting, breathlessness, numbness or tingling, or an injury you can't weight-bear on or that is badly swollen.",
    );
  }

  const today = todaySummary(store);
  if (today.length) parts.push(`## Your numbers today\n${today.map((l) => `- ${l}`).join("\n")}`);

  if (INJURY.test(text) && !RED_FLAG.test(text)) {
    parts.push(
      "## Pain or injury\n- Reduce the load that causes pain; keep pain at or below 3/10 during activity and avoid sharp pain.\n- Keep moving with pain-free range and low-load work rather than full rest.\n- If pain lasts more than 1–2 weeks, gets worse, or stops you moving normally, see a physiotherapist or doctor.",
    );
  }

  if (TAPER.test(text)) {
    parts.push(
      "## Competition taper\n- 4–10 days out: cut training volume by 40–60% and keep intensity.\n- Last hard session about 5 days before the event.\n- 1–3 days out: freshen up, carbohydrate-load (6–10 g/kg/day) and cut fibre and fat the day before.\n- Never test new food, kit or drills close to the event.",
    );
  }

  if (NUTRITION.test(text)) {
    parts.push(
      `## Fuel and protein\n- Protein: ${proteinRange(store)}, spread across 3–5 meals.\n- Eat carbohydrate around sessions, and a balanced plate of vegetables, fruit, whole grains and lean protein.\n- Keep to the foods and allergies in your profile.`,
    );
  }

  if (RECOVERY.test(text)) {
    parts.push(
      "## Recovery\n- Aim for 7–9 hours of sleep; it is the biggest lever for recovery.\n- Use easy movement (walking, light cycling) on tired days rather than hard sessions.\n- If fatigue stays high for several days, reduce training volume.",
    );
  }

  if (TRAINING.test(text) || parts.length === 1 || (!RED_FLAG.test(text) && !INJURY.test(text) && !NUTRITION.test(text) && !TAPER.test(text) && !RECOVERY.test(text))) {
    const fatigue = store.metrics[todayKey()]?.fatigueLevel ?? store.fatigue[0]?.fatigueLevel;
    const plan =
      fatigue !== undefined && fatigue >= 7
        ? "Your fatigue is high, so choose an easy session: 30–40 min at a conversational pace, or mobility work."
        : "Do a moderate session: about 30–45 min of your main sport plus a 10-minute warm-up and cool-down, with strength work 2 days a week.";
    parts.push(`## Training\n- ${plan}\n- Build weekly load by no more than about 10% at a time.`);
  }

  parts.push(
    `## Sources\n${SOURCES.map((s) => `- ${s.citation}`).join("\n")}\n\nThis offline guidance is general wellness information, not a medical diagnosis. Reconnect to get personalised AI coaching.`,
  );

  return parts.join("\n\n");
}

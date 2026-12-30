import { getAI, getGenerativeModel, GoogleAIBackend, type AI, type Content } from "firebase/ai";
import { app, isFirebaseConfigured } from "@/lib/firebase";

/**
 * AI coach and translation through Firebase AI Logic (Gemini Developer API).
 * The app calls Gemini through the user's Firebase project, so no separate
 * server or secret AI key is needed. Enable it once in the Firebase console:
 * AI Services > AI Logic > Get started > Gemini Developer API.
 */

/** Default coach model: stable, and needs no billing on the Gemini Developer API. */
export const DEFAULT_COACH_MODEL = "gemini-4-hydrogen";
/** Small, fast model for UI translation. */
const TRANSLATE_MODEL = "gemini-3.5-flash-lite";

let aiInstance: AI | null = null;

/** Returns the Firebase AI service, or null when Firebase isn't configured in this build. */
function getAiService(): AI | null {
  if (!isFirebaseConfigured() || !app) return null;
  if (!aiInstance) aiInstance = getAI(app, { backend: new GoogleAIBackend() });
  return aiInstance;
}

export const isAiConfigured = () => getAiService() !== null;

export type CoachMessage = { role: "user" | "assistant"; content: string };

export function coachSystemPrompt(context: string): string {
  return `You are Sport IQ, a warm, evidence-based AI health coach inside the user's wellness app. You give concise, actionable guidance covering training, nutrition, recovery, and injury management. Always tailor answers to the user's profile/sport/recovery state shown below. Use markdown (short headings, bullet lists). Keep replies focused — no walls of text. If the user reports red-flag symptoms (chest pain, severe injury, neuro symptoms), advise seeking medical care.

INCLUSION (mandatory): Never produce racist, sexist, or otherwise prejudiced content: no stereotypes or demeaning remarks about race, ethnicity, nationality, religion, gender, sexual orientation, disability, age, or body type. Treat every user equally and tailor advice to their own data, not to assumptions about their group. If a user asks for prejudiced content, decline briefly and offer help with the underlying training or health goal.

AGE SAFETY (mandatory): If the user context says the user is under 18 (or "MINOR USER"), never suggest, recommend or discuss alcohol, drugs, cannabis, nicotine, vaping, energy drinks, pre-workout or other stimulant products, even if asked. Decline politely and suggest talking to a parent, guardian or doctor. Plain caffeine from food and general sleep advice remain fine.

EVIDENCE SOURCING (important):
- Ground claims in peer-reviewed research and official guidance from bodies relevant to the subject: nutrition questions → AJCN, JISSN, Nutrients, WHO, Dietary Guidelines for Americans, ACSM/AND/DC joint position stands; training & injury questions → British Journal of Sports Medicine, Sports Medicine, MSSE, JSCR, ACSM/NSCA position stands; general health → Lancet, BMJ, NEJM, Nature Medicine, WHO.
- Never cite blogs, influencers, supplement brands, forums or news articles as evidence.
- Prefer systematic reviews, meta-analyses, and consensus statements over single studies. Prefer sources from the last ~10 years unless a landmark older study applies.
- Every answer that makes a nutrition, training or recovery claim must end with a short "Sources" list of 1–3 real references in the form "Author et al., Year — Journal/Body". Do NOT fabricate DOIs, page numbers, links or exact quotes; if you are not confident a reference is real, cite the issuing body's guideline instead (e.g. "WHO, 2020 — Physical activity guidelines").
- If the evidence is weak, mixed, or absent, say so plainly rather than overstating certainty.
- Never give a medical diagnosis; recommend a qualified professional for anything beyond general wellness guidance.

COMPETITION / TOURNAMENT COACHING:
- If the user context includes an UPCOMING COMPETITION, anchor every training, nutrition and recovery answer to the days remaining and the stated phase.
- Rough periodisation: >28 days = build capacity; 11-28 days = sport-specific quality, taper strength volume; 4-10 days = taper (cut volume 40-60%, keep intensity, last hard session ~5 days out); 1-3 days = freshen up, carb load 6-10 g/kg/day, cut fibre and fat the day before; event day = familiar carb-rich meal 3-4 h prior, top-up 60 min out, nothing new; after the event = 48-72 h easy movement, protein 1.6-2.0 g/kg, sleep 8-9 h.
- Also cover practicals when relevant: travel and time-zone sleep, between-round refuelling, warm-up structure, heat and hydration, competition nerves, and never testing new food, kit or drills close to the event.
- If the user mentions a competition that is not in their context, ask for the date (or tell them to add it in the Coach tab) before giving a timeline-specific plan.

USER CONTEXT:
${context || "No context yet."}`;
}

/**
 * Sends the conversation to the coach and streams the reply.
 * onText receives the full reply so far after each chunk. Resolves with the complete reply.
 * Throws Error("not-configured") when Firebase isn't set up in this build.
 */
export async function streamCoachReply(
  messages: CoachMessage[],
  context: string,
  model: string = DEFAULT_COACH_MODEL,
  onText?: (soFar: string) => void,
): Promise<string> {
  const ai = getAiService();
  if (!ai) throw new Error("not-configured");
  const turns = messages.filter((m) => m.content.trim());
  const last = turns[turns.length - 1];
  if (!last || last.role !== "user") throw new Error("no-user-message");

  // Gemini expects the history to start with a user turn and alternate roles.
  const history: Content[] = [];
  for (const m of turns.slice(0, -1)) {
    const role = m.role === "assistant" ? "model" : "user";
    if (history.length === 0 && role !== "user") continue;
    const prev = history[history.length - 1];
    if (prev && prev.role === role) {
      prev.parts.push({ type: "text", text: m.content });
    } else {
      history.push({ role, parts: [{ type: "text", text: m.content }] });
    }
  }
  // The new message is sent separately, so the history must not end on a user turn.
  let message = last.content;
  if (history.length && history[history.length - 1].role === "user") {
    const earlier = history.pop()!;
    message = [...earlier.parts.map((p) => ("text" in p ? p.text : "")), last.content].filter(Boolean).join("\n\n");
  }

  // The free Gemini tier is sometimes overloaded (HTTP 429) or slow to start. Try the chosen
  // model first, then the backups, moving on when one fails or stays silent too long.
  const models = [model, ...COACH_BACKUP_MODELS.filter((m) => m !== model)];
  let lastError: unknown = null;
  for (const m of models) {
    try {
      return await streamFromModel(ai, m, coachSystemPrompt(context), history, message, onText);
    } catch (e) {
      if (e instanceof PartialReplyError) return e.partial; // keep what the user already saw
      lastError = e;
    }
  }
  throw lastError instanceof Error ? lastError : new Error("ai-unavailable");
}

/** Models tried, in order, when the chosen one is unavailable. */
// gemini-3.5-flash-lite is left out: its streamed replies failed to parse in testing (Dec 2026).
const COACH_BACKUP_MODELS = ["gemini-3.8-flash", "gemini-3.5-flash", DEFAULT_COACH_MODEL];
/** How long to wait for the first words before trying the next model. */
const FIRST_CHUNK_TIMEOUT_MS = 25_000;
/** Longest a whole reply may take. */
const TOTAL_TIMEOUT_MS = 120_000;

/** Thrown when a reply breaks after some text was shown; carries that text with a note. */
class PartialReplyError extends Error {
  constructor(public partial: string) {
    super("partial-reply");
  }
}

async function streamFromModel(
  ai: AI,
  model: string,
  systemInstruction: string,
  history: Content[],
  message: string,
  onText?: (soFar: string) => void,
): Promise<string> {
  const controller = new AbortController();
  let firstTimer: ReturnType<typeof setTimeout> | undefined = setTimeout(() => controller.abort(), FIRST_CHUNK_TIMEOUT_MS);
  const totalTimer = setTimeout(() => controller.abort(), TOTAL_TIMEOUT_MS);
  let acc = "";
  try {
    const gm = getGenerativeModel(ai, { model, systemInstruction });
    const chat = gm.startChat({ history });
    const result = await chat.sendMessageStream(message, { signal: controller.signal });
    for await (const chunk of result.stream) {
      let piece = "";
      try {
        piece = chunk.text();
      } catch {
        /* a chunk with no text (e.g. safety metadata) */
      }
      if (piece) {
        if (firstTimer) {
          clearTimeout(firstTimer);
          firstTimer = undefined;
        }
        acc += piece;
        onText?.(acc);
      }
    }
    if (!acc.trim()) throw new Error("empty-reply");
    return acc;
  } catch (e) {
    if (acc.trim().length > 80) {
      const partial = `${acc}\n\n_The AI reply was cut off before it finished. Ask again for the rest._`;
      onText?.(partial);
      throw new PartialReplyError(partial);
    }
    throw e;
  } finally {
    if (firstTimer) clearTimeout(firstTimer);
    clearTimeout(totalTimer);
  }
}

const LANG_NAMES: Record<string, string> = {
  en: "English", es: "Spanish", fr: "French", de: "German",
  it: "Italian", pt: "Portuguese", nl: "Dutch", sv: "Swedish",
  ja: "Japanese", zh: "Simplified Chinese", ko: "Korean", ar: "Arabic",
};

/**
 * Translates UI strings from English. Returns one string per input, in order;
 * any string the model doesn't return comes back unchanged.
 */
export async function translateTexts(texts: string[], target: string): Promise<string[]> {
  if (texts.length === 0) return [];
  const ai = getAiService();
  if (!ai) throw new Error("not-configured");
  const langName = LANG_NAMES[target] ?? target;
  const gm = getGenerativeModel(ai, {
    model: TRANSLATE_MODEL,
    systemInstruction: `You are a professional UI translator for a wellness/sports app. Translate each string from English to ${langName}. Preserve placeholders like {name}, numbers, units (kg, km, kcal, bpm), emoji, and casing style. Keep translations concise — UI strings, not prose. Return ONLY a JSON array of strings in the same order, no commentary.`,
    generationConfig: { responseMimeType: "application/json" },
  });
  const result = await gm.generateContent(JSON.stringify(texts));
  const content = result.response.text() || "[]";

  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    const m = content.match(/\[[\s\S]*\]/);
    parsed = m ? JSON.parse(m[0]) : [];
  }
  let translations: string[] = [];
  if (Array.isArray(parsed)) {
    translations = parsed.map(String);
  } else if (parsed && typeof parsed === "object") {
    const obj = parsed as Record<string, unknown>;
    const arr = obj.translations ?? obj.result ?? obj.items ?? Object.values(obj)[0];
    if (Array.isArray(arr)) translations = arr.map(String);
  }
  return texts.map((t, i) => translations[i] ?? t);
}

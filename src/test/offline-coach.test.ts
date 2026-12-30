import { describe, expect, it } from "vitest";
import { matchOfflineTopics, offlineCoachReply } from "@/lib/offlineCoach";

const store = {
  profile: { name: "T", age: 27, sex: "female", heightCm: 170, weightKg: 68, lifestyle: "active", diet: "omnivore", goal: "performance" },
  metrics: {},
  fatigue: [],
  workouts: [],
  sports: [],
  healthBaseline: null,
  preferences: { units: "metric" },
  tournament: null,
} as unknown as Parameters<typeof offlineCoachReply>[1];

const minorStore = { ...store, profile: { ...(store.profile as object), age: 15 } } as typeof store;

describe("built-in coach topic matching", () => {
  it.each([
    ["Is mold in my room bad for my training?", "mold"],
    ["what about mol in the house", "mold"],
    ["What should I eat to hit my macros?", "macros"],
    ["My right knee aches when squatting — what now?", "knee"],
    ["How should I taper for my next tournament?", "competition"],
    ["I can't sleep before games", "sleep"],
    ["I rolled my ankle yesterday", "acute-injury"],
    ["how do I breathe properly while lifting", "breathing"],
    ["is creatine safe", "supplements"],
    ["I hit my head in the match and feel dizzy", "concussion"],
  ])("%s → %s", (q, id) => {
    expect(matchOfflineTopics(q)).toContain(id);
  });

  it("leads with the problem, not general training, for a pain question", () => {
    expect(matchOfflineTopics("My right knee aches when squatting, what should I do?")).toEqual(["knee"]);
    expect(matchOfflineTopics("my lower back hurts after deadlifts")[0]).toBe("back");
  });

  it("matches nothing for an unrelated question instead of guessing", () => {
    expect(matchOfflineTopics("what is the capital of France")).toEqual([]);
    const reply = offlineCoachReply("what is the capital of France", store);
    expect(reply).toMatch(/don't have built-in guidance/);
    expect(reply).not.toMatch(/## Training/);
  });
});

describe("built-in coach replies", () => {
  it("answers mold questions about mold, with sources", () => {
    const reply = offlineCoachReply("is mold dangerous?", store);
    expect(reply).toMatch(/Mold, damp and your health/);
    expect(reply).toMatch(/WHO guidelines for indoor air quality/);
    expect(reply).not.toMatch(/Fuel and protein/);
  });

  it("personalises macros from the profile", () => {
    const reply = offlineCoachReply("What should I eat to hit my macros?", store);
    expect(reply).toMatch(/Your current targets: about \*\*\d+ kcal\*\*/);
    expect(reply).toMatch(/Sources/);
  });

  it("doesn't blame the internet when the user is online", () => {
    expect(offlineCoachReply("protein?", store, "unavailable")).not.toMatch(/offline/i);
    expect(offlineCoachReply("protein?", store, "offline")).toMatch(/You're offline/);
  });

  it("never recommends caffeine or creatine to minors", () => {
    const caffeine = offlineCoachReply("should I take caffeine before training", minorStore);
    expect(caffeine).toMatch(/under 18/);
    expect(caffeine).not.toMatch(/3–6 mg per kg/);
    const creatine = offlineCoachReply("is creatine good", minorStore);
    expect(creatine).not.toMatch(/3–5 g per day/);
  });

  it("puts red flags and crisis help first", () => {
    expect(offlineCoachReply("chest pain when running", store).startsWith("## Please get medical help first")).toBe(true);
    expect(offlineCoachReply("I want to hurt myself", store)).toMatch(/988/);
  });
});

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { saveUserDataToFirebase } from "./firebaseService";

export type Lifestyle = "sedentary" | "light" | "moderate" | "active" | "athlete";
export type Diet = "omnivore" | "vegetarian" | "vegan" | "pescatarian";
export type Goal = "lose" | "maintain" | "gain" | "performance";
export type Sex = "male" | "female";

// User Authentication
export interface UserAuth {
  /** Firebase Auth user id. Set when the account is linked, and used for the cloud copy. */
  uid?: string;
  username: string;
  email: string;
  createdAt: string;
  lastLogin?: string;
}

export interface Profile {
  name: string;
  age: number;
  sex: Sex;
  heightCm: number;
  weightKg: number;
  lifestyle: Lifestyle;
  diet: Diet;
  goal: Goal;
  /** Optional secondary goal, layered on top of the primary one. */
  secondaryGoal?: Goal;
  // Avatar emoji chosen during onboarding (e.g. "🌿")
  avatar?: string;
  // Optional profile picture as a data URL (stored locally)
  avatarImage?: string;
  // Personal goal details — used by ProgressCompare to gauge how close the user is
  targetWeightKg?: number;
  goalDetail?: string;
  goalTimeframeWeeks?: number;
  // Snapshot of starting weight at onboarding, so progress is measured from a fixed baseline
  startWeightKg?: number;
  goalStartedAt?: string; // ISO date
  /** ISO timestamp when the user accepted the medical disclaimer at sign-up. */
  medicalDisclaimerAcceptedAt?: string;
}

export interface DailyMetrics {
  date: string; // YYYY-MM-DD
  waterMl: number;
  sleepHours: number;
  steps: number;
  restingHr: number;
  mood: number; // 1-5
  // Extended tracking
  weightKg?: number;
  activeMinutes?: number;
  calories?: number;
  proteinG?: number;
  carbG?: number;
  fatG?: number;
  fatigueLevel?: number; // 1-10
  soreness?: number; // 1-10
}

export interface Workout {
  id: string;
  date: string;
  type: string;
  durationMin: number;
  intensity: "low" | "medium" | "high";
  notes?: string;
  /** Strength sets logged during the session, in the order performed. */
  sets?: WorkoutSet[];
}

export interface WorkoutSet {
  exercise: string;
  reps: number;
  /** Load in kg; omitted for bodyweight sets. */
  weightKg?: number;
}

/** A saved session the user can re-log in one tap. */
export interface WorkoutTemplate {
  id: string;
  name: string;
  type: string;
  durationMin: number;
  intensity: Workout["intensity"];
  sets?: WorkoutSet[];
}

export interface FatigueEntry {
  id: string;
  date: string;
  fatigueLevel: number; // 1-10
  soreness: string[];
  injuries: string;
  sleepQuality: number; // 1-5
}

export interface SportPractice {
  sportId: string;
  level: "beginner" | "intermediate" | "advanced" | "competitive";
  sessionsPerWeek: number;
  notes?: string;
  /** Display name for custom (user-added) sports that aren't in the built-in list. */
  customName?: string;
}

export interface HealthBaseline {
  avgSleepHours: number;
  restingHr: number;
  injuries: string;
  fatigueLevel: number; // 1-10
  stressLevel: number; // 1-10
  dailyWaterMl: number;
  currentPain: string;
  moldExposure: "none" | "suspected" | "confirmed";
  medicalConditions: string;
  /** Food allergies / intolerances selected at onboarding (allergen ids, see lib/allergies). */
  allergies?: string[];
  /** Free-text extra allergies or intolerances. */
  allergyNotes?: string;
}


export interface Preferences {
  units: "metric" | "imperial";
  reminderTime: string; // HH:MM
  motivationStyle: "gentle" | "balanced" | "intense";
  notifications: boolean;
}

export type FriendRelationship =
  | "training-partner"
  | "coach"
  | "family"
  | "friend"
  | "rival";

export interface Friend {
  id: string;
  addedAt: number;
  relationship?: FriendRelationship;
  // Stored snapshot — kept minimal, decoded from a share code
  snapshot: import("./shareCode").FriendSnapshot;
}

export interface Tournament {
  name: string;
  /** ISO date YYYY-MM-DD of the event. */
  date: string;
  /** Optional sport this event belongs to. */
  sport?: string;
}

export type RecordUnit = "kg" | "reps" | "km" | "min" | "s";

export interface PersonalRecord {
  id: string;
  exercise: string;
  value: number;
  unit: RecordUnit;
  /** ISO date YYYY-MM-DD. */
  date: string;
}

/** Time-based records improve when the number goes down. */
export const lowerIsBetter = (unit: RecordUnit) => unit === "min" || unit === "s";

// ===== NEW FEATURES DATA MODELS =====

// Feature #1: AI-Powered Genetic Coaching
export interface GeneticProfile {
  actn3Genotype?: "CC" | "CT" | "TT"; // Power vs Endurance
  vo2maxPotential?: "low" | "medium" | "high" | "elite";
  injuryPredisposition?: Record<string, number>; // injury type -> risk %
  muscleCompositionTendency?: "fast-twitch" | "balanced" | "slow-twitch";
  metabolicType?: "fast" | "balanced" | "slow";
  caffeineSensitivity?: "low" | "medium" | "high";
  geneticReport?: string; // URL or text summary
}

// Feature #16: Sport-Specific Skill Progression Tracker
export interface Skill {
  id: string;
  sportId: string;
  name: string; // e.g., "3-Point Shooting %", "Pass Accuracy %"
  category: string; // e.g., "Accuracy", "Speed", "Strength"
  entries: SkillEntry[];
}

export interface SkillEntry {
  date: string; // YYYY-MM-DD
  value: number; // percentage or numeric value
  notes?: string;
}

// Feature #10: Medication & Supplement Tracking
export interface Supplement {
  id: string;
  name: string;
  dosage: string; // e.g., "500mg"
  frequency: string; // e.g., "once daily", "twice daily"
  timingNote?: string; // e.g., "take with food"
  startDate?: string; // ISO date
  endDate?: string; // ISO date
  purpose?: string; // e.g., "Recovery", "Energy", "Strength"
  interactionRisks?: string[];
}

export interface Medication {
  id: string;
  name: string;
  dosage: string;
  frequency: string;
  startDate?: string;
  endDate?: string;
  warnings?: string[];
}

export interface SupplementInteraction {
  id1: string;
  id2: string;
  riskLevel: "low" | "medium" | "high" | "critical";
  description: string;
  mitigation?: string;
}

// Feature #7: Mental Performance & Cognitive Load Tracking
export interface CognitiveLoadEntry {
  date: string;
  cognitiveLoad: number; // 1-10
  stressLevel: number; // 1-10
  focusQuality?: number; // 1-10
  decisionMakingNotes?: string;
  workloadType?: "competition" | "training" | "recovery" | "mixed";
}

// Feature #8: Sleep Quality & Dream Analysis
export interface SleepEntry {
  date: string;
  duration: number; // hours
  quality: number; // 1-10
  remPercent?: number; // 0-100
  deepSleepPercent?: number; // 0-100
  lightSleepPercent?: number; // 0-100
  awakenings?: number;
  dreamQuality?: number; // 1-10
  dreamNotes?: string;
  timeToSleep?: number; // minutes
  bedTime?: string; // HH:MM
}

// Feature #18: Weather-Optimized Performance
export interface WeatherData {
  date: string;
  temperature: number; // celsius
  humidity: number; // 0-100
  windSpeed: number; // km/h
  conditions: string; // "sunny", "rainy", "cloudy", etc.
  uvIndex?: number;
  pressure?: number;
  workoutPerformance?: number; // 1-10 self-rating
}

// Feature #6: Video Form Analysis
export interface VideoAnalysis {
  id: string;
  date: string;
  exercise: string;
  videoUrl?: string; // local or cloud
  fileSize?: number;
  poseEstimationData?: PoseFrame[];
  formScore?: number; // 1-100
  issues?: FormIssue[];
  aiCoachingFeedback?: string;
}

export interface PoseFrame {
  timestamp: number; // ms
  keypoints: { [key: string]: { x: number; y: number; confidence: number } };
}

export interface FormIssue {
  frame: number;
  bodyPart: string;
  issue: string; // e.g., "Knee valgus", "Excessive forward lean"
  severity: "low" | "medium" | "high";
  cue: string; // coaching cue to fix
}

// Feature #13: Competitor Analysis & Scouting
export interface CompetitorProfile {
  id: string;
  name: string;
  sport: string;
  skill?: Record<string, number>; // skill name -> value
  statsSnapshot?: Record<string, number>;
  matchHistory?: CompetitorMatch[];
  notes?: string;
}

export interface CompetitorMatch {
  date: string;
  opponent: string;
  result: "win" | "loss" | "draw";
  yourStats?: Record<string, number>;
  opponentStats?: Record<string, number>;
  notes?: string;
}

// Feature #19: Sport-Specific Heart Rate Zones
export interface SportHRZones {
  sportId: string;
  zone1Max: number; // Recovery
  zone2Max: number; // Endurance
  zone3Max: number; // Tempo
  zone4Max: number; // Threshold
  zone5Max: number; // VO2Max
  customNotes?: string;
}

// Feature #20: Pacing Strategy
export interface PacingStrategy {
  id: string;
  eventType: string; // "5K", "10K", "Marathon", "1500m", etc.
  distance?: number; // km or miles
  duration?: number; // minutes
  strategyType: "even" | "positive-split" | "negative-split" | "custom";
  paceBreakdown?: PaceSegment[];
  notes?: string;
  createdAt: string;
}

export interface PaceSegment {
  distancePercent: number; // 0-100
  targetPace: string; // MM:SS per km or mile
  notes?: string;
}

// Feature #17: Team Lineup Optimizer (for team sports)
export interface TeamComposition {
  id: string;
  date: string;
  sport: string;
  athletes: { athleteId: string; position: string }[];
  predictedWinProbability?: number; // 0-100
  chemistry?: number; // 1-10
  notes?: string;
}

// Feature #12: Real-Time Peer Comparison & Leaderboard
export interface LeaderboardEntry {
  athleteId: string;
  athleteName: string;
  sport: string;
  currentlyTraining: boolean;
  metric: string; // "distance", "pace", "power", "hr", etc.
  value: number;
  timestamp: string;
  rank?: number;
}

// Feature #14: Hyperlocal Training Community
export interface LocalAthleteProfile {
  id: string;
  name: string;
  sport: string;
  skill: "beginner" | "intermediate" | "advanced";
  location: { lat: number; lng: number };
  interests?: string[];
  recentWorkouts?: string;
  distance?: number; // km from user
}

// Feature #9: Nutrition-to-Performance Analysis
export interface NutritionEntry {
  date: string;
  meals: MealLog[];
  macros?: { protein: number; carbs: number; fat: number; calories: number };
  workoutPerformance?: number; // 1-10
  energyLevel?: number; // 1-10
  recoveryQuality?: number; // 1-10
  notes?: string;
}

export interface MealLog {
  time: string;
  description: string;
  estimated_calories?: number;
}

// Feature #26: Carbon Score Tracking
export interface CarbonScore {
  date: string;
  workoutDistance?: number; // km
  workoutType: string;
  transportMode?: "car" | "bike" | "run" | "gym"; // how to get there
  co2Kg?: number; // calculated
  travelCo2?: number; // transport carbon footprint
}

// Feature #28: Local Scholarships Finder
export interface ScholarshipInfo {
  id: string;
  name: string;
  university: string;
  sport: string;
  eligibilityCriteria?: string;
  minimumStandards?: Record<string, number>;
  deadline?: string;
  url?: string;
  matchScore?: number; // 0-100, how close user is to qualifying
}

// Feature #24: Tournament Bracket Predictor
export interface TournamentParticipant {
  id: string;
  name: string;
  skill: number; // 1-100
  recentPerformance?: number; // 1-10
  athleteId?: string;
}

export interface TournamentPrediction {
  id: string;
  tournament: string;
  sport: string;
  date: string;
  participants: TournamentParticipant[];
  bracketStructure: "single-elimination" | "double-elimination" | "round-robin";
  predictions?: BracketPrediction[];
  yourPlacementProbability?: { placement: string; probability: number }[];
}

export interface BracketPrediction {
  match1Id: string;
  match2Id: string;
  winner: string;
  confidence: number; // 0-100
}

// Feature #15: Verified Achievement Sharing
export interface VerifiedAchievement {
  id: string;
  date: string;
  achievementType: "PR" | "streak" | "milestone" | "goal";
  description: string;
  metric: string;
  value: number;
  signature?: string; // cryptographic signature
  shareCode?: string;
  sharedAt?: string[];
}

// Feature #3: Post-Workout AI Debrief
export interface WorkoutDebrief {
  workoutId: string;
  date: string;
  hrRecoveryScore?: number; // 1-100
  performanceDelta?: number; // % change from baseline
  insights?: string[]; // Array of AI-generated insights
  recommendations?: string[];
  comparisonToBaseline?: Record<string, number>;
}

// Feature #25: Audio Coaching During Workouts
export interface AudioCoachingSession {
  id: string;
  workoutId: string;
  startTime: string;
  segments: AudioCoachSegment[];
  listeningTime?: number; // seconds
}

export interface AudioCoachSegment {
  timestamp: number; // seconds into workout
  metric: string; // e.g., "heart_rate", "pace", "form"
  currentValue: number;
  targetValue?: number;
  feedbackType: "encouragement" | "correction" | "metric-update";
  feedback: string; // "Great pace! Increasing load." or "Heart rate rising. Slow down."
}

// Feature #17: Personalized Goal-to-Workout Mapper
export interface GoalWorkoutMap {
  date: string;
  targetGoal: string;
  sport: string;
  timeframeWeeks: number;
  generatedWorkouts: PlannedWorkout[];
  adherencePercent?: number;
}

export interface PlannedWorkout {
  date: string;
  type: string;
  durationMin: number;
  intensity: "low" | "medium" | "high";
  purpose: string; // e.g., "Build aerobic base", "Develop speed"
  targetZone?: string;
}

// Feature #23: Fatigue Trending Predictor
export interface FatiguePrediction {
  date: string;
  currentFatigue: number; // 1-10
  predictedFatigue7d?: number[];
  predictedFatigue30d?: number[];
  overtrainingRisk?: number; // 0-100
  recommendedRecoveryDays?: number;
  riskFactors?: string[];
}

// Feature #3: Personalized Recovery Prescription
export interface RecoveryPrescription {
  date: string;
  basedOnFatigue: number;
  sport: string;
  protocols: RecoveryProtocol[];
  estimatedRecoveryTime?: number; // hours
  priority?: "low" | "medium" | "high";
}

export interface RecoveryProtocol {
  type: "stretching" | "ice-bath" | "massage" | "nutrition" | "sleep" | "active-recovery";
  duration?: number; // minutes
  timing: string; // "immediately", "within 2 hours", "evening"
  intensity?: "light" | "moderate" | "intense";
  details?: string;
  aiReasoning?: string;
}

interface Store {
  user?: UserAuth;
  profile: Profile | null;
  metrics: Record<string, DailyMetrics>;
  workouts: Workout[];
  fatigue: FatigueEntry[];
  sports: SportPractice[];
  healthBaseline: HealthBaseline | null;
  preferences: Preferences | null;
  hasSeenRoadmap: boolean;
  friends: Friend[];
  alertRules: import("./alerts").AlertRule[];
  alertHistory: import("./alerts").AlertEvent[];
  tournament: Tournament | null;
  records: PersonalRecord[];
  templates: WorkoutTemplate[];

  // NEW FEATURES
  geneticProfile?: GeneticProfile;
  skills: Skill[];
  supplements: Supplement[];
  medications: Medication[];
  supplementInteractions: SupplementInteraction[];
  cognitiveLoad: CognitiveLoadEntry[];
  sleepData: SleepEntry[];
  weatherData: WeatherData[];
  videoAnalyses: VideoAnalysis[];
  competitors: CompetitorProfile[];
  sportHRZones: SportHRZones[];
  pacingStrategies: PacingStrategy[];
  teamCompositions: TeamComposition[];
  leaderboard: LeaderboardEntry[];
  localAthletes: LocalAthleteProfile[];
  nutritionLog: NutritionEntry[];
  carbonScores: CarbonScore[];
  scholarships: ScholarshipInfo[];
  tournamentPredictions: TournamentPrediction[];
  verifiedAchievements: VerifiedAchievement[];
  workoutDebriefs: WorkoutDebrief[];
  audioCoachingSessions: AudioCoachingSession[];
  goalWorkoutMaps: GoalWorkoutMap[];
  fatiguePredictions: FatiguePrediction[];
  recoveryPrescriptions: RecoveryPrescription[];
}

const KEY = "vital-store-v1";

export const defaultPreferences: Preferences = {
  units: "metric", reminderTime: "08:00", motivationStyle: "balanced", notifications: true,
};

const defaultStore: Store = {
  profile: null,
  metrics: {},
  workouts: [],
  fatigue: [],
  sports: [],
  healthBaseline: null,
  preferences: null,
  hasSeenRoadmap: false,
  friends: [],
  alertRules: [],
  alertHistory: [],
  tournament: null,
  records: [],
  templates: [],
  skills: [],
  supplements: [],
  medications: [],
  supplementInteractions: [],
  cognitiveLoad: [],
  sleepData: [],
  weatherData: [],
  videoAnalyses: [],
  competitors: [],
  sportHRZones: [],
  pacingStrategies: [],
  teamCompositions: [],
  leaderboard: [],
  localAthletes: [],
  nutritionLog: [],
  carbonScores: [],
  scholarships: [],
  tournamentPredictions: [],
  verifiedAchievements: [],
  workoutDebriefs: [],
  audioCoachingSessions: [],
  goalWorkoutMaps: [],
  fatiguePredictions: [],
  recoveryPrescriptions: [],
};

const ARRAY_KEYS = ["workouts", "fatigue", "sports", "friends", "alertRules", "alertHistory", "records", "templates", "skills", "supplements", "medications", "supplementInteractions", "cognitiveLoad", "sleepData", "weatherData", "videoAnalyses", "competitors", "sportHRZones", "pacingStrategies", "teamCompositions", "leaderboard", "localAthletes", "nutritionLog", "carbonScores", "scholarships", "tournamentPredictions", "verifiedAchievements", "workoutDebriefs", "audioCoachingSessions", "goalWorkoutMaps", "fatiguePredictions", "recoveryPrescriptions"] as const;

/** Checks that a parsed backup file has the shape of a store before restoring it. */
function isStoreBackup(data: unknown): data is Partial<Store> {
  if (!data || typeof data !== "object" || Array.isArray(data)) return false;
  const d = data as Record<string, unknown>;
  if (d.profile !== null && (typeof d.profile !== "object" || typeof (d.profile as Profile)?.name !== "string")) return false;
  if (d.metrics !== undefined && (typeof d.metrics !== "object" || d.metrics === null)) return false;
  return ARRAY_KEYS.every((k) => d[k] === undefined || Array.isArray(d[k]));
}


function read(): Store {
  if (typeof window === "undefined") return defaultStore;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaultStore;
    const parsed = JSON.parse(raw);
    // Remove any password hash saved by earlier versions of the app.
    if (parsed?.user && "passwordHash" in parsed.user) {
      const { passwordHash: _legacy, ...user } = parsed.user;
      parsed.user = user;
      localStorage.setItem(KEY, JSON.stringify({ ...defaultStore, ...parsed }));
    }
    return { ...defaultStore, ...parsed, metrics: cleanMetrics(parsed?.metrics) };
  } catch {
    return defaultStore;
  }
}

/**
 * Older builds filled every new day with made-up values (mood 3, zeros).
 * No screen lets the user set mood, so drop it. Zeros are already treated as
 * "not logged" wherever numbers are read.
 */
function cleanMetrics(metrics: unknown): Record<string, DailyMetrics> {
  if (!metrics || typeof metrics !== "object") return {};
  const out: Record<string, DailyMetrics> = {};
  for (const [day, value] of Object.entries(metrics as Record<string, Partial<DailyMetrics>>)) {
    if (!value || typeof value !== "object") continue;
    const { mood: _legacyMood, ...rest } = value;
    out[day] = rest as DailyMetrics;
  }
  return out;
}

// ---- Cloud copy of the account data ----
// Signed-in users get their data saved to their Firebase account so a new
// device restores it. Saves are batched so typing a few numbers makes one write.
let cloudSaveTimer: ReturnType<typeof setTimeout> | undefined;

function scheduleCloudSave(s: Store) {
  const uid = s.user?.uid;
  if (!uid || typeof window === "undefined") return;
  clearTimeout(cloudSaveTimer);
  cloudSaveTimer = setTimeout(async () => {
    const latest = read();
    // Skip if the user signed out or switched accounts in the meantime.
    if (latest.user?.uid !== uid) return;
    // JSON round-trip drops undefined fields, which Firestore rejects.
    await saveUserDataToFirebase(uid, JSON.parse(JSON.stringify(latest)));
  }, 1500);
}

function write(s: Store): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // The browser's storage is full (usually because of a large profile photo).
    // Tell the user instead of failing silently. Their previous data stays intact.
    toast.error("Couldn't save your changes", {
      description: "Your device storage for this app is full. Try a smaller profile photo or remove it in the avatar editor.",
    });
    return false;
  }
  window.dispatchEvent(new Event("vital-store-update"));
  scheduleCloudSave(s);
  return true;
}

export function useStore() {
  const [store, setStore] = useState<Store>(read);

  useEffect(() => {
    const handler = () => setStore(read());
    window.addEventListener("vital-store-update", handler);
    window.addEventListener("storage", handler);
    return () => {
      window.removeEventListener("vital-store-update", handler);
      window.removeEventListener("storage", handler);
    };
  }, []);

  return {
    store,
    setProfile: (p: Profile) => write({ ...read(), profile: p }),
    upsertMetrics: (date: string, patch: Partial<DailyMetrics>) => {
      const s = read();
      // Start from an empty day: only values the user typed are stored.
      const cur = s.metrics[date] ?? ({ date } as DailyMetrics);
      // Strip undefined so we don't blow away existing values when partially logging
      const clean: Partial<DailyMetrics> = {};
      (Object.keys(patch) as (keyof DailyMetrics)[]).forEach((k) => {
        const v = patch[k];
        if (v !== undefined && v !== null && !(typeof v === "number" && Number.isNaN(v))) {
          (clean as Record<string, unknown>)[k] = v;
        }
      });
      write({ ...s, metrics: { ...s.metrics, [date]: { ...cur, ...clean } } });
    },
    addWorkout: (w: Omit<Workout, "id">) => {
      const s = read();
      write({ ...s, workouts: [{ ...w, id: crypto.randomUUID() }, ...s.workouts].slice(0, 100) });
    },
    deleteWorkout: (id: string) => {
      const s = read();
      write({ ...s, workouts: s.workouts.filter((w) => w.id !== id) });
    },
    addFatigue: (f: Omit<FatigueEntry, "id">) => {
      const s = read();
      write({ ...s, fatigue: [{ ...f, id: crypto.randomUUID() }, ...s.fatigue].slice(0, 50) });
    },
    addSport: (sp: SportPractice) => {
      const s = read();
      const filtered = s.sports.filter((x) => x.sportId !== sp.sportId);
      write({ ...s, sports: [sp, ...filtered].slice(0, 12) });
    },
    removeSport: (sportId: string) => {
      const s = read();
      write({ ...s, sports: s.sports.filter((x) => x.sportId !== sportId) });
    },
    setHealthBaseline: (h: HealthBaseline) => write({ ...read(), healthBaseline: h }),
    setPreferences: (p: Preferences) => write({ ...read(), preferences: p }),
    /** Changes individual preferences, filling defaults if onboarding never saved any. */
    updatePreferences: (patch: Partial<Preferences>) => {
      const s = read();
      write({ ...s, preferences: { ...defaultPreferences, ...s.preferences, ...patch } });
    },
    completeOnboarding: (data: {
      profile: Profile;
      sports: SportPractice[];
      healthBaseline: HealthBaseline;
      preferences: Preferences;
    }) => {
      const s = read();
      const isFirstTime = !s.profile;
      const today = todayKey();
      const mergedProfile: Profile = {
        ...data.profile,
        startWeightKg: s.profile?.startWeightKg ?? data.profile.startWeightKg ?? data.profile.weightKg,
        goalStartedAt: s.profile?.goalStartedAt ?? data.profile.goalStartedAt ?? today,
      };
      write({
        ...s,
        profile: mergedProfile,
        sports: data.sports,
        healthBaseline: data.healthBaseline,
        preferences: data.preferences,
        hasSeenRoadmap: isFirstTime ? false : s.hasSeenRoadmap,
      });
    },
    dismissRoadmap: () => write({ ...read(), hasSeenRoadmap: true }),
    addFriend: (f: Omit<Friend, "id" | "addedAt">) => {
      const s = read();
      // De-dupe by name+createdAt so re-pasting the same code replaces
      const filtered = s.friends.filter(
        (x) => !(x.snapshot.name === f.snapshot.name && x.snapshot.createdAt === f.snapshot.createdAt),
      );
      write({
        ...s,
        friends: [{ ...f, id: crypto.randomUUID(), addedAt: Date.now() }, ...filtered].slice(0, 20),
      });
    },
    removeFriend: (id: string) => {
      const s = read();
      write({ ...s, friends: s.friends.filter((x) => x.id !== id) });
    },
    updateFriend: (id: string, patch: Partial<Omit<Friend, "id">>) => {
      const s = read();
      write({
        ...s,
        friends: s.friends.map((x) => (x.id === id ? { ...x, ...patch } : x)),
      });
    },
    setAlertRules: (rules: import("./alerts").AlertRule[]) => write({ ...read(), alertRules: rules }),
    logAlertEvents: (events: import("./alerts").AlertEvent[]) => {
      if (events.length === 0) return;
      const s = read();
      const existing = new Set(s.alertHistory.map((e) => e.id));
      const fresh = events.filter((e) => !existing.has(e.id));
      if (fresh.length === 0) return;
      write({ ...s, alertHistory: [...fresh, ...s.alertHistory].slice(0, 200) });
    },
    clearAlertHistory: () => write({ ...read(), alertHistory: [] }),
    setTournament: (t: Tournament | null) => write({ ...read(), tournament: t }),
    addRecord: (r: Omit<PersonalRecord, "id">) => {
      const s = read();
      write({ ...s, records: [{ ...r, id: crypto.randomUUID() }, ...s.records].slice(0, 300) });
    },
    deleteRecord: (id: string) => {
      const s = read();
      write({ ...s, records: s.records.filter((r) => r.id !== id) });
    },
    addTemplate: (t: Omit<WorkoutTemplate, "id">) => {
      const s = read();
      // Saving under an existing name replaces that template.
      const others = s.templates.filter((x) => x.name.toLowerCase() !== t.name.toLowerCase());
      write({ ...s, templates: [{ ...t, id: crypto.randomUUID() }, ...others].slice(0, 30) });
    },
    deleteTemplate: (id: string) => {
      const s = read();
      write({ ...s, templates: s.templates.filter((t) => t.id !== id) });
    },
    exportData: () => JSON.stringify({ app: "sport-iq", version: 1, exportedAt: new Date().toISOString(), data: read() }, null, 2),
    /** Restores a backup made by exportData. Returns false if the file isn't a valid backup. */
    importData: (json: string): boolean => {
      try {
        const parsed = JSON.parse(json);
        const data = parsed?.app === "sport-iq" ? parsed.data : parsed;
        if (!isStoreBackup(data)) return false;
        return write({ ...defaultStore, ...data });
      } catch {
        return false;
      }
    },

    reset: () => write(defaultStore),

    // User Authentication
    // Passwords are never written to localStorage. Without a server, nothing
    // local could verify a password later, so login is not offered here.
    registerUser: (username: string, email: string, uid?: string) => {
      const current = read();
      // A new account never inherits another account's data on this device.
      const s = current.user?.uid && uid && current.user.uid !== uid ? defaultStore : current;
      const user: UserAuth = {
        uid,
        username,
        email,
        createdAt: new Date().toISOString(),
        lastLogin: new Date().toISOString(),
      };
      write({ ...s, user });
      return user;
    },
    /**
     * Links this device to a signed-in account. If the account already has a
     * saved copy in the cloud, that copy replaces the data on this device, so
     * a new device gets the setup back without running it again. A different
     * account's local data is never carried over.
     */
    adoptAccount: (user: UserAuth & { uid: string }, remote: Partial<Store> | null) => {
      const s = read();
      const otherAccount = Boolean(s.user?.uid && s.user.uid !== user.uid);
      const base: Store = remote?.profile
        ? { ...defaultStore, ...remote, metrics: cleanMetrics(remote.metrics) }
        : otherAccount
          ? defaultStore
          : s;
      write({ ...base, user: { ...user, lastLogin: new Date().toISOString() } });
    },
    logoutUser: () => {
      const s = read();
      write({ ...s, user: undefined, profile: null });
    },

    // NEW FEATURE METHODS

    // Genetic Profile
    setGeneticProfile: (g: GeneticProfile) => write({ ...read(), geneticProfile: g }),

    // Skills
    addSkill: (s: Omit<Skill, "id" | "entries">) => {
      const store = read();
      write({
        ...store,
        skills: [{ ...s, id: crypto.randomUUID(), entries: [] }, ...store.skills].slice(0, 100),
      });
    },
    deleteSkill: (id: string) => {
      const s = read();
      write({ ...s, skills: s.skills.filter((sk) => sk.id !== id) });
    },
    addSkillEntry: (skillId: string, entry: SkillEntry) => {
      const s = read();
      write({
        ...s,
        skills: s.skills.map((sk) =>
          sk.id === skillId ? { ...sk, entries: [entry, ...sk.entries].slice(0, 500) } : sk
        ),
      });
    },

    // Supplements
    addSupplement: (sup: Omit<Supplement, "id">) => {
      const s = read();
      write({ ...s, supplements: [{ ...sup, id: crypto.randomUUID() }, ...s.supplements].slice(0, 50) });
    },
    deleteSupplement: (id: string) => {
      const s = read();
      write({ ...s, supplements: s.supplements.filter((sup) => sup.id !== id) });
    },
    updateSupplement: (id: string, patch: Partial<Supplement>) => {
      const s = read();
      write({
        ...s,
        supplements: s.supplements.map((sup) => (sup.id === id ? { ...sup, ...patch } : sup)),
      });
    },

    // Medications
    addMedication: (med: Omit<Medication, "id">) => {
      const s = read();
      write({ ...s, medications: [{ ...med, id: crypto.randomUUID() }, ...s.medications].slice(0, 30) });
    },
    deleteMedication: (id: string) => {
      const s = read();
      write({ ...s, medications: s.medications.filter((med) => med.id !== id) });
    },

    // Supplement Interactions
    setSupplementInteractions: (interactions: SupplementInteraction[]) =>
      write({ ...read(), supplementInteractions: interactions }),

    // Cognitive Load
    addCognitiveLoadEntry: (entry: CognitiveLoadEntry) => {
      const s = read();
      write({
        ...s,
        cognitiveLoad: [entry, ...s.cognitiveLoad].slice(0, 365),
      });
    },

    // Sleep Data
    addSleepEntry: (entry: SleepEntry) => {
      const s = read();
      write({
        ...s,
        sleepData: [entry, ...s.sleepData].slice(0, 365),
      });
    },

    // Weather Data
    addWeatherData: (data: WeatherData) => {
      const s = read();
      write({
        ...s,
        weatherData: [data, ...s.weatherData].slice(0, 365),
      });
    },

    // Video Analysis
    addVideoAnalysis: (video: Omit<VideoAnalysis, "id">) => {
      const s = read();
      write({
        ...s,
        videoAnalyses: [{ ...video, id: crypto.randomUUID() }, ...s.videoAnalyses].slice(0, 100),
      });
    },
    deleteVideoAnalysis: (id: string) => {
      const s = read();
      write({ ...s, videoAnalyses: s.videoAnalyses.filter((v) => v.id !== id) });
    },

    // Competitors
    addCompetitor: (comp: Omit<CompetitorProfile, "id">) => {
      const s = read();
      write({
        ...s,
        competitors: [{ ...comp, id: crypto.randomUUID() }, ...s.competitors].slice(0, 50),
      });
    },
    deleteCompetitor: (id: string) => {
      const s = read();
      write({ ...s, competitors: s.competitors.filter((c) => c.id !== id) });
    },

    // Sport HR Zones
    setSportHRZones: (zones: SportHRZones) => {
      const s = read();
      const existing = s.sportHRZones.filter((z) => z.sportId !== zones.sportId);
      write({ ...s, sportHRZones: [zones, ...existing] });
    },

    // Pacing Strategies
    addPacingStrategy: (strategy: Omit<PacingStrategy, "id" | "createdAt">) => {
      const s = read();
      write({
        ...s,
        pacingStrategies: [
          { ...strategy, id: crypto.randomUUID(), createdAt: new Date().toISOString() },
          ...s.pacingStrategies,
        ].slice(0, 50),
      });
    },
    deletePacingStrategy: (id: string) => {
      const s = read();
      write({ ...s, pacingStrategies: s.pacingStrategies.filter((p) => p.id !== id) });
    },

    // Team Compositions
    addTeamComposition: (team: Omit<TeamComposition, "id">) => {
      const s = read();
      write({
        ...s,
        teamCompositions: [{ ...team, id: crypto.randomUUID() }, ...s.teamCompositions].slice(0, 50),
      });
    },

    // Leaderboard
    setLeaderboard: (entries: LeaderboardEntry[]) => write({ ...read(), leaderboard: entries }),

    // Local Athletes
    setLocalAthletes: (athletes: LocalAthleteProfile[]) => write({ ...read(), localAthletes: athletes }),

    // Nutrition Log
    addNutritionEntry: (entry: NutritionEntry) => {
      const s = read();
      write({
        ...s,
        nutritionLog: [entry, ...s.nutritionLog].slice(0, 365),
      });
    },

    // Carbon Scores
    addCarbonScore: (score: CarbonScore) => {
      const s = read();
      write({
        ...s,
        carbonScores: [score, ...s.carbonScores].slice(0, 365),
      });
    },

    // Scholarships
    setScholarships: (scholarships: ScholarshipInfo[]) => write({ ...read(), scholarships }),

    // Tournament Predictions
    addTournamentPrediction: (prediction: Omit<TournamentPrediction, "id">) => {
      const s = read();
      write({
        ...s,
        tournamentPredictions: [
          { ...prediction, id: crypto.randomUUID() },
          ...s.tournamentPredictions,
        ].slice(0, 50),
      });
    },

    // Verified Achievements
    addVerifiedAchievement: (achievement: Omit<VerifiedAchievement, "id">) => {
      const s = read();
      write({
        ...s,
        verifiedAchievements: [
          { ...achievement, id: crypto.randomUUID() },
          ...s.verifiedAchievements,
        ].slice(0, 100),
      });
    },

    // Workout Debriefs
    addWorkoutDebrief: (debrief: WorkoutDebrief) => {
      const s = read();
      write({
        ...s,
        workoutDebriefs: [debrief, ...s.workoutDebriefs].slice(0, 500),
      });
    },

    // Audio Coaching Sessions
    addAudioCoachingSession: (session: Omit<AudioCoachingSession, "id">) => {
      const s = read();
      write({
        ...s,
        audioCoachingSessions: [
          { ...session, id: crypto.randomUUID() },
          ...s.audioCoachingSessions,
        ].slice(0, 100),
      });
    },

    // Goal Workout Maps
    addGoalWorkoutMap: (map: GoalWorkoutMap) => {
      const s = read();
      write({
        ...s,
        goalWorkoutMaps: [map, ...s.goalWorkoutMaps].slice(0, 50),
      });
    },

    // Fatigue Predictions
    addFatiguePrediction: (prediction: FatiguePrediction) => {
      const s = read();
      write({
        ...s,
        fatiguePredictions: [prediction, ...s.fatiguePredictions].slice(0, 365),
      });
    },

    // Recovery Prescriptions
    addRecoveryPrescription: (prescription: RecoveryPrescription) => {
      const s = read();
      write({
        ...s,
        recoveryPrescriptions: [prescription, ...s.recoveryPrescriptions].slice(0, 365),
      });
    },
  };
}

/**
 * Turns a date into a "YYYY-MM-DD" key using the device's local clock.
 * (Using toISOString() would use UTC time, which saves evening logs under tomorrow's date.)
 */
export const localDateKey = (d: Date = new Date()) => {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

export const todayKey = () => localDateKey();

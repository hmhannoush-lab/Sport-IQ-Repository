import { DailyMetrics, Preferences, Workout, localDateKey } from "./store";

export type MotivationStyle = Preferences["motivationStyle"];

export const QUOTES: { text: string; author: string; sport: string; funFact: string; source: string }[] = [
  {
    text: "You miss 100% of the shots you don't take.",
    author: "Wayne Gretzky",

    sport: "Ice hockey",
    funFact: "NHL all-time leader in career goals (894) and points (2,857) — records that still stand. Nicknamed 'The Great One'.",
    source: "https://www.nhl.com/gretzky99/wayne-gretzky-stats",
  },
  {
    text: "I've failed over and over and over again in my life. And that is why I succeed.",
    author: "Michael Jordan",

    sport: "Basketball",
    funFact: "6× NBA champion and 6× Finals MVP — yet he was famously cut from his high school varsity team (Emsley A. Laney High) as a sophomore.",
    source: "https://en.wikipedia.org/wiki/Michael_Jordan",
  },
  {
    text: "Champions keep playing until they get it right.",
    author: "Billie Jean King",

    sport: "Tennis",
    funFact: "Winner of 39 Grand Slam titles across singles, doubles and mixed doubles, and a member of the International Tennis Hall of Fame.",
    source: "https://www.bbc.com/sport/tennis/articles/cy95g0q9qrzo",
  },
  {
    text: "The more difficult the victory, the greater the happiness in winning.",
    author: "Pelé",

    sport: "Football (soccer)",
    funFact: "The only footballer to win three FIFA World Cups (1958, 1962, 1970), with a widely cited career tally of around 1,281 goals across all matches.",
    source: "https://en.wikipedia.org/wiki/Pel%C3%A9",
  },
  {
    text: "I am building a fire, and every day I train, I add more fuel.",
    author: "Mia Hamm",

    sport: "Football (soccer)",
    funFact: "2× FIFA Women's World Cup champion (1991, 1999) and 2× Olympic gold medalist (1996, 2004); she held the international scoring record with 158 goals.",
    source: "https://www.nationalsoccerhof.com/players/mia-hamm.html",
  },
  {
    text: "Excellence is not a singular act, but a habit. You are what you repeatedly do.",
    author: "Shaquille O'Neal",

    sport: "Basketball",
    funFact: "4× NBA champion and 15× All-Star. Listed at 7'1\" and 325 lbs, he later earned a doctorate in education (EdD) from Barry University in 2012.",
    source: "https://www.espn.com/nba/story/_/id/7895681/shaquille-oneal-receives-doctoral-degree-education",
  },
  {
    text: "I can accept failure, everyone fails at something. But I can't accept not trying.",
    author: "Michael Jordan",

    sport: "Basketball",
    funFact: "His career regular-season scoring average of 30.1 points per game is the highest in NBA history.",
    source: "https://www.nba.com/history/leaders/ppg-career",
  },
  {
    text: "If you fail to prepare, you're prepared to fail.",
    author: "Mark Spitz",

    sport: "Swimming",
    funFact: "Won 7 gold medals at the 1972 Munich Olympics — each in world-record time, a feat unmatched until Michael Phelps in 2008.",
    source: "https://olympics.com/en/athletes/mark-spitz",
  },
  {
    text: "The only one who can tell you 'you can't win' is you, and you don't have to listen.",
    author: "Jessica Ennis-Hill",

    sport: "Heptathlon",
    funFact: "Olympic heptathlon gold medalist (London 2012) who returned to win the world title in 2015 — about 13 months after giving birth to her son.",
    source: "https://olympics.com/en/athletes/jessica-ennis-hill",
  },
  {
    text: "There may be people that have more talent than you, but there's no excuse for anyone to work harder than you.",
    author: "Derek Jeter",

    sport: "Baseball",
    funFact: "5× World Series champion with the New York Yankees and the only player in MLB history to reach his 3,000th hit with a home run (July 9, 2011).",
    source: "https://www.mlb.com/news/derek-jeter-3000th-hit-a-home-run",
  },
  {
    text: "I always loved running… it was something you could do by yourself, under your own power.",
    author: "Jesse Owens",

    sport: "Athletics",
    funFact: "Won 4 gold medals at the 1936 Berlin Olympics in the 100m, 200m, long jump and 4×100m relay — a sprint-and-jump double that stood unmatched for decades.",
    source: "https://olympics.com/en/athletes/jesse-owens",
  },
];


export function quoteOfTheDay() {
  const day = localDayNumber();
  return QUOTES[day % QUOTES.length];
}

/** Several quotes for today, starting with quoteOfTheDay(). */
/** Whole days since 1970 in the user's local calendar, so quotes change at local midnight. */
function localDayNumber() {
  const d = new Date();
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / (1000 * 60 * 60 * 24));
}

export function quotesOfTheDay(count: number) {
  const day = localDayNumber();
  return Array.from({ length: Math.min(count, QUOTES.length) }, (_, i) => QUOTES[(day + i) % QUOTES.length]);
}

const dayKey = localDateKey;

function shiftDay(date: Date, days: number) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

/**
 * A day "counts" toward a streak if the user did anything intentional:
 * logged a workout, hit ≥50% hydration, slept ≥6h, or walked ≥3000 steps.
 */
function isActiveDay(key: string, metrics: Record<string, DailyMetrics>, workouts: Workout[]) {
  const m = metrics[key];
  const hasWorkout = workouts.some((w) => w.date === key);
  if (hasWorkout) return true;
  if (!m) return false;
  return m.waterMl >= 1000 || m.sleepHours >= 6 || m.steps >= 3000;
}

export function calcStreak(metrics: Record<string, DailyMetrics>, workouts: Workout[]) {
  let streak = 0;
  const today = new Date();
  // Allow today to not yet be active without breaking streak
  let cursor = isActiveDay(dayKey(today), metrics, workouts) ? today : shiftDay(today, -1);
  for (let i = 0; i < 365; i++) {
    if (isActiveDay(dayKey(cursor), metrics, workouts)) {
      streak += 1;
      cursor = shiftDay(cursor, -1);
    } else {
      break;
    }
  }
  return streak;
}

export function weeklyActiveDays(metrics: Record<string, DailyMetrics>, workouts: Workout[]) {
  const today = new Date();
  let count = 0;
  for (let i = 0; i < 7; i++) {
    const k = dayKey(shiftDay(today, -i));
    if (isActiveDay(k, metrics, workouts)) count += 1;
  }
  return count;
}

/** Streak copy for each tier (0, 1, 2–3, 4–7, 8–20, 21+ days), in the user's chosen tone. */
const STREAK_COPY: Record<MotivationStyle, string[]> = {
  gentle: [
    "Whenever you're ready — one small step is plenty.",
    "A lovely start. Be proud of showing up.",
    "A gentle rhythm is forming. Go at your own pace.",
    "You're looking after yourself well. Keep it kind.",
    "Steady and consistent — your body thanks you.",
    "Look how far you've come. Rest when you need to.",
  ],
  balanced: [
    "Today is a great day to begin.",
    "You've started — keep the momentum.",
    "Building a rhythm. Stay with it.",
    "You're in a groove. Beautiful.",
    "Real consistency. Your body is noticing.",
    "Extraordinary discipline. You're an inspiration.",
  ],
  intense: [
    "Zero days. Fix that today — no excuses.",
    "Day one is done. Now prove it wasn't a fluke.",
    "Don't you dare break the chain now.",
    "Good. Now raise the bar — comfort is the enemy.",
    "This is where most people quit. Not you. Keep pushing.",
    "Elite consistency. Defend this streak like a title.",
  ],
};

export function streakMessage(streak: number, style: MotivationStyle = "balanced") {
  const tier = streak === 0 ? 0 : streak === 1 ? 1 : streak < 4 ? 2 : streak < 8 ? 3 : streak < 21 ? 4 : 5;
  return STREAK_COPY[style][tier];
}

/** Body text for the daily check-in reminder notification. */
export function reminderMessage(style: MotivationStyle = "balanced") {
  if (style === "gentle") return "No pressure — when you have a moment, note how you slept and how you feel.";
  if (style === "intense") return "Log your sleep and recovery now. Champions track everything.";
  return "Take 30 seconds to log how you slept and how you're feeling today.";
}

/** One line for the AI coach so its tone matches the user's preference. */
export function coachToneInstruction(style: MotivationStyle = "balanced") {
  if (style === "gentle") return "Coaching tone: gentle — warm, reassuring and supportive; never guilt-trip.";
  if (style === "intense") return "Coaching tone: intense — direct, demanding and accountability-focused (but never unsafe).";
  return "Coaching tone: balanced — encouraging, with clear goals and honest feedback.";
}

import { todayKey, useStore } from "@/lib/store";
import { calcMacros, hydrationTargetMl } from "@/lib/health";
import { tournamentPlan } from "@/lib/tournament";
import { isUnderage } from "@/lib/ageSafety";
import { allergenLabels } from "@/lib/allergies";
import { formatWeight } from "@/lib/units";
import { NUTRITION_SOURCES, TRAINING_SOURCES } from "@/lib/evidence";

/**
 * Sport IQ's built-in coach. It answers when the AI coach can't be used
 * (no internet, or the AI service isn't available). It is rule-based, not AI:
 * it matches the question to a topic, explains it, gives steps and the
 * user's own numbers, says when to see a professional, and cites
 * guidelines, position stands and consensus statements from trusted bodies.
 * When nothing matches, it says so instead of answering a different question.
 */

type Store = ReturnType<typeof useStore>["store"];
export type OfflineReason = "offline" | "unavailable";

/* ------------------------------------------------------------------ */
/* Sources (all real, from professional bodies or peer-reviewed journals) */
/* ------------------------------------------------------------------ */

const S = {
  acsmNutrition: NUTRITION_SOURCES.acsmNutrition.citation,
  issnProtein: NUTRITION_SOURCES.issnProtein.citation,
  whoDiet: NUTRITION_SOURCES.whoHealthyDiet.citation,
  dga: NUTRITION_SOURCES.dietaryGuidelines.citation,
  acsmFitness: TRAINING_SOURCES[0].citation,
  whoActivity: TRAINING_SOURCES[2].citation,
  gabbett: TRAINING_SOURCES[3].citation,
  whoMould: "World Health Organization (2009). WHO guidelines for indoor air quality: dampness and mould. WHO Regional Office for Europe.",
  cdcMold: "U.S. Centers for Disease Control and Prevention — Mold: basic facts and health effects (cdc.gov/mold).",
  aasmSleep: "Watson, N.F. et al. (2015). Recommended amount of sleep for a healthy adult: a joint consensus statement of the AASM and Sleep Research Society. Sleep, 38(6):843–844.",
  aasmTeens: "Paruthi, S. et al. (2016). Recommended amount of sleep for pediatric populations: a consensus statement of the AASM. J Clin Sleep Med, 12(6):785–786.",
  acsmFluids: "Sawka, M.N. et al. (2007). ACSM Position Stand: Exercise and fluid replacement. Med Sci Sports Exerc, 39(2):377–390.",
  issnCaffeine: "Guest, N.S. et al. (2021). International Society of Sports Nutrition position stand: caffeine and exercise performance. J Int Soc Sports Nutr, 18:1.",
  issnCreatine: "Kreider, R.B. et al. (2017). International Society of Sports Nutrition position stand: safety and efficacy of creatine supplementation. J Int Soc Sports Nutr, 14:18.",
  issnTiming: "Kerksick, C.M. et al. (2017). International Society of Sports Nutrition position stand: nutrient timing. J Int Soc Sports Nutr, 14:33.",
  iocSupplements: "Maughan, R.J. et al. (2018). IOC consensus statement: dietary supplements and the high-performance athlete. Br J Sports Med, 52:439–455.",
  morton: "Morton, R.W. et al. (2018). A systematic review, meta-analysis and meta-regression of the effect of protein supplementation on resistance training-induced gains in muscle mass and strength. Br J Sports Med, 52:376–384.",
  acsmWeightLoss: "Donnelly, J.E. et al. (2009). ACSM Position Stand: Appropriate physical activity intervention strategies for weight loss and prevention of weight regain for adults. Med Sci Sports Exerc, 41(2):459–471.",
  acsmResistance: "American College of Sports Medicine (2009). Position Stand: Progression models in resistance training for healthy adults. Med Sci Sports Exerc, 41(3):687–708.",
  dupuy: "Dupuy, O. et al. (2018). An evidence-based approach for choosing post-exercise recovery techniques to reduce markers of muscle damage, soreness, fatigue and inflammation: a systematic review with meta-analysis. Front Physiol, 9:403.",
  peaceLove: "Dubois, B. & Esculier, J.-F. (2020). Soft-tissue injuries simply need PEACE and LOVE. Br J Sports Med, 54:72–73.",
  ankle: "Vuurberg, G. et al. (2018). Diagnosis, treatment and prevention of ankle sprains: an evidence-based clinical guideline update. Br J Sports Med, 52:956.",
  pfp: "Crossley, K.M. et al. (2016). 2016 Patellofemoral pain consensus statement from the 4th International Patellofemoral Pain Research Retreat. Br J Sports Med, 50:839–843.",
  niceBack: "National Institute for Health and Care Excellence (2016, updated 2020). Low back pain and sciatica in over 16s: assessment and management (NG59).",
  iocLoad: "Soligard, T. et al. (2016). How much is too much? IOC consensus statement on load in sport and risk of injury. Br J Sports Med, 50:1030–1041.",
  concussion: "Patricios, J.S. et al. (2023). Consensus statement on concussion in sport: the 6th International Conference on Concussion in Sport — Amsterdam, October 2022. Br J Sports Med, 57:695–711.",
  heat: "Racinais, S. et al. (2015). Consensus recommendations on training and competing in the heat. Br J Sports Med, 49:1164–1173.",
  fifa11: "Soligard, T. et al. (2008). Comprehensive warm-up programme to prevent injuries in young female footballers: cluster randomised controlled trial. BMJ, 337:a2469.",
  taper: "Bosquet, L. et al. (2007). Effects of tapering on performance: a meta-analysis. Med Sci Sports Exerc, 39(8):1358–1365.",
  overtraining: "Meeusen, R. et al. (2013). Prevention, diagnosis, and treatment of the overtraining syndrome: joint consensus statement of the ECSS and ACSM. Med Sci Sports Exerc, 45(1):186–205.",
  mentalHealth: "Reardon, C.L. et al. (2019). Mental health in elite athletes: International Olympic Committee consensus statement. Br J Sports Med, 53:667–699.",
  reds: "Mountjoy, M. et al. (2023). 2023 International Olympic Committee's (IOC) consensus statement on Relative Energy Deficiency in Sport (REDs). Br J Sports Med, 57:1073–1097.",
  vegetarian: "Melina, V., Craig, W. & Levin, S. (2016). Position of the Academy of Nutrition and Dietetics: Vegetarian diets. J Acad Nutr Diet, 116(12):1970–1980.",
  valsalva: "Hackett, D.A. & Chow, C.-M. (2013). The Valsalva maneuver: its effect on intra-abdominal pressure and safety issues during resistance exercise. J Strength Cond Res, 27(8):2338–2345.",
  eib: "Parsons, J.P. et al. (2013). An official American Thoracic Society clinical practice guideline: exercise-induced bronchoconstriction. Am J Respir Crit Care Med, 187(9):1016–1027.",
  youth: "Bergeron, M.F. et al. (2015). International Olympic Committee consensus statement on youth athletic development. Br J Sports Med, 49:843–851.",
};

/* ------------------------------------------------------------------ */
/* What the topics know about the user                                 */
/* ------------------------------------------------------------------ */

interface Ctx {
  store: Store;
  minor: boolean;
  weightKg?: number;
  units: "metric" | "imperial";
  macros?: { calories: number; proteinG: number; fatG: number; carbG: number };
  hydrationMl?: number;
  sleepToday?: number;
  fatigue?: number;
  soreness?: number;
  allergies: string[];
  diet?: string;
  goal?: string;
}

function buildCtx(store: Store): Ctx {
  const p = store.profile;
  const m = store.metrics[todayKey()];
  const f = store.fatigue[0];
  const allergies = [
    ...allergenLabels(store.healthBaseline?.allergies ?? []),
    ...(store.healthBaseline?.allergyNotes?.trim() ? [store.healthBaseline.allergyNotes.trim()] : []),
  ];
  return {
    store,
    minor: isUnderage(p?.age),
    weightKg: p?.weightKg && Number.isFinite(p.weightKg) ? p.weightKg : undefined,
    units: store.preferences?.units ?? "metric",
    macros: p ? calcMacros(p) : undefined,
    hydrationMl: p ? hydrationTargetMl(p) : undefined,
    sleepToday: m?.sleepHours || undefined,
    fatigue: m?.fatigueLevel ?? f?.fatigueLevel,
    soreness: m?.soreness,
    allergies,
    diet: p?.diet,
    goal: p?.goal,
  };
}

const perKg = (ctx: Ctx, lo: number, hi: number, unit = "g") =>
  ctx.weightKg ? `${Math.round(ctx.weightKg * lo)}–${Math.round(ctx.weightKg * hi)} ${unit}` : null;
const litres = (ml: number) => `${(ml / 1000).toFixed(1)} L`;
const kg = (ctx: Ctx, v: number) => formatWeight(v, ctx.units);

/* ------------------------------------------------------------------ */
/* Topics                                                              */
/* ------------------------------------------------------------------ */

interface Answer {
  explain: string;
  steps: string[];
  forYou?: string[];
  seekHelp?: string[];
  sources: string[];
}

interface Topic {
  id: string;
  /** Short name, listed when nothing matches. */
  name: string;
  title: string;
  /** Lowercase words, stems (4+ letters match word starts) or phrases. */
  keywords: string[];
  answer: (ctx: Ctx) => Answer;
}

const TOPICS: Topic[] = [
  {
    id: "mold",
    name: "mold and damp",
    title: "Mold, damp and your health",
    keywords: ["mold", "mould", "mol", "moldy", "mouldy", "mildew", "damp", "dampness", "spores", "black mold", "fungus"],
    answer: (ctx) => {
      const exposure = ctx.store.healthBaseline?.moldExposure;
      return {
        explain:
          "Mold grows where there is ongoing moisture — leaks, condensation, poor ventilation or flood damage. Breathing in its spores and fragments can irritate the airways. The WHO links damp, moldy homes with more coughing, wheezing, asthma symptoms and respiratory infections. People with asthma, allergies or a weakened immune system are most affected. For athletes, it can show up as a stuffy nose, itchy eyes, coughing or feeling short of breath during training, and poorer sleep.",
        steps: [
          "Fix the moisture source first (leak, condensation, rising damp) — cleaning alone won't stop mold from coming back.",
          "Keep indoor humidity below about 50%: ventilate after showers and cooking, use extractor fans, open windows, or run a dehumidifier.",
          "Small areas (under about 1 m² / 10 sq ft) on hard surfaces can be cleaned with soap and water and dried fully; wear gloves, goggles and a mask, and don't mix cleaning products.",
          "Throw away soft items that stay moldy (old mats, carpets, ceiling tiles). Larger areas, or mold after flooding, should be handled by a professional.",
          "Don't store damp training kit, towels or shoes in your bag; dry them right after use.",
          "If symptoms flare when training indoors, check the gym or changing room too, and use an inhaler only as prescribed.",
        ],
        forYou:
          exposure === "suspected" || exposure === "confirmed"
            ? [`Your profile says mold exposure is **${exposure}**. Fixing it is worth prioritising, especially if you notice breathing symptoms or poor sleep.`]
            : undefined,
        seekHelp: [
          "See a doctor if you have wheezing, ongoing cough, shortness of breath, frequent chest infections or worsening asthma — they can check for allergy or asthma.",
          "Get urgent care for severe breathing difficulty.",
        ],
        sources: [S.whoMould, S.cdcMold],
      };
    },
  },
  {
    id: "macros",
    name: "macros and daily eating",
    title: "Hitting your macros",
    keywords: ["macro", "macros", "macronutrient", "calorie", "calories", "kcal", "carb", "carbs", "carbohydrate", "what should i eat", "what to eat", "meal plan", "diet plan", "nutrition", "eating plan"],
    answer: (ctx) => {
      const m = ctx.macros;
      const perMeal = m ? Math.round(m.proteinG / 4) : null;
      return {
        explain:
          "Macros are protein, carbohydrate and fat. Protein repairs and builds muscle. Carbohydrate is the main fuel for hard or long training. Fat supports hormones and helps absorb vitamins A, D, E and K. Hitting them is mostly about planning meals around a protein source, adding carbs to match how much you train, and filling half the plate with vegetables and fruit.",
        steps: [
          "Build every meal the same way: a palm-sized protein (eggs, Greek yogurt, chicken, fish, tofu, lentils), a fist of carbs (rice, oats, potatoes, pasta, bread, fruit), half a plate of vegetables, and a thumb of fats (olive oil, nuts, avocado).",
          "Spread protein across 3–5 meals or snacks rather than one big dinner — about 20–40 g each.",
          "Scale carbs with training: light days about 3–5 g/kg, about 1 h of moderate training 5–7 g/kg, 1–3 h of training 6–10 g/kg.",
          "Keep fat around 20–35% of calories, mostly from unsaturated sources.",
          "Prep two or three staple meals so the easy choice is the right one; log meals for a few days to see where you're short.",
          "Example day: oats with milk/yogurt and berries · chicken or bean wrap with salad · fruit and a yogurt or nuts · salmon or tofu with rice and vegetables.",
        ],
        forYou: m
          ? [
              `Your current targets: about **${m.calories} kcal**, **${m.proteinG} g protein**, **${m.carbG} g carbs** and **${m.fatG} g fat** per day.`,
              `That's roughly **${perMeal} g protein per meal** over four meals.`,
              ...(ctx.diet === "vegan" || ctx.diet === "vegetarian"
                ? ["As you eat vegetarian/vegan: tofu, tempeh, seitan, lentils, beans, soy milk and (if vegetarian) eggs and dairy are your main protein sources."]
                : []),
              ...(ctx.allergies.length ? [`Avoid the foods in your allergy list: ${ctx.allergies.join(", ")}.`] : []),
            ]
          : ["Complete your profile (weight, height, activity) and I can give you exact daily targets."],
        seekHelp: ["A registered (sports) dietitian can build a plan around medical conditions, allergies or weight-class sports."],
        sources: [S.acsmNutrition, S.issnProtein, S.dga],
      };
    },
  },
  {
    id: "protein",
    name: "protein",
    title: "Protein: how much and when",
    keywords: ["protein", "whey", "protein shake", "shake", "casein", "amino"],
    answer: (ctx) => ({
      explain:
        "Protein supplies the amino acids your muscles use to repair and adapt after training. Active people need more than the general 0.8 g/kg guideline: sports nutrition position stands recommend about 1.4–2.0 g per kg of body weight per day, spread over the day. Muscle gain plateaus at around 1.6 g/kg for most people. Going higher can help keep muscle during a calorie deficit.",
      steps: [
        "Aim for about 0.25–0.3 g/kg (usually 20–40 g) per meal, every 3–4 hours.",
        "Have a protein-containing meal or snack within a couple of hours after training.",
        "A slow protein such as Greek yogurt, cottage cheese or milk before bed can support overnight recovery.",
        "Food first: meat, fish, eggs, dairy, soy, legumes. Shakes are a convenient top-up, not a requirement.",
      ],
      forYou: [
        ...(perKg(ctx, 1.4, 2.0) ? [`At your weight that's about **${perKg(ctx, 1.4, 2.0)} protein per day**.`] : ["Add your weight in your profile for a personal number."]),
        ...(ctx.diet === "vegan" ? ["Vegan protein is less concentrated in leucine, so aim for the upper end and combine soy, legumes and grains."] : []),
      ],
      seekHelp: ["If you have kidney disease, check your protein intake with your doctor."],
      sources: [S.issnProtein, S.morton, S.issnTiming],
    }),
  },
  {
    id: "timing",
    name: "eating before and after training",
    title: "Eating before and after training",
    keywords: ["before workout", "before training", "before a workout", "pre workout meal", "pre-workout meal", "after workout", "after training", "post workout", "post-workout", "recovery meal", "eat before", "eat after", "refuel", "breakfast before"],
    answer: (ctx) => ({
      explain:
        "Eating before training fills your fuel stores so you can work harder. Eating afterwards restocks glycogen and starts muscle repair. How much this matters depends on how hard and long you train, and how soon your next session is.",
      steps: [
        "3–4 hours before: a normal meal with carbs and some protein, lower in fat and fibre (rice and chicken, pasta, oats).",
        "1 hour before: a small, easy snack such as a banana, toast with honey, or a yogurt.",
        "Sessions over about 60–90 minutes: take 30–60 g of carbs per hour (sports drink, gels, banana).",
        "After: protein (20–40 g) plus carbs within about 2 hours. If you train again within 8 hours, prioritise carbs straight away (about 1.0–1.2 g/kg per hour for the first few hours).",
        "Drink to replace sweat losses and include some salt after heavy sweating.",
      ],
      forYou: ctx.weightKg
        ? [`A pre-session meal of 1–4 g/kg carbs is about **${perKg(ctx, 1, 4)}** of carbs for you; a post-session protein dose is about **${perKg(ctx, 0.25, 0.3)}**.`]
        : undefined,
      sources: [S.acsmNutrition, S.issnTiming],
    }),
  },
  {
    id: "hydration",
    name: "hydration",
    title: "Hydration and fluids",
    keywords: ["water", "hydrat", "dehydrat", "thirst", "thirsty", "electrolyte", "electrolytes", "sweat", "sweating", "fluid", "fluids", "drink", "urine", "pee"],
    answer: (ctx) => ({
      explain:
        "Losing more than about 2% of your body weight through sweat can reduce endurance, concentration and heat tolerance. Drinking far more than you sweat can also be dangerous (low blood sodium), so the goal is to replace what you lose, not to drink as much as possible.",
      steps: [
        "About 4 hours before exercise, drink roughly 5–7 ml per kg of body weight; pale-yellow urine is a good sign you're ready.",
        "During exercise, drink to thirst or to a plan based on your sweat rate; for sessions over an hour or in the heat, use a drink with sodium.",
        "To find your sweat rate: weigh yourself before and after an hour of training. Each kilo lost is about 1 litre of sweat.",
        "Afterwards, drink about 1.25–1.5 L for every kg lost, with salty food or an electrolyte drink.",
        "Don't gain weight during an event from drinking — that's a sign of overdrinking.",
      ],
      forYou: [
        ...(ctx.hydrationMl ? [`Your daily baseline target is about **${litres(ctx.hydrationMl)}**, plus what you sweat in training.`] : []),
        ...(ctx.weightKg ? [`Pre-exercise drink for you: about **${perKg(ctx, 5, 7, "ml")}** around 4 hours before.`] : []),
      ],
      seekHelp: ["Get urgent help for confusion, severe headache, vomiting or collapse during or after exercise — these can mean heat illness or low sodium."],
      sources: [S.acsmFluids, S.acsmNutrition],
    }),
  },
  {
    id: "sleep",
    name: "sleep",
    title: "Sleep for recovery and performance",
    keywords: ["sleep", "sleeping", "insomnia", "nap", "naps", "bedtime", "can't sleep", "cant sleep", "wake up", "waking up", "awake"],
    answer: (ctx) => ({
      explain: `Sleep is when most physical repair and memory consolidation happen. Short sleep is linked to slower reactions, poorer mood and motivation, higher injury risk and weaker immunity. Adults should get at least 7 hours a night${ctx.minor ? ", and teenagers 8–10 hours" : ""}. Many athletes feel and perform best at the upper end of that range.`,
      steps: [
        "Keep the same sleep and wake time every day, including weekends (within about an hour).",
        "Make the room dark, quiet and cool (around 16–19 °C / 60–67 °F).",
        "Stop caffeine about 8 hours before bed, and avoid large meals and alcohol late in the evening.",
        "Put screens away 30–60 minutes before bed; use a wind-down routine (reading, stretching, breathing).",
        "If you can't sleep after about 20 minutes, get up, do something calm in dim light, and return when sleepy.",
        "A 20–30 minute nap before mid-afternoon can help after a short night without hurting night sleep.",
      ],
      forYou: ctx.sleepToday ? [`You logged **${ctx.sleepToday} h** of sleep today${ctx.sleepToday < 7 ? " — below the 7 h minimum, so keep today's training easier and aim for an earlier night." : "."}`] : undefined,
      seekHelp: ["See a doctor if you snore loudly with pauses in breathing, are very sleepy in the day despite enough time in bed, or have had insomnia for more than about 3 months."],
      sources: ctx.minor ? [S.aasmTeens, S.aasmSleep] : [S.aasmSleep],
    }),
  },
  {
    id: "fatigue",
    name: "fatigue and overtraining",
    title: "Fatigue, low energy and overtraining",
    keywords: ["tired", "fatigue", "fatigued", "exhausted", "exhaustion", "no energy", "low energy", "drained", "overtrain", "overtraining", "burnout", "burned out", "burnt out", "lethargic", "sluggish"],
    answer: (ctx) => ({
      explain:
        "Feeling tired after hard training is normal and goes away with rest. Fatigue that lasts — performance dropping for weeks, heavy legs, poor sleep, low mood, frequent colds — usually means training load is outrunning recovery. If not corrected, this can lead to overreaching or overtraining syndrome. The common causes are too little sleep, too little food (especially carbs), big jumps in training, and life stress.",
      steps: [
        "Take 2–3 easy days: light movement only, no hard sessions.",
        "Check the basics: 7–9 h sleep, enough total food and carbs on training days, fluids.",
        "Lower training volume by about 30–50% for a week, then build back gradually.",
        "Keep logging fatigue and sleep each day — a trend that keeps rising is the signal to back off further.",
        "Plan a lighter week every 3–4 weeks.",
      ],
      forYou: ctx.fatigue !== undefined ? [`Your latest fatigue is **${ctx.fatigue}/10**${ctx.fatigue >= 7 ? " — high, so make today a rest or very easy day." : ctx.fatigue >= 5 ? " — moderate, so keep intensity controlled today." : " — low, so normal training is fine if you feel good."}`] : undefined,
      seekHelp: [
        "See a doctor if fatigue lasts more than 2–3 weeks despite rest, or comes with weight loss, fever, breathlessness, dizziness or very heavy periods — they can check for causes such as low iron, thyroid problems or infection.",
      ],
      sources: [S.overtraining, S.iocLoad, S.aasmSleep],
    }),
  },
  {
    id: "soreness",
    name: "muscle soreness",
    title: "Muscle soreness (DOMS)",
    keywords: ["sore", "soreness", "doms", "stiff", "stiffness", "achy", "muscle ache", "muscles hurt", "aching"],
    answer: (ctx) => ({
      explain:
        "Delayed-onset muscle soreness (DOMS) is the aching and stiffness that starts 12–24 hours after unfamiliar or harder exercise, especially lowering (eccentric) movements. It peaks around 24–72 hours and fades within a few days. It reflects temporary muscle damage and inflammation, not lactic acid, and it gets smaller as your body adapts.",
      steps: [
        "Keep moving with light exercise (walking, easy cycling, mobility) — it eases soreness better than full rest.",
        "Massage has the strongest evidence for reducing soreness; compression garments and cold-water immersion help a little.",
        "Eat enough protein and carbs, and sleep well.",
        "Train other muscle groups, or train the sore ones lightly, while it settles.",
        "Increase new exercises and volume gradually to reduce future soreness.",
      ],
      forYou: ctx.soreness !== undefined ? [`You logged soreness at **${ctx.soreness}/10** today${ctx.soreness >= 7 ? " — keep today's session light." : "."}`] : undefined,
      seekHelp: [
        "Get urgent care for extreme pain or swelling, weakness, or dark (cola-coloured) urine after hard exercise — signs of rhabdomyolysis.",
        "Sharp, localised pain, or pain that doesn't improve after a week, is more likely an injury than soreness.",
      ],
      sources: [S.dupuy],
    }),
  },
  {
    id: "acute-injury",
    name: "sprains, strains and new injuries",
    title: "A new sprain, strain or knock",
    keywords: ["sprain", "sprained", "strain", "strained", "pulled", "pull", "twisted", "rolled my ankle", "rolled ankle", "ankle", "tear", "torn", "bruise", "bruised", "swollen", "swelling", "injury", "injured", "hurt"],
    answer: () => ({
      explain:
        "Most sprains (ligaments) and strains (muscles or tendons) heal well with early protection followed by gradual loading. The current evidence-based approach is PEACE & LOVE. Early on, it replaces long rest and icing with protection and then movement as pain allows.",
      steps: [
        "**First 1–3 days (PEACE):** Protect it — reduce activities that hurt. Elevate it above the heart. Avoid anti-inflammatory medicines early on, as they may slow tissue healing (ask a pharmacist or doctor about pain relief). Compress with a bandage or wrap. Educate yourself — passive treatments matter less than active recovery.",
        "**After that (LOVE):** Load it gradually, guided by pain. Stay optimistic. Do pain-free cardio to keep blood flowing. Exercise to restore strength, mobility and balance.",
        "For an ankle sprain: a brace or tape plus balance and strengthening exercises cuts the risk of spraining it again.",
        "Return to sport once you have full range, near-normal strength and can hop, sprint and change direction without pain.",
      ],
      seekHelp: [
        "See a doctor or physio if you can't put weight on it or take 4 steps, there's tenderness right over a bone, a joint looks deformed, or it locks or gives way.",
        "Also get checked if it isn't clearly improving after about 1–2 weeks.",
      ],
      sources: [S.peaceLove, S.ankle],
    }),
  },
  {
    id: "knee",
    name: "knee pain",
    title: "Knee pain",
    keywords: ["knee", "knees", "kneecap", "patella", "patellar", "acl", "meniscus", "runner's knee", "jumper's knee"],
    answer: () => ({
      explain:
        "The most common sporty knee pain is patellofemoral pain: an ache around or behind the kneecap. It's worse with squatting, stairs, running downhill or long sitting. It usually comes from load rising faster than the knee and hip muscles can handle, not from damage. Pain after a twist, a pop, or rapid swelling is different and may be a ligament or meniscus injury.",
      steps: [
        "Cut back, for now, the activities that provoke it (deep squats, downhill running, jumping), but keep moving in pain-free ranges.",
        "Exercise therapy is the best-supported treatment: strengthen the hips (side-lying leg raises, glute bridges, crab walks) and knees (wall sits, step-ups, partial squats or leg press) 2–3 times a week for 6 weeks or more.",
        "Pain up to about 3/10 during exercises is acceptable if it settles by the next day.",
        "Build running or jumping back gradually; taping or foot orthoses can help in the short term.",
        "Check your squat form: knees tracking over the toes, controlled depth.",
      ],
      seekHelp: [
        "See a physio or doctor promptly if the knee swelled quickly after an injury, locks, gives way, you heard a pop, or you can't bear weight.",
        "Also see them if pain persists beyond 2–3 weeks of reduced load.",
      ],
      sources: [S.pfp, S.peaceLove],
    }),
  },
  {
    id: "back",
    name: "back pain",
    title: "Lower back pain",
    keywords: ["back pain", "lower back", "my back", "back hurts", "backache", "back ache", "lumbar", "spine", "sciatica", "disc", "slipped disc"],
    answer: () => ({
      explain:
        "Most lower back pain in active people is non-specific: muscles, joints and sensitised tissues rather than serious damage. It usually improves within a few weeks. Staying active speeds recovery. Bed rest slows it down.",
      steps: [
        "Keep moving: walk, and carry on with daily activities as pain allows.",
        "Temporarily reduce heavy or painful lifts, then reintroduce them with lighter weights and good bracing.",
        "Exercise programmes (strength, stretching, core work, yoga or Pilates) are the main recommended treatment.",
        "Heat can ease pain in the short term; ask a pharmacist or doctor about suitable pain relief.",
        "Stay positive — pain doesn't mean harm, and fear of movement tends to prolong it.",
      ],
      seekHelp: [
        "**Get emergency care** for numbness around the groin or buttocks, new problems controlling your bladder or bowels, or weakness in both legs.",
        "See a doctor for back pain after a fall or major impact, with fever or unexplained weight loss, pain that's worse at night, or pain lasting more than about 6 weeks.",
      ],
      sources: [S.niceBack],
    }),
  },
  {
    id: "overuse",
    name: "shin, tendon and overuse pain",
    title: "Shin, tendon and other overuse pain",
    keywords: ["shin", "shins", "shin splints", "splint", "tendon", "tendinitis", "tendinopathy", "tendonitis", "achilles", "plantar", "heel pain", "overuse", "stress fracture", "foot pain"],
    answer: () => ({
      explain:
        "Overuse injuries develop when training load (volume, intensity, new surfaces or shoes) rises faster than bones and tendons can adapt. Sudden spikes in weekly load are one of the clearest injury risk factors. Tendons respond best to the right amount of loading. Full rest makes them weaker.",
      steps: [
        "Reduce the aggravating load (often by 30–50%) rather than stopping completely; swap some running for cycling or swimming.",
        "For tendon pain (Achilles, patellar), do daily slow strength exercises such as calf raises or slow squats; mild discomfort that settles within 24 hours is acceptable.",
        "For shin pain, add calf and foot strengthening and build running back gradually on softer surfaces.",
        "Increase weekly training gradually and avoid big jumps from one week to the next.",
        "Check footwear mileage and changes in surface or terrain.",
      ],
      seekHelp: [
        "See a doctor if pain is in one spot on a bone, hurts at rest or at night, or you limp. These can be signs of a bone stress injury that needs imaging.",
        "Also see a physio if tendon pain hasn't improved after 4–6 weeks of load management.",
      ],
      sources: [S.iocLoad, S.gabbett],
    }),
  },
  {
    id: "concussion",
    name: "concussion and head knocks",
    title: "Concussion and head knocks",
    keywords: ["concussion", "concussed", "head injury", "hit my head", "head knock", "knocked out", "hit in the head", "head hit"],
    answer: () => ({
      explain:
        "A concussion is a brain injury caused by a blow to the head or body. Signs include headache, dizziness, confusion, nausea, sensitivity to light or noise, feeling foggy or emotional, and memory problems. You don't have to be knocked out to have one. The rule in sport is: **if in doubt, sit them out.**",
      steps: [
        "Stop playing immediately. Never return to play on the same day.",
        "Rest relatively for the first 24–48 hours: light daily activity and short walks are fine, but limit screens if they worsen symptoms.",
        "Then follow a graded return: light aerobic exercise, then sport-specific drills, then non-contact training, then full contact (after medical clearance), then games. Each stage needs to be symptom-free.",
        "Return to school or work before full return to sport.",
        "Don't drive, drink alcohol or train hard until cleared.",
      ],
      seekHelp: [
        "**Go to emergency care** for a worsening headache, repeated vomiting, a seizure, increasing confusion or drowsiness, weakness or numbness, slurred speech, neck pain, or any loss of consciousness.",
        "Everyone with a suspected concussion should be assessed by a doctor before returning to sport.",
      ],
      sources: [S.concussion],
    }),
  },
  {
    id: "heat",
    name: "training in the heat",
    title: "Training and competing in the heat",
    keywords: ["heat", "hot weather", "hot day", "humid", "humidity", "heatstroke", "heat stroke", "sunstroke", "heat exhaustion", "summer"],
    answer: () => ({
      explain:
        "Heat makes your heart work harder and reduces endurance performance. It also raises the risk of heat exhaustion and heat stroke. Your body adapts after about 1–2 weeks of regular training in the heat (heat acclimatisation): you sweat earlier, your heart rate drops and you feel better.",
      steps: [
        "Acclimatise over 1–2 weeks with daily 60–90 minute sessions in the heat, starting easier.",
        "Train in the cooler parts of the day, wear light clothing and seek shade.",
        "Start well hydrated, drink during exercise, and use sodium for long or very sweaty sessions.",
        "Use cooling: cold drinks or ice slushies before, and cold towels on the neck during breaks.",
        "Lower your pace or intensity on very hot days and be honest about how you feel.",
      ],
      seekHelp: [
        "**Heat stroke is an emergency:** confusion, collapse, strange behaviour or very high body temperature. Call emergency services and cool the person immediately (cold-water immersion if available).",
        "Heat exhaustion (dizziness, nausea, heavy sweating, weakness): stop, move to shade, cool down and drink. Get help if it doesn't improve within 30 minutes.",
      ],
      sources: [S.heat, S.acsmFluids],
    }),
  },
  {
    id: "warmup",
    name: "warm-ups, stretching and injury prevention",
    title: "Warming up, stretching and preventing injuries",
    keywords: ["warm up", "warmup", "warming up", "cool down", "cooldown", "stretch", "stretching", "mobility", "flexibility", "prevent injury", "injury prevention", "avoid injury"],
    answer: () => ({
      explain:
        "A structured warm-up raises muscle temperature, prepares your joints and nervous system, and lowers injury risk. In young footballers, the FIFA 11+ programme (running, strength, balance and jumping exercises) cut injuries by about a third. Strength training and sensible load progression are the other big injury-prevention tools.",
      steps: [
        "Warm up for 10–15 minutes: easy cardio, then dynamic mobility (leg swings, lunges with rotation), then activation (glute bridges, band work), then a few short sport-specific efforts that build in speed.",
        "Keep static stretching before explosive work brief (under about 60 seconds per muscle); longer stretching fits better after training or on separate days.",
        "Do strength and balance work 2–3 times a week, including hamstrings, hips, calves and core.",
        "Build training load gradually and plan recovery weeks.",
        "Cool down with 5–10 minutes of easy movement; it helps you transition but won't prevent soreness on its own.",
      ],
      sources: [S.fifa11, S.iocLoad, S.acsmFitness],
    }),
  },
  {
    id: "breathing",
    name: "breathing during exercise",
    title: "Breathing during exercise",
    keywords: ["breath", "breathe", "breathing", "inhale", "exhale", "out of breath", "breathless", "winded", "wheeze", "wheezing", "valsalva", "bracing"],
    answer: () => ({
      explain:
        "Breathing during exercise is mostly automatic, but technique matters in two places. In lifting, a short breath-hold with your core braced (a light Valsalva manoeuvre) stabilises the spine for heavy reps. It also raises blood pressure briefly, so it should be short. In running and cardio, rhythm and relaxed breathing help you settle into a pace. Feeling out of breath at hard efforts is normal. Wheezing, chest tightness or coughing after exercise is not, and may be exercise-induced bronchoconstriction (exercise asthma).",
      steps: [
        "**Lifting:** breathe in and brace before the hard part of the rep, then breathe out steadily as you push or just after the hardest point. For lighter, higher-rep sets, breathe out on the effort and in on the way down.",
        "Avoid long breath-holds over many reps, and skip heavy breath-holding if you have high blood pressure, heart or eye problems.",
        "**Running:** breathe through both nose and mouth, keep shoulders relaxed, and try a rhythm such as in for 2–3 steps and out for 2–3 steps on easy runs.",
        "If you can't speak in short sentences on an easy run, slow down — your easy pace is too fast.",
        "Practise slow belly breathing (in for 4, out for 6) after training or before competing to calm your heart rate.",
      ],
      seekHelp: [
        "**Get emergency help** for chest pain, severe breathlessness, fainting or breathlessness out of proportion to the effort.",
        "See a doctor for repeated wheezing, chest tightness or coughing during or after exercise — exercise-induced bronchoconstriction is common and treatable.",
      ],
      sources: [S.valsalva, S.eib],
    }),
  },
  {
    id: "weight-loss",
    name: "losing weight or body fat",
    title: "Losing weight or body fat while training",
    keywords: ["lose weight", "losing weight", "weight loss", "fat loss", "lose fat", "burn fat", "cut", "cutting", "deficit", "slim down", "lean out", "belly fat"],
    answer: (ctx) => ({
      explain:
        "Fat loss requires a sustained energy deficit: eating a little less than you burn. A moderate deficit preserves muscle, training quality and health far better than a crash diet. Combining it with strength training and higher protein protects muscle while you lose fat.",
      steps: [
        "Aim for a moderate deficit (often around 300–500 kcal/day), which typically gives about 0.25–0.5 kg (0.5–1 lb) of loss per week.",
        "Keep protein high (upper end of 1.6–2.0 g/kg or more) and strength train 2–3 times per week to protect muscle.",
        "Build meals around vegetables, lean protein, whole grains and fruit; limit sugary drinks, alcohol and ultra-processed snacks.",
        "Fuel hard sessions — put more of your carbs around training and cut back on rest days.",
        "Do 150–250+ minutes of activity per week; more activity helps keep weight off long term.",
        "Judge progress by weekly averages, not single weigh-ins.",
      ],
      forYou: [
        ...(ctx.macros ? [`Your current calorie target is about **${ctx.macros.calories} kcal/day**${ctx.goal === "lose" ? " (already set for your weight-loss goal)" : ""}.`] : []),
        ...(ctx.minor ? ["As you're under 18, focus on healthy habits and performance rather than restricting calories, and involve a parent, guardian or doctor before trying to lose weight."] : []),
      ],
      seekHelp: [
        "See a doctor or registered dietitian if you lose periods, keep getting injured or ill, feel exhausted, or find eating causes anxiety. These can be signs of under-fuelling (REDs) or disordered eating.",
      ],
      sources: [S.acsmWeightLoss, S.issnProtein, S.reds],
    }),
  },
  {
    id: "muscle-gain",
    name: "building muscle",
    title: "Building muscle",
    keywords: ["build muscle", "gain muscle", "muscle gain", "bulk", "bulking", "hypertrophy", "get bigger", "gain weight", "put on muscle", "mass"],
    answer: (ctx) => ({
      explain:
        "Muscle grows when it is challenged progressively and given enough protein, energy and sleep to adapt. Gains are fastest in the first year of consistent training and slow down after that. Consistency over months matters far more than any single programme or supplement.",
      steps: [
        "Train each muscle group about 2 times per week with exercises like squats, presses, rows, hinges and lunges.",
        "Use mostly 6–12 reps per set, taken close to failure (1–3 reps in reserve), building to about 10–20 hard sets per muscle per week over time.",
        "Progressive overload: add a little weight or reps when you hit the top of your rep range with good form.",
        "Eat a small calorie surplus (often about 250–500 kcal/day) and about 1.6–2.2 g/kg protein per day.",
        "Sleep 7–9 hours and take a lighter week every 4–8 weeks.",
      ],
      forYou: [
        ...(perKg(ctx, 1.6, 2.2) ? [`Protein for you: about **${perKg(ctx, 1.6, 2.2)} per day**.`] : []),
        ...(ctx.minor ? ["For under-18s, supervised strength training with good technique is safe and recommended; focus on form before load, and skip supplements."] : []),
      ],
      sources: [S.acsmResistance, S.morton, S.issnProtein, ...(ctx.minor ? [S.youth] : [])],
    }),
  },
  {
    id: "caffeine",
    name: "caffeine and energy drinks",
    title: "Caffeine, coffee and energy drinks",
    keywords: ["caffeine", "coffee", "energy drink", "energy drinks", "preworkout", "pre workout", "pre-workout", "red bull", "monster", "stimulant"],
    answer: (ctx) =>
      ctx.minor
        ? {
            explain:
              "Because you're under 18, Sport IQ doesn't recommend caffeine supplements, energy drinks or pre-workout products. Their stimulant doses aren't considered safe for young athletes, and they can disrupt sleep, raise heart rate and cause anxiety.",
            steps: [
              "For energy, focus on sleep (8–10 h for teens), regular meals and a carb-rich snack 1–2 hours before training.",
              "Water or milk are better drinks before and after training.",
              "If you often feel low on energy, talk to a parent, guardian or doctor.",
            ],
            sources: [S.aasmTeens, S.acsmNutrition],
          }
        : {
            explain:
              "Caffeine is one of the best-supported performance aids. It reduces perceived effort and improves endurance, and can help strength and power. Responses vary between people, and too much causes jitters, stomach upset, a racing heart and poor sleep.",
            steps: [
              "An effective dose is about 3–6 mg per kg of body weight about 60 minutes before exercise; lower doses (around 2 mg/kg) also work for many people.",
              "Try it in training first, never for the first time on competition day.",
              "Avoid it within about 8 hours of bedtime, as poor sleep cancels the benefit.",
              "Energy drinks and pre-workouts can contain very high or unclear doses plus other stimulants; check the label and choose third-party-tested products.",
              "Most healthy adults should stay under about 400 mg per day in total.",
            ],
            forYou: perKg(ctx, 3, 6, "mg") ? [`For your weight, 3–6 mg/kg is about **${perKg(ctx, 3, 6, "mg")}** (a cup of coffee is roughly 80–100 mg).`] : undefined,
            seekHelp: ["Avoid caffeine and check with a doctor if you're pregnant, have heart rhythm problems, high blood pressure or anxiety disorders."],
            sources: [S.issnCaffeine, S.iocSupplements],
          },
  },
  {
    id: "supplements",
    name: "creatine and supplements",
    title: "Creatine and other supplements",
    keywords: ["supplement", "supplements", "creatine", "vitamin", "vitamins", "multivitamin", "beta alanine", "bcaa", "omega 3", "fish oil", "iron", "vitamin d", "magnesium", "zinc"],
    answer: (ctx) =>
      ctx.minor
        ? {
            explain:
              "For under-18s, sports bodies advise a food-first approach. Performance supplements like creatine, pre-workouts and fat burners are not recommended. Growth, training and good meals deliver nearly all the benefit safely.",
            steps: [
              "Eat regular meals with protein, carbs, fruit and vegetables, and a snack around training.",
              "Get enough sleep (8–10 h).",
              "Only take vitamins or minerals (e.g. iron or vitamin D) if a doctor finds you need them.",
              "Talk to a parent, guardian or doctor before taking any supplement.",
            ],
            sources: [S.iocSupplements, S.youth],
          }
        : {
            explain:
              "Most supplements have little evidence behind them, and contamination with banned or harmful substances is a real risk. A few have good evidence for specific uses. Creatine monohydrate is the best supported for strength, power and repeated sprints, and is safe for healthy adults at normal doses. Vitamins and minerals only help if you're actually low.",
            steps: [
              "Creatine: 3–5 g per day, any time of day, every day. An optional loading phase of about 20 g/day (split into 4 doses) for 5–7 days saturates muscles faster. Expect a small water-weight gain of about 1–2 kg.",
              "Food first for protein, vitamins and minerals; use supplements to fill a specific gap.",
              "Vitamin D or iron: take only if a blood test shows you're low, and at the dose your doctor recommends.",
              "Choose third-party-tested products (e.g. Informed Sport, NSF Certified for Sport), especially if you're drug-tested.",
              "Be wary of anything promising fast fat loss or muscle gain.",
            ],
            seekHelp: ["Check with a doctor or pharmacist before starting supplements if you take medication, have kidney or liver problems, or are pregnant."],
            sources: [S.iocSupplements, S.issnCreatine],
          },
  },
  {
    id: "training-plan",
    name: "planning a workout",
    title: "Your training for today",
    keywords: ["workout", "work out", "training plan", "train today", "session", "routine", "program", "programme", "exercise today", "design my", "plan my", "schedule"],
    answer: (ctx) => {
      const high = (ctx.fatigue ?? 0) >= 7 || (ctx.sleepToday !== undefined && ctx.sleepToday < 6) || (ctx.soreness ?? 0) >= 7;
      const mid = !high && ((ctx.fatigue ?? 0) >= 5 || (ctx.soreness ?? 0) >= 5);
      return {
        explain:
          "A good session matches how recovered you are. Hard training on a tired body adds injury risk without much extra benefit, while an easy day when you're fresh wastes an opportunity. WHO guidelines for adults are 150–300 minutes of moderate (or 75–150 of vigorous) activity per week, plus strength training on 2 or more days.",
        steps: high
          ? [
              "Today: recovery only — 20–40 minutes of easy walking, cycling or swimming at a pace where you can chat.",
              "Add 10–15 minutes of mobility (hips, thoracic spine, ankles) and light core work.",
              "Prioritise food and an early night; reassess tomorrow.",
            ]
          : mid
            ? [
                "Today: moderate session — 10-minute warm-up, then 30–40 minutes of steady work at a controlled effort (for example a steady run, or strength at 2–3 reps short of failure).",
                "Skip maximal efforts and new exercises today.",
                "Finish with 5–10 minutes of easy movement and stretching.",
              ]
            : [
                "Today: a quality session — 10–15 minute warm-up, then your main work (intervals, a tempo run, or a strength session with 3–5 compound lifts for 3–4 sets each).",
                "Finish with a cool-down and some mobility.",
                "Follow a hard day with an easy day.",
              ],
        forYou: [
          ...(ctx.fatigue !== undefined ? [`Fatigue: **${ctx.fatigue}/10**.`] : []),
          ...(ctx.sleepToday !== undefined ? [`Sleep: **${ctx.sleepToday} h**.`] : []),
          ...(ctx.fatigue === undefined && ctx.sleepToday === undefined ? ["Log today's fatigue and sleep on the dashboard so this plan can match your recovery."] : []),
        ],
        sources: [S.whoActivity, S.acsmFitness, S.iocLoad],
      };
    },
  },
  {
    id: "running",
    name: "running and endurance",
    title: "Running and endurance training",
    keywords: ["run", "runs", "running", "runner", "jog", "jogging", "marathon", "half marathon", "5k", "10k", "endurance", "cardio", "pace", "mileage", "aerobic", "stamina"],
    answer: () => ({
      explain:
        "Endurance improves by doing most of your training at an easy, conversational effort, plus a smaller amount of harder work. The easy work builds the aerobic base. The harder sessions (tempo, intervals) raise your speed and lactate threshold. Most running injuries come from increasing distance or intensity too quickly.",
      steps: [
        "Keep most runs (often around 75–80%) easy — you should be able to speak in full sentences.",
        "Add 1–2 harder sessions per week, e.g. 4–6 × 3–5 minutes at a hard but controlled pace with equal easy recovery, or a 20-minute tempo run.",
        "Build weekly distance gradually and avoid big jumps from week to week; take a lighter week every 3–4 weeks.",
        "Strength train twice a week (calves, glutes, hamstrings, core) to make you more injury-resistant and economical.",
        "For runs longer than about 75–90 minutes, practise fuelling with 30–60 g of carbs per hour.",
      ],
      sources: [S.iocLoad, S.acsmFitness, S.acsmNutrition],
    }),
  },
  {
    id: "strength",
    name: "strength training and lifting",
    title: "Strength training and lifting technique",
    keywords: ["lift", "lifting", "weights", "weight training", "gym", "squat", "squats", "deadlift", "bench", "bench press", "reps", "sets", "strength", "push up", "pushup", "push-up", "pull up", "form"],
    answer: (ctx) => ({
      explain:
        "Strength training builds muscle, bone density and joint resilience, and lowers injury risk in almost every sport. Progress comes from gradually doing a bit more over time (progressive overload) with good technique. Form matters most when loads are heavy or you're tired.",
      steps: [
        "Train 2–3 days per week, covering a squat, a hinge (deadlift or hip thrust), a push, a pull and a carry or core move.",
        "For strength, use heavier sets of 3–6 reps; for muscle size, 6–12 reps; for muscular endurance, 12–20+ reps. Rest 2–3 minutes between heavy sets.",
        "Increase load or reps a little only when every rep looks the same as the first.",
        "Brace your core and breathe in before each heavy rep, then breathe out as you finish it.",
        "Warm up with lighter sets of the first lift, and stop a set when your technique breaks down.",
      ],
      forYou: ctx.minor ? ["Supervised strength training is safe and beneficial for under-18s; focus on technique and bodyweight or light loads first."] : undefined,
      seekHelp: ["Sharp pain, or pain that changes how you move, means stop that exercise and get it checked if it doesn't settle within a few days."],
      sources: [S.acsmResistance, S.acsmFitness, ...(ctx.minor ? [S.youth] : [])],
    }),
  },
  {
    id: "competition",
    name: "competitions and tapering",
    title: "Preparing for a competition",
    keywords: ["tournament", "competition", "compete", "race day", "match", "game day", "taper", "tapering", "event", "meet", "final", "finals", "championship"],
    answer: (ctx) => {
      const t = ctx.store.tournament;
      const plan = t?.name && t?.date ? tournamentPlan(t) : null;
      return {
        explain:
          "A taper reduces training before a competition so fatigue clears while fitness stays. A meta-analysis found the best results from about 2 weeks of tapering: training volume cut by roughly 40–60%, while intensity and session frequency are kept.",
        steps: plan
          ? [...plan.training, ...plan.nutrition, ...plan.recovery]
          : [
              "About 2 weeks out: cut volume by 40–60% but keep some short efforts at race or match intensity.",
              "Keep the same number of sessions so you don't feel flat.",
              "Last 1–3 days: load carbs (about 6–10 g/kg/day for endurance events) and reduce fibre and fat the day before.",
              "Event day: familiar carb-rich meal 3–4 hours before, a small snack about 60 minutes out, and nothing new.",
              "Afterwards: 48–72 hours of easy movement, protein and plenty of sleep.",
            ],
        forYou: plan
          ? [`**${t!.name}** is ${plan.daysOut < 0 ? `${Math.abs(plan.daysOut)} days ago` : plan.daysOut === 0 ? "today" : `in ${plan.daysOut} days`} — you're in the **${plan.label}** phase, so the steps above are for this stage.`]
          : ["Add your event in the Coach tab (Upcoming tournament) and I'll tailor this to the days remaining."],
        sources: [S.taper, S.acsmNutrition],
      };
    },
  },
  {
    id: "mental",
    name: "stress, nerves and motivation",
    title: "Stress, nerves and motivation",
    keywords: ["stress", "stressed", "anxiety", "anxious", "nervous", "nerves", "pressure", "confidence", "motivation", "motivated", "unmotivated", "mental", "mindset", "focus", "overwhelmed", "sad", "depressed", "low mood"],
    answer: () => ({
      explain:
        "Pre-competition nerves are normal and can even sharpen performance. Ongoing stress, low mood or anxiety, though, affect sleep, recovery, injury risk and enjoyment. Athletes experience mental health problems at least as often as everyone else, and getting help early works.",
      steps: [
        "Before competing: use a set routine, slow breathing (in for 4, out for 6 for a few minutes), and focus on what you control — your process, not the result.",
        "Reframe nerves as readiness: a faster heart rate means your body is preparing to perform.",
        "Protect sleep, eat regularly, and keep some activities and friendships outside your sport.",
        "For motivation dips, set small process goals for the week and track them; vary training to keep it fun.",
        "Talk to someone you trust — a coach, friend, family member or teammate.",
      ],
      seekHelp: [
        "See a doctor, psychologist or counsellor if low mood, anxiety, sleep problems or changes in eating last more than 2 weeks or affect daily life.",
        "**If you're thinking about harming yourself, contact emergency services or a crisis line right now** (in the US, call or text 988).",
      ],
      sources: [S.mentalHealth],
    }),
  },
  {
    id: "reds",
    name: "under-fuelling and missed periods",
    title: "Under-fuelling (REDs) and missed periods",
    keywords: ["period", "periods", "menstrual", "missed period", "no period", "amenorrhea", "underfuel", "under fuel", "under-fuelling", "not eating enough", "energy deficiency", "reds", "red s", "low energy availability"],
    answer: () => ({
      explain:
        "Relative Energy Deficiency in Sport (REDs) happens when you don't eat enough to cover both training and normal body functions. It can affect hormones (including missed or irregular periods), bone strength (stress fractures), immunity, mood, metabolism and performance. It can affect athletes of any sex, and it often happens unintentionally when training increases.",
      steps: [
        "Eat enough on training days, including carbs around sessions — don't train hard on very little food.",
        "Eat regular meals and snacks; avoid long gaps on heavy training days.",
        "Missed or irregular periods are not a normal side effect of training and are worth checking.",
        "Rebuilding energy intake usually reverses many effects, but bone recovery takes time, so act early.",
      ],
      seekHelp: [
        "See a doctor if you miss 3 or more periods in a row, have repeated stress fractures or injuries, or your performance keeps dropping despite training.",
        "A sports dietitian and, if eating feels stressful, a psychologist can help.",
      ],
      sources: [S.reds, S.acsmNutrition],
    }),
  },
  {
    id: "vegetarian",
    name: "vegetarian and vegan eating",
    title: "Vegetarian and vegan eating for athletes",
    keywords: ["vegan", "vegetarian", "plant based", "plant-based", "no meat", "meatless"],
    answer: (ctx) => ({
      explain:
        "Well-planned vegetarian and vegan diets are healthy and can fully support athletic training. The key nutrients to plan for are protein quality, vitamin B12, iron, zinc, calcium, vitamin D, iodine and omega-3 fats.",
      steps: [
        "Protein: include soy (tofu, tempeh, soy milk), legumes, seitan and, if vegetarian, eggs and dairy at every meal; aim for the upper end of your protein range.",
        "Vitamin B12: vegans need a supplement or fortified foods — there's no reliable plant source.",
        "Iron: eat beans, lentils, tofu and fortified cereals with vitamin C (citrus, peppers) to boost absorption; avoid tea or coffee with meals.",
        "Calcium and vitamin D: fortified plant milks and yogurts, tofu set with calcium, and sunlight or a supplement in winter.",
        "Omega-3: walnuts, flax, chia, and consider an algae-based DHA/EPA supplement.",
      ],
      forYou: perKg(ctx, 1.6, 2.0) ? [`Protein target for you: about **${perKg(ctx, 1.6, 2.0)} per day**.`] : undefined,
      seekHelp: ["Ask your doctor for a blood test (iron, B12, vitamin D) if you feel unusually tired or out of breath."],
      sources: [S.vegetarian, S.acsmNutrition],
    }),
  },
  {
    id: "activity",
    name: "how much exercise to do",
    title: "How much exercise you need",
    keywords: ["how much exercise", "how often", "how many days", "rest day", "rest days", "per week", "active enough", "physical activity", "steps", "step count"],
    answer: (ctx) => ({
      explain: ctx.minor
        ? "Young people (5–17) should average at least 60 minutes a day of moderate-to-vigorous activity, including vigorous activity and muscle- and bone-strengthening activities on at least 3 days a week."
        : "Adults should do 150–300 minutes of moderate activity, or 75–150 minutes of vigorous activity, per week, plus muscle-strengthening activities on 2 or more days. More than that brings extra benefit, and any activity is better than none. Athletes do much more, so rest days and lighter weeks become essential.",
      steps: [
        "Spread activity across the week rather than one long session.",
        "Plan at least 1 full rest or very easy day per week, and a lighter week every 3–4 weeks.",
        "Break up long periods of sitting with short walks.",
        "Build up gradually if you're increasing your training.",
      ],
      sources: [S.whoActivity, S.acsmFitness],
    }),
  },
];

/* ------------------------------------------------------------------ */
/* Matching                                                            */
/* ------------------------------------------------------------------ */

const normalize = (s: string) =>
  ` ${s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[’`]/g, "'")
    .replace(/[^a-z0-9'\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim()} `;

function editDistanceAtMostOne(a: string, b: string): boolean {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++;
      j++;
      continue;
    }
    if (++edits > 1) return false;
    if (a.length > b.length) i++;
    else if (b.length > a.length) j++;
    else {
      i++;
      j++;
    }
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
}

/** Points a keyword earns against the message: phrases count most, typos least. */
function keywordScore(keyword: string, text: string, tokens: string[]): number {
  const kw = normalize(keyword).trim();
  if (kw.includes(" ")) return text.includes(` ${kw}`) ? 3 : 0;
  for (const t of tokens) {
    if (t === kw) return 2;
    if (kw.length >= 4 && t.startsWith(kw)) return 2;
  }
  if (kw.length >= 5) {
    for (const t of tokens) if (t.length >= 5 && editDistanceAtMostOne(t, kw)) return 1;
  }
  return 0;
}

/**
 * Topics about a problem the user has (pain, injury, illness, environment). When one of
 * these matches, it leads, and general training topics are left out: "my knee aches when
 * squatting" is about the knee, not about squat programming.
 */
const PROBLEM_TOPICS = new Set(["mold", "acute-injury", "knee", "back", "overuse", "concussion", "heat", "soreness", "fatigue", "sleep", "reds", "mental", "breathing"]);

function scoreTopics(message: string): { topic: Topic; score: number }[] {
  const text = normalize(message);
  const tokens = text.trim().split(" ").filter(Boolean);
  return TOPICS.map((topic) => {
    const raw = topic.keywords.reduce((sum, k) => sum + keywordScore(k, text, tokens), 0);
    return { topic, score: PROBLEM_TOPICS.has(topic.id) ? raw * 1.5 : raw };
  })
    .filter((r) => r.score >= 2)
    .sort((a, b) => b.score - a.score);
}

/** The topic ids a message would be answered with (for tests). */
export function matchOfflineTopics(message: string): string[] {
  const ranked = scoreTopics(message);
  if (!ranked.length) return [];
  const top = ranked[0];
  const leadIsProblem = PROBLEM_TOPICS.has(top.topic.id);
  const second = ranked
    .slice(1)
    .find((r) => r.score >= top.score * 0.6 && (!leadIsProblem || PROBLEM_TOPICS.has(r.topic.id)));
  return [top.topic.id, ...(second ? [second.topic.id] : [])];
}

const RED_FLAG = /chest pain|chest tight|faint|fainted|pass(ed)? out|collapse|can'?t breathe|short(ness)? of breath|numb|tingl|slurred|seizure|can'?t (bear|put) weight|severe pain|coughing (up )?blood|vomiting blood/i;
const CRISIS = /suicid|kill myself|end my life|self[- ]?harm|hurt myself|want to die/i;
const GREETING = /^\s*(hi|hello|hey|yo|good (morning|afternoon|evening)|thanks|thank you|thx|ok|okay)\b[\s!.?]*$/i;

/* ------------------------------------------------------------------ */
/* Reply                                                               */
/* ------------------------------------------------------------------ */

function renderAnswer(topic: Topic, ctx: Ctx): { text: string; sources: string[] } {
  const a = topic.answer(ctx);
  const parts = [`## ${topic.title}`, a.explain, `**What to do**\n${a.steps.map((s) => `- ${s}`).join("\n")}`];
  if (a.forYou?.length) parts.push(`**For you**\n${a.forYou.map((s) => `- ${s}`).join("\n")}`);
  if (a.seekHelp?.length) parts.push(`**When to see a professional**\n${a.seekHelp.map((s) => `- ${s}`).join("\n")}`);
  return { text: parts.join("\n\n"), sources: a.sources };
}

function noteFor(reason: OfflineReason): string {
  return reason === "offline"
    ? "_You're offline, so this answer comes from Sport IQ's built-in coach. Reconnect for a fully personalised AI answer._"
    : "_The AI coach isn't available right now, so this answer comes from Sport IQ's built-in coach._";
}

/** Returns a complete answer for the user's message from built-in, source-cited guidance. */
export function offlineCoachReply(message: string, store: Store, reason: OfflineReason = "unavailable"): string {
  const ctx = buildCtx(store);
  const text = message.trim();
  const out: string[] = [];

  if (CRISIS.test(text)) {
    out.push(
      "## You don't have to deal with this alone\nIf you're thinking about harming yourself or ending your life, please contact your local emergency number or a crisis line right now — in the US, call or text **988** (Suicide & Crisis Lifeline). Talking to someone you trust, or a doctor, also helps.",
    );
  }
  if (RED_FLAG.test(text)) {
    out.push(
      "## Please get medical help first\nWhat you describe can be a warning sign. Stop exercising and contact a doctor or emergency services now if you have chest pain or tightness, fainting, severe breathlessness, numbness or tingling, slurred speech, a seizure, or an injury you can't put weight on.",
    );
  }

  // A crisis message gets crisis support and mental-health guidance only.
  const ids = CRISIS.test(text) ? ["mental"] : matchOfflineTopics(text);
  const sources: string[] = [];

  if (ids.length) {
    for (const id of ids) {
      const topic = TOPICS.find((t) => t.id === id)!;
      const rendered = renderAnswer(topic, ctx);
      out.push(rendered.text);
      for (const s of rendered.sources) if (!sources.includes(s)) sources.push(s);
    }
  } else if (GREETING.test(text)) {
    out.push(
      "Hi! I can help with training, nutrition, recovery and injuries. Ask me something like *“What should I eat to hit my macros?”*, *“My knee hurts when I squat”* or *“How do I prepare for my tournament?”*.",
    );
  } else if (!out.length) {
    const list = TOPICS.map((t) => t.name).join(", ");
    out.push(
      `## I don't have built-in guidance on that yet\nI couldn't match your question to a topic I can answer reliably without the AI coach, and I'd rather not guess. Try rephrasing with the main subject (for example *“mold in my room”*, *“sore legs after running”* or *“protein after training”*).\n\n**Topics I can explain right now:** ${list}.`,
    );
  }

  if (sources.length) out.push(`**Sources**\n${sources.map((s) => `- ${s}`).join("\n")}`);
  out.push("This is general wellness guidance, not a medical diagnosis.");
  out.push(noteFor(reason));
  return out.join("\n\n");
}

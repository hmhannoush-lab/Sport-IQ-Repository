import { useStore } from "@/lib/store";
import { isUnderage } from "@/lib/ageSafety";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dna, Brain, Pill, Zap, Target, TrendingUp, Users, Leaf, Award, Heart } from "lucide-react";

interface FeatureCategory {
  title: string;
  description: string;
  icon: React.ReactNode;
  features: Array<{
    name: string;
    description: string;
    tabId: string;
  }>;
  color: string;
}

const categories: FeatureCategory[] = [
  {
    title: "AI & Personalization",
    description: "Genetics-powered coaching & recommendations",
    icon: <Dna className="h-6 w-6" />,
    color: "from-purple-500/10 to-purple-600/10",
    features: [
      {
        name: "Genetic Profile",
        description: "ACTN3, VO2max, metabolic type personalization",
        tabId: "genetic",
      },
      {
        name: "AI Post-Workout Debrief",
        description: "Auto-generated insights after every workout",
        tabId: "debrief",
      },
      {
        name: "Goal→Workout Mapper",
        description: "AI generates training plans from your goals",
        tabId: "goal-workouts",
      },
      {
        name: "Recovery Prescription",
        description: "Sport-specific recovery protocols",
        tabId: "recovery",
      },
    ],
  },
  {
    title: "Mental & Sleep",
    description: "Cognitive performance & recovery tracking",
    icon: <Brain className="h-6 w-6" />,
    color: "from-blue-500/10 to-blue-600/10",
    features: [
      {
        name: "Mental Performance",
        description: "Track cognitive load, stress & focus quality",
        tabId: "mental",
      },
      {
        name: "Sleep Quality",
        description: "Sleep scoring with dream analysis",
        tabId: "sleep",
      },
      {
        name: "Fatigue Predictor",
        description: "2-4 week advance overtraining warnings",
        tabId: "fatigue-pred",
      },
    ],
  },
  {
    title: "Nutrition & Supplements",
    description: "Science-based nutrition optimization",
    icon: <Pill className="h-6 w-6" />,
    color: "from-green-500/10 to-green-600/10",
    features: [
      {
        name: "Supplement Interactions",
        description: "Critical interaction alerts & safe stacking",
        tabId: "supplements",
      },
      {
        name: "Micronutrient Timing",
        description: "When to take supplements for max benefits",
        tabId: "micronutrients",
      },
      {
        name: "Food→Performance",
        description: "Correlate foods with workout performance",
        tabId: "nutrition",
      },
    ],
  },
  {
    title: "Biomechanics & Injury",
    description: "Form analysis & injury prevention",
    icon: <Zap className="h-6 w-6" />,
    color: "from-orange-500/10 to-orange-600/10",
    features: [
      {
        name: "Video Form Analyzer",
        description: "AI pose estimation with coaching cues",
        tabId: "video-form",
      },
      {
        name: "Injury Risk Prediction",
        description: "Predictive alerts 2-4 weeks in advance",
        tabId: "injury-risk",
      },
      {
        name: "Audio Coaching",
        description: "Real-time voice feedback during workouts",
        tabId: "audio-coaching",
      },
    ],
  },
  {
    title: "Sport-Specific Intelligence",
    description: "Optimize training per sport",
    icon: <Target className="h-6 w-6" />,
    color: "from-red-500/10 to-red-600/10",
    features: [
      {
        name: "Skill Progression",
        description: "Track sport-specific skills with AI trajectory",
        tabId: "skills",
      },
      {
        name: "HR Zones by Sport",
        description: "Personalized heart rate zones per sport",
        tabId: "hr-zones",
      },
      {
        name: "Pacing Strategies",
        description: "Optimal pace splits for endurance events",
        tabId: "pacing",
      },
      {
        name: "Team Lineups",
        description: "Win probability & team chemistry optimizer",
        tabId: "team-lineup",
      },
      {
        name: "Weather Impact",
        description: "Find YOUR ideal PR conditions",
        tabId: "weather",
      },
      {
        name: "Talent ID",
        description: "Genetic potential for new sports",
        tabId: "talent-id",
      },
    ],
  },
  {
    title: "Social & Competition",
    description: "Connect with athletes & compete",
    icon: <Users className="h-6 w-6" />,
    color: "from-cyan-500/10 to-cyan-600/10",
    features: [
      {
        name: "Live Competition",
        description: "Real-time friend workouts leaderboard",
        tabId: "live-competition",
      },
      {
        name: "Scouting Reports",
        description: "AI opponent analysis & game plans",
        tabId: "scouting",
      },
      {
        name: "Local Athletes",
        description: "Find training partners nearby",
        tabId: "local-athletes",
      },
      {
        name: "Achievements",
        description: "Verified, shareable accomplishments",
        tabId: "achievements",
      },
    ],
  },
  {
    title: "Advanced Analytics",
    description: "Predictions & insights",
    icon: <TrendingUp className="h-6 w-6" />,
    color: "from-indigo-500/10 to-indigo-600/10",
    features: [
      {
        name: "Tournament Predictions",
        description: "Win probability & bracket analysis",
        tabId: "tournament",
      },
      {
        name: "Scholarships",
        description: "Find scholarships you qualify for",
        tabId: "scholarships",
      },
      {
        name: "Carbon Score",
        description: "Track environmental impact",
        tabId: "carbon",
      },
    ],
  },
];

export const FeaturesHub = () => {
  const { store } = useStore();
  const minor = isUnderage(store.profile?.age);
  // Supplement-and-drug interaction tools are adult-only.
  const visibleFeatures = (features: FeatureCategory["features"]) =>
    minor ? features.filter((f) => f.name !== "Supplement Interactions") : features;
  return (
    <div className="space-y-8 animate-fade-up">
      <div>
        <h2 className="font-display text-4xl sm:text-5xl text-foreground mb-2 tracking-tight">
          Explore <span className="text-gradient-sage italic">28 Features</span>
        </h2>
        <p className="text-muted-foreground">The world's most complete athlete intelligence platform</p>
      </div>

      <div className="space-y-6">
        {categories.map((category, idx) => (
          <Card key={idx} className={`bg-gradient-to-br ${category.color} border-border/50 overflow-hidden`}>
            <div className="p-6 space-y-4">
              {/* Category Header */}
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3 flex-1">
                  <div className="p-2 bg-background/80 rounded-lg">{category.icon}</div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-lg">{category.title}</h3>
                    <p className="text-sm text-muted-foreground">{category.description}</p>
                  </div>
                </div>
                <Badge variant="outline" className="text-xs">
                  {category.features.length} features
                </Badge>
              </div>

              {/* Features Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                {visibleFeatures(category.features).map((feature, fidx) => (
                  <button
                    key={fidx}
                    className="p-3 bg-background/60 hover:bg-background/80 rounded-lg border border-border/50 hover:border-primary/50 transition-all cursor-pointer group text-left w-full active:scale-95"
                    onClick={() => {
                      window.dispatchEvent(
                        new CustomEvent("sport-iq:goto-tab", {
                          detail: { tab: feature.tabId },
                        })
                      );
                    }}
                  >
                    <p className="font-medium text-sm group-hover:text-primary transition-colors">{feature.name}</p>
                    <p className="text-xs text-muted-foreground mt-1">{feature.description}</p>
                  </button>
                ))}
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Stats Section */}
      <Card className="bg-gradient-to-br from-primary/5 to-accent/5 border-primary/20 p-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
          <div>
            <p className="text-3xl font-bold text-primary">28</p>
            <p className="text-xs text-muted-foreground">Features</p>
          </div>
          <div>
            <p className="text-3xl font-bold text-primary">7</p>
            <p className="text-xs text-muted-foreground">Categories</p>
          </div>
          <div>
            <p className="text-3xl font-bold text-primary">∞</p>
            <p className="text-xs text-muted-foreground">Possibilities</p>
          </div>
          <div>
            <p className="text-3xl font-bold text-primary">1</p>
            <p className="text-xs text-muted-foreground">Platform</p>
          </div>
        </div>
      </Card>
    </div>
  );
};

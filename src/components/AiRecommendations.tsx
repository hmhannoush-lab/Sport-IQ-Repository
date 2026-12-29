import { useCallback, useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { useStore, localDateKey } from "@/lib/store";
import { buildContext, requestCoachText } from "@/lib/coachContext";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Sparkles, Loader2, RefreshCw } from "lucide-react";

/** Dispatched by LogToday after numbers are saved. detail.metrics holds today's full set of values. */
export const METRICS_SAVED_EVENT = "sport-iq:metrics-saved";

const CACHE_KEY = "vital.ai-recs.v2";

type Cached = { date: string; text: string };

const readCache = (): Cached | null => {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    return raw ? (JSON.parse(raw) as Cached) : null;
  } catch {
    return null;
  }
};

const writeCache = (c: Cached) => {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(c));
  } catch {
    /* storage full or blocked: the recommendation still shows for this visit */
  }
};

type Status = "idle" | "loading" | "error" | "unconfigured";

/** AI recommendations for today, generated each time the user saves their numbers. */
export const AiRecommendations = () => {
  const { store } = useStore();
  const storeRef = useRef(store);
  useEffect(() => {
    storeRef.current = store;
  }, [store]);

  const today = localDateKey(new Date());
  const [text, setText] = useState<string | null>(() => {
    const c = readCache();
    return c && c.date === today ? c.text : null;
  });
  const [status, setStatus] = useState<Status>("idle");

  const generate = useCallback(async (metrics: Record<string, unknown>) => {
    const date = localDateKey(new Date());
    const lines = Object.entries(metrics)
      .filter(([k, v]) => k !== "date" && v !== undefined && v !== null && v !== "")
      .map(([k, v]) => `- ${k}: ${Array.isArray(v) ? v.join(", ") : String(v)}`);
    if (lines.length === 0) return;

    const prompt =
      `Today is ${date}. The user just saved these numbers for today:\n${lines.join("\n")}\n\n` +
      `Give exactly 3 short, specific recommendations for the rest of today (training, fuel, recovery). ` +
      `Put each one on its own line starting with "- ". Base them only on the numbers above and the USER CONTEXT. ` +
      `Ground every recommendation in trusted sources only: peer-reviewed research or official guidance from bodies such as ` +
      `ACSM, NSCA, British Journal of Sports Medicine, Sports Medicine, IOC, WHO, AND/Dietary Guidelines for Americans. ` +
      `Do not cite blogs, influencers, supplement brands, forums or news. ` +
      `After the 3 recommendations, add a "Sources" heading with 1–3 real references ("Author et al., Year — Journal/Body"). ` +
      `Never invent DOIs, links or quotes; if unsure of a paper, cite the issuing body's guideline. ` +
      `If an important number is missing, name it and say what to log, instead of guessing. Keep the main recommendations under 120 words, excluding Sources.`;

    setStatus("loading");
    try {
      const reply = (await requestCoachText([{ role: "user", content: prompt }], buildContext(storeRef.current))).trim();
      if (!reply) throw new Error("empty-reply");
      setText(reply);
      writeCache({ date, text: reply });
      setStatus("idle");
    } catch (e) {
      setStatus(e instanceof Error && e.message === "not-configured" ? "unconfigured" : "error");
    }
  }, []);

  useEffect(() => {
    const onSaved = (e: Event) => {
      const detail = (e as CustomEvent<{ metrics?: Record<string, unknown> }>).detail;
      if (detail?.metrics) void generate(detail.metrics);
    };
    window.addEventListener(METRICS_SAVED_EVENT, onSaved);
    return () => window.removeEventListener(METRICS_SAVED_EVENT, onSaved);
  }, [generate]);

  const refresh = () => {
    const todays = storeRef.current.metrics[today] ?? {};
    void generate({ ...todays });
  };

  return (
    <Card className="p-5 sm:p-6 border-border/40 shadow-card rounded-3xl bg-card/80">
      <div className="flex items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-primary" aria-hidden />
          <h3 className="font-display text-lg">Recommendations for today</h3>
        </div>
        {status !== "loading" && status !== "unconfigured" && text && (
          <Button variant="ghost" size="sm" onClick={refresh} aria-label="Refresh recommendations">
            <RefreshCw className="h-4 w-4" />
          </Button>
        )}
      </div>

      {status === "loading" && (
        <p className="text-sm text-muted-foreground flex items-center gap-2">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Generating from today's numbers…
        </p>
      )}

      {status === "unconfigured" && (
        <p className="text-sm text-muted-foreground">The AI coach isn't set up in this build yet, so recommendations can't be generated.</p>
      )}

      {status === "error" && (
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">Couldn't generate recommendations. Check your connection, then try again.</p>
          <Button size="sm" variant="outline" onClick={refresh}>Try again</Button>
        </div>
      )}

      {status === "idle" && text && (
        <div className="text-sm text-foreground/90 leading-relaxed [&_ul]:list-disc [&_ul]:pl-5 [&_li]:mb-1">
          <ReactMarkdown>{text}</ReactMarkdown>
        </div>
      )}

      {status === "idle" && !text && (
        <p className="text-sm text-muted-foreground">Save today's numbers and your recommendations appear here.</p>
      )}
    </Card>
  );
};

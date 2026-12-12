import { useStore } from "@/lib/store";
import { Card } from "@/components/ui/card";
import { Leaf, TrendingDown } from "lucide-react";

export const CarbonScoreTracker = () => {
  const { store } = useStore();
  // Copy before sorting so the store's array is not mutated.
  const scores = [...store.carbonScores].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  // Month keys are built from local year/month. Avoid Date#setMonth (Mar 31 minus
  // one month overflows into March) and toISOString (UTC, can shift the month).
  const now = new Date();
  const monthKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  const firstOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const firstOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1); // handles January -> December
  const thisKey = monthKey(firstOfThisMonth);
  const lastKey = monthKey(firstOfLastMonth);

  const thisMonth = scores.filter((s) => s.date.startsWith(thisKey));
  const lastMonth = scores.filter((s) => s.date.startsWith(lastKey));

  const totalThisMonth = thisMonth.reduce((sum, s) => sum + (s.co2Kg || 0), 0);
  const totalLastMonth = lastMonth.reduce((sum, s) => sum + (s.co2Kg || 0), 0);
  const improvementPct = totalLastMonth > 0 ? ((totalLastMonth - totalThisMonth) / totalLastMonth) * 100 : 0;
  const improvement = improvementPct.toFixed(1);

  return (
    <Card className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Leaf className="h-5 w-5 text-green-600" />
          <h3 className="font-semibold">Carbon Footprint</h3>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="p-3 bg-green-50 dark:bg-green-950/20 rounded-lg">
          <p className="text-xs text-green-600 dark:text-green-400">This Month</p>
          <p className="text-2xl font-bold">{totalThisMonth.toFixed(1)}kg</p>
        </div>
        <div className="p-3 bg-blue-50 dark:bg-blue-950/20 rounded-lg">
          <p className="text-xs text-blue-600 dark:text-blue-400">Last Month</p>
          <p className="text-2xl font-bold">{totalLastMonth.toFixed(1)}kg</p>
        </div>
      </div>

      {improvementPct > 0 && (
        <div className="p-3 bg-green-100 dark:bg-green-950/40 rounded-lg flex items-center gap-2">
          <TrendingDown className="h-4 w-4 text-green-600" />
          <span className="text-sm text-green-700 dark:text-green-300">{improvement}% reduction this month</span>
        </div>
      )}

      <p className="text-xs text-muted-foreground">Track your environmental impact of training.</p>
    </Card>
  );
};

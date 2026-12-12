import { useStore } from "@/lib/store";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlertCircle, Pill } from "lucide-react";

export const SupplementInteractionChecker = () => {
  const { store } = useStore();
  const { supplements, medications, supplementInteractions } = store;

  const allIds = new Set([
    ...supplements.map((s) => s.id),
    ...medications.map((m) => m.id),
  ]);

  const risks = supplementInteractions.filter(
    (inter) => allIds.has(inter.id1) && allIds.has(inter.id2)
  );

  const criticalRisks = risks.filter((r) => r.riskLevel === "critical");
  const highRisks = risks.filter((r) => r.riskLevel === "high");

  return (
    <Card className="p-6 space-y-4">
      <div className="flex items-center gap-2">
        <Pill className="h-5 w-5" />
        <h3 className="font-semibold">Supplement Interactions</h3>
      </div>

      {criticalRisks.length > 0 && (
        <div className="bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800 rounded-lg p-4 space-y-2">
          <div className="flex items-center gap-2 text-red-700 dark:text-red-400">
            <AlertCircle className="h-4 w-4" />
            <p className="font-semibold text-sm">Critical Interactions</p>
          </div>
          {criticalRisks.map((risk) => (
            <div key={`${risk.id1}-${risk.id2}`} className="text-xs text-red-600 dark:text-red-300">
              <p className="font-medium">{risk.description}</p>
              {risk.mitigation && <p className="text-red-500 dark:text-red-400">Mitigation: {risk.mitigation}</p>}
            </div>
          ))}
        </div>
      )}

      {highRisks.length > 0 && (
        <div className="bg-yellow-50 dark:bg-yellow-950/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4 space-y-2">
          <p className="font-semibold text-sm text-yellow-700 dark:text-yellow-400">High Risk Interactions</p>
          {highRisks.map((risk) => (
            <div key={`${risk.id1}-${risk.id2}`} className="text-xs text-yellow-600 dark:text-yellow-300">
              {risk.description}
            </div>
          ))}
        </div>
      )}

      {risks.length === 0 && (
        <p className="text-sm text-muted-foreground">No problematic interactions detected.</p>
      )}

      <div className="text-xs text-muted-foreground pt-4 border-t border-border">
        You're currently taking {supplements.length} supplement(s) and {medications.length} medication(s).
      </div>
    </Card>
  );
};

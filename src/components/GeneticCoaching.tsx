import { useStore } from "@/lib/store";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dna, Plus } from "lucide-react";
import { useState } from "react";

export const GeneticCoaching = () => {
  const { store, setGeneticProfile } = useStore();
  const [isEditing, setIsEditing] = useState(false);
  const genetic = store.geneticProfile;

  if (!genetic && !isEditing) {
    return (
      <Card className="p-6 border-dashed">
        <div className="text-center space-y-3">
          <Dna className="h-8 w-8 mx-auto text-muted-foreground" />
          <p className="text-sm text-muted-foreground">No genetic profile added yet</p>
          <Button size="sm" onClick={() => setIsEditing(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Add Genetic Profile
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Dna className="h-5 w-5" />
          <h3 className="font-semibold">Genetic Profile</h3>
        </div>
        <Button variant="outline" size="sm" onClick={() => setIsEditing(!isEditing)}>
          {isEditing ? "Done" : "Edit"}
        </Button>
      </div>

      {genetic && (
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-muted-foreground">ACTN3 Genotype</p>
            <p className="font-semibold">{genetic.actn3Genotype || "—"}</p>
          </div>
          <div>
            <p className="text-muted-foreground">VO2Max Potential</p>
            <p className="font-semibold capitalize">{genetic.vo2maxPotential || "—"}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Muscle Type</p>
            <p className="font-semibold capitalize">{genetic.muscleCompositionTendency || "—"}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Caffeine Sensitivity</p>
            <p className="font-semibold capitalize">{genetic.caffeineSensitivity || "—"}</p>
          </div>
        </div>
      )}

      {isEditing && (
        <div className="space-y-3 p-4 bg-muted/50 rounded-lg">
          <p className="text-xs text-muted-foreground">
            Genetic profile helps personalize training plans, nutrition, and supplement recommendations.
          </p>
          <Button size="sm" className="w-full" onClick={() => setIsEditing(false)}>
            Manage Genetic Data
          </Button>
        </div>
      )}
    </Card>
  );
};

import { useStore } from "@/lib/store";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Target, Plus } from "lucide-react";
import { useState } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";

export const SkillProgressionTracker = () => {
  const { store, addSkill, addSkillEntry } = useStore();
  const [sportFilter, setSportFilter] = useState<string | null>(null);
  const [showNew, setShowNew] = useState(false);
  const [newSkill, setNewSkill] = useState({ name: "", sport: "", category: "" });
  const [newValue, setNewValue] = useState(50);

  const sports = Array.from(new Set(store.skills.map((s) => s.sportId)));
  const filtered = sportFilter ? store.skills.filter((s) => s.sportId === sportFilter) : store.skills;

  return (
    <Card className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Target className="h-5 w-5" />
          <h3 className="font-semibold">Skills</h3>
        </div>
        <Button size="sm" onClick={() => setShowNew(!showNew)}>
          <Plus className="h-4 w-4 mr-2" />
          Add Skill
        </Button>
      </div>

      {showNew && (
        <div className="p-4 bg-muted/50 rounded-lg space-y-3 border border-border">
          <Input
            placeholder="Skill name (e.g., 3-Point Shooting %)"
            value={newSkill.name}
            onChange={(e) => setNewSkill({ ...newSkill, name: e.target.value })}
          />
          <Input
            placeholder="Sport"
            value={newSkill.sport}
            onChange={(e) => setNewSkill({ ...newSkill, sport: e.target.value })}
          />
          <Input
            placeholder="Category (e.g., Accuracy)"
            value={newSkill.category}
            onChange={(e) => setNewSkill({ ...newSkill, category: e.target.value })}
          />
          <Button
            size="sm"
            onClick={() => {
              if (newSkill.name && newSkill.sport) {
                addSkill({
                  name: newSkill.name.trim(),
                  sportId: newSkill.sport.trim(),
                  category: newSkill.category.trim(),
                });
                setNewSkill({ name: "", sport: "", category: "" });
                setShowNew(false);
              }
            }}
          >
            Create Skill
          </Button>
        </div>
      )}

      {sports.length > 0 && (
        <Select value={sportFilter || "all"} onValueChange={(v) => setSportFilter(v === "all" ? null : v)}>
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Filter by sport" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Sports</SelectItem>
            {sports.map((s) => (
              <SelectItem key={s} value={s}>
                {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      <div className="space-y-3">
        {filtered.length === 0 ? (
          <p className="text-sm text-muted-foreground">No skills tracked yet. Create one to get started!</p>
        ) : (
          filtered.map((skill) => (
            <div key={skill.id} className="p-3 border border-border rounded-lg space-y-2">
              <div className="flex justify-between items-start">
                <div>
                  <p className="font-medium text-sm">{skill.name}</p>
                  <p className="text-xs text-muted-foreground">{skill.category}</p>
                </div>
                <span className="text-xs bg-primary/10 text-primary px-2 py-1 rounded">{skill.entries.length} entries</span>
              </div>
              {skill.entries.length > 0 && (
                <p className="text-xs text-muted-foreground">
                  Latest: {skill.entries[0].value}% ({skill.entries[0].date})
                </p>
              )}
            </div>
          ))
        )}
      </div>
    </Card>
  );
};

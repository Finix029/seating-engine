import { useState } from "react";
import { Settings2, ToggleLeft, ToggleRight, Info } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import type { SeatingRule } from "@/types";

// Demo rules
const defaultRules: SeatingRule[] = [
  {
    id: "1",
    name: "Prevent Same Department Adjacency",
    description: "Students from the same department will not be seated adjacent to each other (left, right, front, back)",
    enabled: true,
    type: "department_adjacency",
  },
  {
    id: "2",
    name: "Prevent Same Subject Proximity",
    description: "Students with the same subject will be distributed across the hall to minimize proximity",
    enabled: true,
    type: "subject_proximity",
  },
  {
    id: "3",
    name: "Randomized Seating Order",
    description: "Shuffle student order before allocation to prevent predictable patterns",
    enabled: false,
    type: "randomization",
  },
];

export default function Rules() {
  const [rules, setRules] = useState<SeatingRule[]>(defaultRules);

  const toggleRule = (ruleId: string) => {
    setRules((prev) =>
      prev.map((rule) =>
        rule.id === ruleId ? { ...rule, enabled: !rule.enabled } : rule
      )
    );
  };

  const enabledCount = rules.filter((r) => r.enabled).length;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">Seating Rules</h1>
        <p className="text-muted-foreground">
          Configure rules to optimize seating and prevent malpractice
        </p>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="border-2">
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-foreground">{rules.length}</div>
            <p className="text-sm text-muted-foreground">Total Rules</p>
          </CardContent>
        </Card>
        <Card className="border-2">
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-primary">{enabledCount}</div>
            <p className="text-sm text-muted-foreground">Active Rules</p>
          </CardContent>
        </Card>
        <Card className="border-2">
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-muted-foreground">{rules.length - enabledCount}</div>
            <p className="text-sm text-muted-foreground">Disabled Rules</p>
          </CardContent>
        </Card>
      </div>

      {/* Rules Info */}
      <Card className="border-2 border-primary/20 bg-primary/5">
        <CardContent className="flex items-start gap-3 p-4">
          <Info className="mt-0.5 h-5 w-5 text-primary" />
          <div>
            <p className="font-medium text-foreground">About Seating Rules</p>
            <p className="text-sm text-muted-foreground">
              These rules are applied during automatic seat allocation. Enable rules to minimize 
              malpractice and ensure fair seating distribution. Disabled rules will be ignored 
              during allocation.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Rules List */}
      <div className="space-y-4">
        {rules.map((rule) => (
          <Card 
            key={rule.id} 
            className={`border-2 transition-colors ${
              rule.enabled ? "border-primary/20" : "border-border"
            }`}
          >
            <CardHeader className="flex flex-row items-start justify-between">
              <div className="flex items-start gap-4">
                <div className={`mt-1 flex h-10 w-10 items-center justify-center rounded-lg ${
                  rule.enabled ? "bg-primary/10" : "bg-muted"
                }`}>
                  <Settings2 className={`h-5 w-5 ${
                    rule.enabled ? "text-primary" : "text-muted-foreground"
                  }`} />
                </div>
                <div>
                  <CardTitle className="text-lg">{rule.name}</CardTitle>
                  <CardDescription className="mt-1">
                    {rule.description}
                  </CardDescription>
                  <div className="mt-3 flex gap-2">
                    <Badge 
                      variant={rule.enabled ? "default" : "secondary"}
                    >
                      {rule.enabled ? "Active" : "Disabled"}
                    </Badge>
                    <Badge variant="outline" className="capitalize">
                      {rule.type.replace(/_/g, " ")}
                    </Badge>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Label htmlFor={`rule-${rule.id}`} className="sr-only">
                  Toggle {rule.name}
                </Label>
                <Switch
                  id={`rule-${rule.id}`}
                  checked={rule.enabled}
                  onCheckedChange={() => toggleRule(rule.id)}
                />
              </div>
            </CardHeader>
          </Card>
        ))}
      </div>
    </div>
  );
}

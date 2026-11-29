"use client";

import { useHaptics } from "@workspace/ui/behavior/haptics";
import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/m3e/select";

import type { BusinessChoiceVisibility, BusinessOptionGroup } from "@/lib/business-menu-options";

import { AuthField, fieldDescription } from "@/components/auth/auth-field";

const visibilityModes = {
  always: "No display conditions",
  all: "Match all conditions",
  any: "Match any condition",
};
const operators = { selected: "Is selected", notSelected: "Is not selected" };

export function BusinessMenuVisibility({
  earlierGroups,
  visibility,
  prefix,
  error,
  onChange,
}: {
  earlierGroups: BusinessOptionGroup[];
  visibility?: BusinessChoiceVisibility;
  prefix: string;
  error?: string;
  onChange: (visibility: BusinessChoiceVisibility | undefined) => void;
}) {
  const { feedback } = useHaptics();
  const options = earlierGroups.flatMap((group) =>
    group.choices.map((choice) => ({
      value: choice.id,
      label: `${group.name.trim() || "Unnamed group"} · ${choice.label.trim() || "Unnamed choice"}`,
      groupId: group.id,
    })),
  );
  const unused = options.filter(
    (option) => !visibility?.conditions.some((condition) => condition.choiceId === option.value),
  );
  const field = `${prefix}-visibility`;
  if (!options.length && !visibility) return null;

  return (
    <div className="grid gap-3 border-t border-outline-variant pt-4">
      <AuthField
        id={field}
        label="Display conditions"
        error={error}
        hint="Use earlier answers to decide when to show this group."
      >
        <Select
          items={visibilityModes}
          value={visibility?.match ?? "always"}
          onValueChange={(match) => {
            if (match !== "all" && match !== "any" && match !== "always") return;
            feedback("selection");
            onChange(
              match === "always" ? undefined : { match, conditions: visibility?.conditions ?? [] },
            );
          }}
        >
          <SelectTrigger
            id={field}
            className="w-full"
            aria-invalid={!!error}
            aria-describedby={fieldDescription(field, error, true)}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="always">No display conditions</SelectItem>
            <SelectItem value="all">Match all conditions</SelectItem>
            <SelectItem value="any">Match any condition</SelectItem>
          </SelectContent>
        </Select>
      </AuthField>
      {visibility && (
        <>
          <ul className="divide-y divide-outline-variant">
            {visibility.conditions.map((condition) => {
              const label =
                options.find((option) => option.value === condition.choiceId)?.label ??
                "Choice unavailable";
              return (
                <li key={condition.choiceId} className="grid min-w-0 gap-1 py-3">
                  <span className="text-label-large wrap-anywhere">{label}</span>
                  <div className="flex items-center gap-2">
                    <Select
                      items={operators}
                      value={condition.operator}
                      onValueChange={(operator) => {
                        if (operator !== "selected" && operator !== "notSelected") return;
                        feedback("selection");
                        onChange({
                          ...visibility,
                          conditions: visibility.conditions.map((entry) =>
                            entry.choiceId === condition.choiceId ? { ...entry, operator } : entry,
                          ),
                        });
                      }}
                    >
                      <SelectTrigger
                        className="min-w-0 flex-1"
                        aria-label={`Condition for ${label}`}
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="selected">Is selected</SelectItem>
                        <SelectItem value="notSelected">Is not selected</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Remove condition for ${label}`}
                      onClick={() =>
                        onChange({
                          ...visibility,
                          conditions: visibility.conditions.filter(
                            (entry) => entry.choiceId !== condition.choiceId,
                          ),
                        })
                      }
                    >
                      <Icon name="delete" aria-hidden="true" />
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
          <Select
            items={unused}
            value={null as string | null}
            disabled={visibility.conditions.length >= 12 || !unused.length}
            onValueChange={(next) => {
              const option = unused.find(({ value }) => value === next);
              if (!option) return;
              feedback("selection");
              onChange({
                ...visibility,
                conditions: [
                  ...visibility.conditions,
                  { groupId: option.groupId, choiceId: option.value, operator: "selected" },
                ],
              });
            }}
          >
            <SelectTrigger className="w-full" aria-label="Add a display condition">
              <SelectValue placeholder="Add a condition" />
            </SelectTrigger>
            <SelectContent>
              {unused.map(({ value, label }) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {visibility.conditions.length >= 12 && (
            <p className="text-body-small">This group has 12 conditions.</p>
          )}
        </>
      )}
    </div>
  );
}

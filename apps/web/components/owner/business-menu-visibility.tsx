"use client";

import { useHaptics } from "@workspace/ui/behavior/haptics";
import { Button } from "@workspace/ui/components/m3e/button";
import { FieldError } from "@workspace/ui/components/m3e/field";
import { Icon } from "@workspace/ui/components/m3e/icon";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/m3e/select";
import { Typography } from "@workspace/ui/components/m3e/typography";

import type { BusinessChoiceVisibility, BusinessOptionGroup } from "@/lib/business-menu-options";

import { AuthField, fieldDescription } from "@/components/auth/auth-field";

const visibilityModes = {
  always: "Always show",
  all: "When all conditions match",
  any: "When any condition matches",
};
const matchModes = { all: "All listed choices match", any: "Any listed choice matches" };
const operators = { selected: "Guest chooses this", notSelected: "Guest skips this" };

export function BusinessMenuConditions({
  earlierGroups,
  visibility,
  prefix,
  error,
  allowAlways = false,
  canvas = false,
  onChange,
}: {
  earlierGroups: BusinessOptionGroup[];
  visibility?: BusinessChoiceVisibility;
  prefix: string;
  error?: string;
  allowAlways?: boolean;
  canvas?: boolean;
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
  const field = prefix;
  const showMode = allowAlways || (visibility?.conditions.length ?? 0) > 1;
  if (!options.length && !visibility) return null;

  return (
    <div className="grid min-w-0 gap-3">
      {showMode ? (
        <AuthField
          id={field}
          label={allowAlways ? "When to show this group" : "Which choices must match?"}
          error={error}
        >
          <Select
            items={allowAlways ? visibilityModes : matchModes}
            value={visibility?.match ?? (allowAlways ? "always" : "all")}
            onValueChange={(match) => {
              if (match !== "all" && match !== "any" && match !== "always") return;
              feedback("selection");
              onChange(
                match === "always"
                  ? undefined
                  : { match, conditions: visibility?.conditions ?? [] },
              );
            }}
          >
            <SelectTrigger
              id={field}
              leadingIcon={<Icon name="checklist" fill={false} />}
              className="w-full"
              aria-invalid={!!error}
              aria-describedby={fieldDescription(field, error)}
            >
              <SelectValue placeholder="Choose how conditions match" />
            </SelectTrigger>
            <SelectContent>
              {allowAlways && <SelectItem value="always">{visibilityModes.always}</SelectItem>}
              <SelectItem value="all">
                {allowAlways ? visibilityModes.all : matchModes.all}
              </SelectItem>
              <SelectItem value="any">
                {allowAlways ? visibilityModes.any : matchModes.any}
              </SelectItem>
            </SelectContent>
          </Select>
        </AuthField>
      ) : !canvas ? (
        <Typography as="h5" variant="S3" className="text-on-surface">
          When to apply
        </Typography>
      ) : null}
      {visibility && (
        <>
          {visibility.conditions.length > 0 && (
            <ul className="divide-y divide-outline-variant">
              {visibility.conditions.map((condition) => {
                const label =
                  options.find((option) => option.value === condition.choiceId)?.label ??
                  "Choice unavailable";
                return (
                  <li key={condition.choiceId} className="grid min-w-0 gap-1 py-3">
                    <Typography as="span" variant="S3" className="wrap-anywhere">
                      {label}
                    </Typography>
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
                              entry.choiceId === condition.choiceId
                                ? { ...entry, operator }
                                : entry,
                            ),
                          });
                        }}
                      >
                        <SelectTrigger
                          className="min-w-0 flex-1"
                          aria-label={`Condition for ${label}`}
                          leadingIcon={<Icon name="tune" fill={false} />}
                        >
                          <SelectValue placeholder="Choose a condition" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="selected">{operators.selected}</SelectItem>
                          <SelectItem value="notSelected">{operators.notSelected}</SelectItem>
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
          )}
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
            <SelectTrigger
              id={showMode ? undefined : field}
              leadingIcon={<Icon name="link" fill={false} />}
              className="w-full"
              aria-label={canvas ? "Add a choice to this condition" : "Add a condition"}
              aria-invalid={!showMode && !!error}
              aria-describedby={showMode ? undefined : fieldDescription(field, error)}
            >
              <SelectValue placeholder={canvas ? "Add a choice" : "Add a condition"} />
            </SelectTrigger>
            <SelectContent>
              {unused.map(({ value, label }) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {!showMode && error && <FieldError id={`${field}-error`}>{error}</FieldError>}
          {visibility.conditions.length >= 12 && (
            <Typography variant="Caption">
              {canvas ? "Use up to 12 choices per condition." : "You can add up to 12 conditions."}
            </Typography>
          )}
        </>
      )}
    </div>
  );
}

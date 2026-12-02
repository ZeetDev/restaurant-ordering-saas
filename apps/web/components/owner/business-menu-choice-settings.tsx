"use client";

import { useState } from "react";

import { useHaptics } from "@workspace/ui/behavior/haptics";
import { Checkbox } from "@workspace/ui/components/m3e/checkbox";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Label } from "@workspace/ui/components/m3e/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/m3e/select";
import { Typography } from "@workspace/ui/components/m3e/typography";

import { type BusinessFollowUpRule, type BusinessOptionGroup } from "@/lib/business-menu-options";

import { AuthField, fieldDescription } from "@/components/auth/auth-field";

import { OwnerField } from "./owner-setup-fields";

export function BusinessMenuChoiceSettings({
  group,
  field,
  currency,
  earlierGroups,
  errors,
  onUpdate,
}: {
  group: BusinessOptionGroup;
  field: string;
  currency: string;
  earlierGroups: BusinessOptionGroup[];
  errors: Record<string, string>;
  onUpdate: (patch: Partial<BusinessOptionGroup>) => void;
}) {
  const { feedback } = useHaptics();
  const [editingBranch, setEditingBranch] = useState("");
  const parents = earlierGroups.filter((entry) => !entry.multiple);
  const parent = parents.find((entry) => entry.id === group.follows?.groupId);
  const rules = group.follows?.rules ?? [];
  const shown =
    parent?.choices.filter((choice) =>
      rules.some((rule) => rule.choiceId === choice.id && rule.enabled),
    ) ?? [];
  const branch = shown.find((choice) => choice.id === editingBranch);
  const branchRule = rules.find((rule) => rule.choiceId === branch?.id);
  const visibilityError = errors[`${field}-follows`];
  const prefix = `setup-${field}`;
  const visibilityChoices = [
    { value: "", label: "Always show this group", disabled: false },
    ...(group.follows && !parent
      ? [{ value: group.follows.groupId, label: "Earlier group unavailable", disabled: true }]
      : []),
    ...parents.map((entry) => ({
      value: entry.id,
      label: `Based on ${entry.name.trim() || "an unnamed group"}`,
      disabled: false,
    })),
  ];
  const branchChoices = [
    { value: "", label: "Choose an earlier choice" },
    ...shown.map((choice) => ({
      value: choice.id,
      label: choice.label.trim() || "Unnamed choice",
    })),
  ];

  function updateRule(choiceId: string, patch: Partial<BusinessFollowUpRule>) {
    if (!parent) return;
    const previous = rules.find((rule) => rule.choiceId === choiceId);
    const rule = { choiceId, enabled: true, overrides: [], ...previous, ...patch };
    onUpdate({
      follows: {
        groupId: parent.id,
        rules: [...rules.filter((entry) => entry.choiceId !== choiceId), rule],
      },
    });
  }

  function updateOverride(choiceId: string, price: string | null | undefined) {
    if (!branch || !branchRule) return;
    const overrides = branchRule.overrides.filter((entry) => entry.choiceId !== choiceId);
    if (price !== undefined) overrides.push({ choiceId, price });
    updateRule(branch.id, { overrides });
  }

  return (
    <div className="grid min-w-0 gap-6">
      {group.follows && (
        <>
          <AuthField
            id={`${prefix}-follows`}
            label="Earlier choice group"
            error={visibilityError}
            hint="Choose which group controls when this group appears."
          >
            <Select
              value={group.follows?.groupId ?? ""}
              items={visibilityChoices}
              onValueChange={(groupId) => {
                if (groupId === null) return;
                feedback("selection");
                setEditingBranch("");
                onUpdate({ follows: groupId ? { groupId, rules: [] } : undefined });
              }}
            >
              <SelectTrigger
                id={`${prefix}-follows`}
                leadingIcon={<Icon name="link" fill={false} />}
                className="w-full"
                aria-invalid={!!visibilityError}
                aria-describedby={fieldDescription(`${prefix}-follows`, visibilityError, true)}
              >
                <SelectValue placeholder="Choose when to show this group" />
              </SelectTrigger>
              <SelectContent>
                {visibilityChoices.map(({ value, label, disabled }) => (
                  <SelectItem key={value} value={value} disabled={disabled}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </AuthField>
          {parent && (
            <fieldset className="grid gap-2">
              <Typography as="legend" variant="S3" className="mb-2 text-on-surface">
                Show for these choices
              </Typography>
              {!parent.choices.length && (
                <Typography variant="Caption">
                  Add choices to {parent.name || "the earlier group"} first.
                </Typography>
              )}
              {parent.choices.map((choice, index) => {
                const checkbox = `${prefix}-show-${index}`;
                return (
                  <Label key={choice.id} htmlFor={checkbox}>
                    <Checkbox
                      id={checkbox}
                      checked={shown.some((entry) => entry.id === choice.id)}
                      onCheckedChange={(enabled) => {
                        feedback("selection");
                        if (!enabled && editingBranch === choice.id) setEditingBranch("");
                        updateRule(choice.id, { enabled });
                      }}
                    />
                    {choice.label.trim() || `Choice ${index + 1}`}
                  </Label>
                );
              })}
            </fieldset>
          )}
          {shown.length > 0 && (
            <AuthField id={`${prefix}-customize`} label="Earlier choice to customize for">
              <Select
                value={branch?.id ?? ""}
                items={branchChoices}
                onValueChange={(next) => {
                  if (next === null) return;
                  feedback("selection");
                  setEditingBranch(next);
                }}
              >
                <SelectTrigger
                  id={`${prefix}-customize`}
                  className="w-full"
                  leadingIcon={<Icon name="edit" fill={false} />}
                >
                  <SelectValue placeholder="Choose an earlier choice" />
                </SelectTrigger>
                <SelectContent>
                  {branchChoices.map(({ value, label }) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </AuthField>
          )}
          {branchRule && (
            <div className="grid gap-4">
              <Typography variant="Caption" tone="muted">
                Leave the extra charge blank to keep the usual price. Uncheck a choice to hide it.
              </Typography>
              {group.choices.map((choice, index) => {
                const override = branchRule.overrides.find((entry) => entry.choiceId === choice.id);
                const label = choice.label.trim() || `Choice ${index + 1}`;
                const visible = override?.price !== null;
                return (
                  <div key={choice.id} className="grid gap-2 border-b border-outline-variant pb-3">
                    <Label htmlFor={`${prefix}-visible-${index}`}>
                      <Checkbox
                        id={`${prefix}-visible-${index}`}
                        checked={visible}
                        onCheckedChange={(checked) => {
                          feedback("selection");
                          updateOverride(choice.id, checked ? undefined : null);
                        }}
                      />
                      Show {label}
                    </Label>
                    {visible && (
                      <OwnerField
                        id={`${prefix}-override-${index}`}
                        label={`Extra charge for ${label} (${currency})`}
                        variant="price"
                        priceDisplay="decimal"
                        value={override?.price ?? ""}
                        placeholder={choice.price || "0"}
                        maxLength={16}
                        onChange={(event) =>
                          updateOverride(choice.id, event.target.value || undefined)
                        }
                        onPriceCommit={({ amount }) => {
                          if (amount !== override?.price) updateOverride(choice.id, amount);
                        }}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}

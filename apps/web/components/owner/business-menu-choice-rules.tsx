"use client";

import { useState } from "react";

import { useHaptics } from "@workspace/ui/behavior/haptics";
import { Button } from "@workspace/ui/components/m3e/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@workspace/ui/components/m3e/collapsible";
import { Icon } from "@workspace/ui/components/m3e/icon";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/m3e/select";

import {
  type BusinessChoiceRule,
  type BusinessOptionGroup,
  maxBusinessChoiceRules,
} from "@/lib/business-menu-options";

import { AuthField, fieldDescription } from "@/components/auth/auth-field";

import { BusinessMenuConditions } from "./business-menu-visibility";
import { OwnerField } from "./owner-setup-fields";

const availability = { keep: "No change", show: "Show choice", hide: "Hide choice" };

function ruleTitle(rule: BusinessChoiceRule, earlierGroups: BusinessOptionGroup[]) {
  const condition = rule.when.conditions[0];
  const group = earlierGroups.find((entry) => entry.id === condition?.groupId);
  const choice = group?.choices.find((entry) => entry.id === condition?.choiceId);
  if (!group || !choice) return "New rule";
  const answer = `${group.name || "Unnamed group"} · ${choice.label || "Unnamed choice"}`;
  if (rule.when.conditions.length > 1) {
    return `${answer} ${rule.when.match === "all" ? "and" : "or"} other conditions`;
  }
  return `${answer} ${condition?.operator === "notSelected" ? "is not selected" : "is selected"}`;
}

function RuleChanges({
  group,
  rule,
  field,
  currency,
  errors,
  onChange,
}: {
  group: BusinessOptionGroup;
  rule: BusinessChoiceRule;
  field: string;
  currency: string;
  errors: Record<string, string>;
  onChange: (changes: BusinessChoiceRule["changes"]) => void;
}) {
  const { feedback } = useHaptics();
  const choiceOptions = group.choices
    .filter((choice) => !rule.changes.some((change) => change.choiceId === choice.id))
    .map((choice) => ({ value: choice.id, label: choice.label.trim() || "Unnamed choice" }));

  return (
    <div className="grid min-w-0 gap-3">
      <div className="grid gap-1">
        <h5 className="text-title-small text-on-surface">What changes</h5>
        <p className="text-body-small text-on-surface-variant">
          Set availability, enter an extra charge, or do both.
        </p>
      </div>
      {rule.changes.length > 0 && (
        <ul className="grid min-w-0 gap-4">
          {rule.changes.map((change, index) => {
            const choice = group.choices.find((choice) => choice.id === change.choiceId);
            const label = choice?.label.trim() || "Unnamed choice";
            const changeField = `${field}-change-${index}`;
            const id = `setup-${changeField}-visibility`;
            const error = errors[`${changeField}-visibility`];
            const showPrice = change.visible !== false || change.price !== undefined;
            const update = (patch: Partial<typeof change>) =>
              onChange(
                rule.changes.map((entry, at) => (at === index ? { ...entry, ...patch } : entry)),
              );

            return (
              <li
                key={change.choiceId}
                className="grid min-w-0 gap-3 rounded-lg bg-surface-container-low p-3"
              >
                <div className="flex min-w-0 items-center justify-between gap-2">
                  <span className="text-label-large wrap-anywhere text-on-surface">{label}</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Remove change for ${label}`}
                    onClick={() => onChange(rule.changes.filter((entry) => entry !== change))}
                  >
                    <Icon name="close" aria-hidden="true" />
                  </Button>
                </div>
                <div className={showPrice ? "grid min-w-0 gap-3 @xl:grid-cols-2" : "grid min-w-0"}>
                  <AuthField id={id} label="Availability" error={error}>
                    <Select
                      items={availability}
                      value={
                        change.visible === undefined ? "keep" : change.visible ? "show" : "hide"
                      }
                      onValueChange={(next) => {
                        if (next !== "keep" && next !== "show" && next !== "hide") return;
                        update({ visible: next === "keep" ? undefined : next === "show" });
                        feedback("selection");
                      }}
                    >
                      <SelectTrigger
                        id={id}
                        className="w-full"
                        aria-invalid={!!error}
                        aria-describedby={fieldDescription(id, error)}
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(availability).map(([value, label]) => (
                          <SelectItem key={value} value={value}>
                            {label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </AuthField>
                  {showPrice && (
                    <OwnerField
                      id={`setup-${changeField}-price`}
                      label={`Extra charge (${currency})`}
                      value={change.price ?? ""}
                      placeholder={choice?.price || "0"}
                      hint={
                        change.visible === false
                          ? "Applies if a later rule shows this choice."
                          : "Leave blank to keep the current charge."
                      }
                      error={errors[`${changeField}-price`]}
                      maxLength={16}
                      inputMode="decimal"
                      onChange={(event) => update({ price: event.target.value || undefined })}
                    />
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {choiceOptions.length > 0 && (
        <Select
          items={choiceOptions}
          value={null as string | null}
          onValueChange={(choiceId) => {
            if (!choiceId) return;
            onChange([...rule.changes, { choiceId }]);
            feedback("selection");
          }}
        >
          <SelectTrigger className="w-full" aria-label="Choose what changes">
            <SelectValue placeholder="Choose what changes" />
          </SelectTrigger>
          <SelectContent>
            {choiceOptions.map(({ value, label }) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </div>
  );
}

export function BusinessMenuChoiceRules({
  group,
  earlierGroups,
  currency,
  field,
  errors,
  onChange,
}: {
  group: BusinessOptionGroup;
  earlierGroups: BusinessOptionGroup[];
  currency: string;
  field: string;
  errors: Record<string, string>;
  onChange: (rules: BusinessChoiceRule[] | undefined) => void;
}) {
  const rules = group.choiceRules ?? [];
  const firstError = Object.keys(errors).find((key) => key.startsWith(`${field}-rule-`));
  const errorRule =
    firstError && rules[Number(firstError.slice(field.length + 6).split("-")[0])]?.id;
  const [lastError, setLastError] = useState(errorRule);
  const [openRule, setOpenRule] = useState(errorRule || "");
  if (errorRule !== lastError) {
    setLastError(errorRule);
    if (errorRule) setOpenRule(errorRule);
  }
  const canAdd = group.choices.length > 0 && earlierGroups.some((entry) => entry.choices.length);
  if (!rules.length && !canAdd) return null;

  function addRule() {
    const id = crypto.randomUUID();
    onChange([...rules, { id, when: { match: "all", conditions: [] }, changes: [] }]);
    setOpenRule(id);
    requestAnimationFrame(() =>
      document.getElementById(`setup-${field}-rule-${rules.length}-when`)?.focus(),
    );
  }

  return (
    <section className="grid min-w-0 gap-3" aria-labelledby={`setup-${field}-rules-title`}>
      <div className="grid gap-1">
        <h4 id={`setup-${field}-rules-title`} className="text-title-small text-on-surface">
          Change choices or prices
        </h4>
        <p className="text-body-small text-on-surface-variant">
          Use one earlier choice, or combine answers from several groups.
        </p>
      </div>
      {rules.length > 1 && (
        <p className="text-body-small text-on-surface-variant">
          Rules apply from top to bottom. The last matching change to a price or visibility wins.
        </p>
      )}
      {rules.length > 0 && (
        <ol className="grid min-w-0 gap-3">
          {rules.map((rule, index) => {
            const key = `${field}-rule-${index}`;
            const title = ruleTitle(rule, earlierGroups);
            const update = (patch: Partial<BusinessChoiceRule>) =>
              onChange(
                rules.map((entry) => (entry.id === rule.id ? { ...entry, ...patch } : entry)),
              );
            const move = (to: number) => {
              const next = rules.slice();
              next.splice(index, 1);
              next.splice(to, 0, rule);
              onChange(next);
            };
            const issue = Object.keys(errors).find(
              (name) => name === key || name.startsWith(`${key}-`),
            );

            return (
              <li key={rule.id} className="min-w-0 rounded-lg border border-outline-variant p-3">
                <Collapsible
                  open={openRule === rule.id}
                  onOpenChange={(next) => setOpenRule(next ? rule.id : "")}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <CollapsibleTrigger
                      id={`setup-${key}`}
                      render={<Button type="button" variant="text" />}
                    >
                      <span className="min-w-0 truncate">{title}</span>
                      <Icon
                        name={openRule === rule.id ? "expand_less" : "expand_more"}
                        aria-hidden="true"
                      />
                    </CollapsibleTrigger>
                    {rules.length > 1 && (
                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`Move rule ${index + 1} up`}
                          disabled={index === 0}
                          focusableWhenDisabled
                          onClick={() => move(index - 1)}
                        >
                          <Icon name="arrow_upward" aria-hidden="true" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`Move rule ${index + 1} down`}
                          disabled={index === rules.length - 1}
                          focusableWhenDisabled
                          onClick={() => move(index + 1)}
                        >
                          <Icon name="arrow_downward" aria-hidden="true" />
                        </Button>
                      </div>
                    )}
                  </div>
                  {issue && (openRule !== rule.id || issue === key) && (
                    <p className="text-body-small text-error">{errors[issue]}</p>
                  )}
                  <CollapsibleContent keepMounted>
                    <div className="grid min-w-0 gap-5 pt-4">
                      <BusinessMenuConditions
                        earlierGroups={earlierGroups}
                        prefix={`setup-${key}-when`}
                        visibility={rule.when}
                        error={errors[`${key}-when`]}
                        onChange={(when) => {
                          if (when) update({ when });
                        }}
                      />
                      <RuleChanges
                        group={group}
                        rule={rule}
                        field={key}
                        currency={currency}
                        errors={errors}
                        onChange={(changes) => update({ changes })}
                      />
                      <Button
                        type="button"
                        variant="text"
                        className="justify-self-start"
                        onClick={() => {
                          const remaining = rules.filter((entry) => entry.id !== rule.id);
                          onChange(remaining.length ? remaining : undefined);
                          setOpenRule("");
                          requestAnimationFrame(() =>
                            document.getElementById(`setup-${field}-add-rule`)?.focus(),
                          );
                        }}
                      >
                        <Icon name="delete" aria-hidden="true" /> Remove rule
                      </Button>
                    </div>
                  </CollapsibleContent>
                </Collapsible>
              </li>
            );
          })}
        </ol>
      )}
      <Button
        id={`setup-${field}-add-rule`}
        type="button"
        variant="tonal"
        className="justify-self-start"
        disabled={!canAdd || rules.length >= maxBusinessChoiceRules}
        onClick={addRule}
      >
        <Icon name="add" aria-hidden="true" /> Add rule
      </Button>
      {rules.length >= maxBusinessChoiceRules && (
        <p className="text-body-small text-on-surface-variant">
          You can add up to {maxBusinessChoiceRules} rules per group.
        </p>
      )}
    </section>
  );
}

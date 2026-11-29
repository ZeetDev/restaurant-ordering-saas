"use client";

import { useId, useState } from "react";

import { useHaptics } from "@workspace/ui/behavior/haptics";
import { Badge } from "@workspace/ui/components/m3e/badge";
import { Button } from "@workspace/ui/components/m3e/button";
import { FilterChip } from "@workspace/ui/components/m3e/chip";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@workspace/ui/components/m3e/collapsible";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Label } from "@workspace/ui/components/m3e/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/m3e/select";
import { Switch } from "@workspace/ui/components/m3e/switch";

import {
  businessAnswerChanges,
  type BusinessChoiceAnswer,
  type BusinessChoiceChange,
  type BusinessOptionGroup,
  canEditBusinessAnswer,
  updateBusinessAnswerChanges,
} from "@/lib/business-menu-options";
import { formatBusinessMoney, parseBusinessPrice } from "@/lib/business-money";

import { AuthField } from "@/components/auth/auth-field";

import { OwnerField } from "./owner-setup-fields";

function AnswerGroup({
  group,
  answer,
  currency,
  visibleInPreview,
  onChange,
  onEditGroup,
}: {
  group: BusinessOptionGroup;
  answer: BusinessChoiceAnswer;
  currency: string;
  visibleInPreview: boolean;
  onChange: (group: BusinessOptionGroup) => void;
  onEditGroup: () => void;
}) {
  const id = useId();
  const { feedback } = useHaptics();
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkPrice, setBulkPrice] = useState("");
  const [bulkError, setBulkError] = useState("");
  const changes = businessAnswerChanges(group, answer);
  const available = canEditBusinessAnswer(group, answer);
  const legacy = group.follows?.groupId === answer.groupId ? group.follows : undefined;
  const branch = legacy?.rules.find((rule) => rule.choiceId === answer.choiceId);
  const choices = group.choices.filter((choice) => choice.label.trim());
  const groupName = group.name.trim() || "Unnamed group";

  function changeChoices<Field extends "price" | "visible">(
    ids: string[],
    field: Field,
    value: BusinessChoiceChange[Field],
  ) {
    onChange(updateBusinessAnswerChanges(group, answer, ids, field, value));
  }

  function toggleGroup(shown: boolean) {
    if (!legacy) return;
    const rules = legacy.rules.filter((rule) => rule.choiceId !== answer.choiceId);
    rules.push({ choiceId: answer.choiceId, overrides: branch?.overrides ?? [], enabled: shown });
    onChange({ ...group, follows: { ...legacy, rules } });
    feedback("selection");
  }

  function setAllPrices() {
    if (parseBusinessPrice(bulkPrice, currency, true) === null) {
      setBulkError(`Enter zero or a valid price in ${currency}.`);
      feedback("error");
      return;
    }
    changeChoices(
      choices.map(({ id }) => id),
      "price",
      bulkPrice,
    );
    setBulkPrice("");
    setBulkError("");
    setBulkOpen(false);
    feedback("selection");
  }

  return (
    <section
      aria-labelledby={id}
      className="grid min-w-0 gap-3 border-t border-outline-variant pt-4"
    >
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <h4 id={id} className="text-title-medium wrap-anywhere text-on-surface">
            {groupName}
          </h4>
          {changes.size > 0 || branch?.overrides.length ? (
            <Badge variant="secondary">Changes</Badge>
          ) : null}
        </div>
        <Button type="button" variant="text" aria-label={`Edit ${groupName}`} onClick={onEditGroup}>
          Edit group
        </Button>
      </div>
      {legacy && (
        <Label htmlFor={`${id}-show-group`} className="flex-wrap justify-between gap-2">
          Show this group
          <Switch
            id={`${id}-show-group`}
            checked={!!branch?.enabled}
            onCheckedChange={toggleGroup}
          />
        </Label>
      )}
      {!visibleInPreview && (
        <p className="text-body-small text-on-surface-variant">
          This group is hidden in the current preview.
        </p>
      )}
      {!available && (
        <p className="text-body-small text-error">
          This group is at its rule limit. Open Advanced rules to remove or combine a rule.
        </p>
      )}
      {choices.length === 0 && (
        <p className="text-body-medium">Add choices to this group to edit them here.</p>
      )}
      {choices.length > 1 && available && (
        <Collapsible open={bulkOpen} onOpenChange={setBulkOpen}>
          <CollapsibleTrigger
            render={<Button type="button" variant="tonal" />}
            aria-label={`Set all charges for ${groupName}`}
          >
            Set all charges{" "}
            <Icon name={bulkOpen ? "expand_less" : "expand_more"} aria-hidden="true" />
          </CollapsibleTrigger>
          <CollapsibleContent>
            <div className="grid min-w-0 items-start gap-3 rounded-lg bg-surface-container-low p-3 @md:grid-cols-[minmax(0,1fr)_auto]">
              <OwnerField
                id={`${id}-bulk-price`}
                label={`Extra charge for each choice (${currency})`}
                value={bulkPrice}
                inputMode="decimal"
                maxLength={16}
                error={bulkError}
                onChange={(event) => {
                  setBulkPrice(event.target.value);
                  setBulkError("");
                }}
                onKeyDown={(event) => {
                  if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
                  event.preventDefault();
                  setAllPrices();
                }}
              />
              <Button
                type="button"
                variant="filled"
                className="self-center justify-self-start"
                onClick={setAllPrices}
              >
                Apply to all
              </Button>
            </div>
          </CollapsibleContent>
        </Collapsible>
      )}
      <ul className="grid min-w-0 divide-y divide-outline-variant">
        {choices.map((choice) => {
          const change = changes.get(choice.id);
          const override = branch?.overrides.find((entry) => entry.choiceId === choice.id);
          const usualPrice = override?.price ?? choice.price;
          const usuallyShown = override?.price !== null;
          const shown = change?.visible ?? usuallyShown;
          const price = parseBusinessPrice(usualPrice, currency, true);
          const field = `${id}-${choice.id}`;
          const customPrice = change?.price;
          const invalid =
            customPrice !== undefined && parseBusinessPrice(customPrice, currency, true) === null;
          return (
            <li
              key={choice.id}
              className="grid min-w-0 gap-3 py-3 @xs:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] @xs:items-start @md:grid-cols-2"
            >
              <div className="grid min-w-0 gap-2">
                <span className="text-label-large wrap-anywhere text-on-surface">
                  {choice.label.trim()}
                </span>
                <Label htmlFor={`${field}-shown`}>
                  <Switch
                    id={`${field}-shown`}
                    aria-label={`Show ${choice.label.trim()}`}
                    checked={shown}
                    disabled={!available}
                    onCheckedChange={(checked) => {
                      changeChoices(
                        [choice.id],
                        "visible",
                        checked === usuallyShown ? undefined : checked,
                      );
                      feedback("selection");
                    }}
                  />
                  <span className="text-body-small">{shown ? "Shown" : "Hidden"}</span>
                </Label>
              </div>
              {(shown || customPrice !== undefined) && (
                <OwnerField
                  id={`${field}-charge`}
                  label={`Extra charge (${currency})`}
                  aria-label={`Extra charge for ${choice.label.trim()} (${currency})`}
                  value={customPrice ?? ""}
                  placeholder={usualPrice || "0"}
                  inputMode="decimal"
                  maxLength={16}
                  disabled={!available}
                  hint={
                    customPrice === undefined
                      ? price === null
                        ? "Uses the group price"
                        : `Usual price · ${formatBusinessMoney(Number(usualPrice), currency)}`
                      : "Custom price · Clear to use the usual price"
                  }
                  error={invalid ? `Enter zero or a valid price in ${currency}.` : undefined}
                  onChange={(event) =>
                    changeChoices([choice.id], "price", event.target.value || undefined)
                  }
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.nativeEvent.isComposing)
                      event.preventDefault();
                  }}
                />
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function BusinessMenuAnswerEditor({
  sources,
  source,
  choiceId,
  targets,
  currency,
  previewGroupIds,
  onAnswer,
  onChange,
  onEditGroup,
}: {
  sources: BusinessOptionGroup[];
  source?: BusinessOptionGroup;
  choiceId?: string;
  targets: BusinessOptionGroup[];
  currency: string;
  previewGroupIds: Set<string>;
  onAnswer: (group: BusinessOptionGroup, choiceId?: string) => void;
  onChange: (group: BusinessOptionGroup) => void;
  onEditGroup: (id: string) => void;
}) {
  const field = useId();
  const answer = source && choiceId ? { groupId: source.id, choiceId } : undefined;
  const selected = source?.choices.find((choice) => choice.id === choiceId);
  const items = sources.map(({ id, name }) => ({
    value: id,
    label: name.trim() || "Unnamed group",
  }));

  return (
    <section aria-labelledby="setup-answer-title" className="@container grid min-w-0 gap-5">
      <div className="grid gap-2">
        <h3 id="setup-answer-title" tabIndex={-1} className="text-headline-small text-on-surface">
          Changes by choice
        </h3>
        <p className="text-body-medium text-on-surface-variant">
          Choose a guest answer, then change the prices or choices that follow it.
        </p>
      </div>
      {source ? (
        <div className="grid min-w-0 gap-4 rounded-lg bg-surface-container-low p-4">
          {items.length > 1 ? (
            <AuthField id={field} label="Earlier group">
              <Select
                items={items}
                value={source.id}
                onValueChange={(id) => {
                  const group = sources.find((entry) => entry.id === id);
                  if (group) onAnswer(group);
                }}
              >
                <SelectTrigger id={field} className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {items.map(({ value, label }) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </AuthField>
          ) : (
            <h4 className="text-title-medium wrap-anywhere text-on-surface">{items[0]?.label}</h4>
          )}
          <div role="group" aria-label="Earlier choice" className="flex min-w-0 flex-wrap gap-2">
            {source.choices
              .filter((entry) => entry.label.trim())
              .map((choice) => (
                <FilterChip
                  key={choice.id}
                  type="button"
                  size="md"
                  pressed={choice.id === choiceId}
                  className="max-w-full min-w-0"
                  onClick={() => onAnswer(source, choice.id)}
                >
                  <span className="min-w-0 truncate" title={choice.label.trim()}>
                    {choice.label.trim()}
                  </span>
                </FilterChip>
              ))}
          </div>
          {!previewGroupIds.has(source.id) && (
            <p className="text-body-small text-on-surface-variant">
              Try the earlier choices that show this group in Guest preview.
            </p>
          )}
        </div>
      ) : (
        <p className="rounded-lg bg-surface-container-low p-4 text-body-medium">
          Add two groups with named choices to change what guests see after an earlier choice.
        </p>
      )}
      {answer && (
        <div className="grid min-w-0 gap-4">
          <p className="text-label-large wrap-anywhere text-on-surface-variant">
            When guests choose {selected?.label.trim()}
          </p>
          {targets.map((group) => (
            <AnswerGroup
              key={`${source?.id}-${choiceId}-${group.id}`}
              group={group}
              answer={answer}
              currency={currency}
              visibleInPreview={previewGroupIds.has(group.id)}
              onChange={onChange}
              onEditGroup={() => onEditGroup(group.id)}
            />
          ))}
        </div>
      )}
    </section>
  );
}

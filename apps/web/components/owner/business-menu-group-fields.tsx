"use client";

import { useState } from "react";

import { useHaptics } from "@workspace/ui/behavior/haptics";
import { Button } from "@workspace/ui/components/m3e/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@workspace/ui/components/m3e/collapsible";
import { FieldDescription, FieldError, FieldLabel } from "@workspace/ui/components/m3e/field";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Input } from "@workspace/ui/components/m3e/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/m3e/select";
import { IconTooltip } from "@workspace/ui/components/m3e/tooltip";
import { Typography } from "@workspace/ui/components/m3e/typography";

import {
  type BusinessOptionChoice,
  businessOptionDependencies,
  type BusinessOptionGroup,
} from "@/lib/business-menu-options";

import { AuthField, fieldDescription } from "@/components/auth/auth-field";

import { BusinessMenuChoiceOrder } from "./business-menu-choice-order";
import { BusinessMenuChoiceSettings } from "./business-menu-choice-settings";
import { OwnerField } from "./owner-setup-fields";

const emptyChoice = (setsItemPrice = false): BusinessOptionChoice => ({
  id: crypto.randomUUID(),
  label: "",
  price: setsItemPrice ? "" : "0",
});
export const groupName = (group: BusinessOptionGroup, index: number) =>
  group.name.trim() || `Unnamed group ${index + 1}`;
export const choiceName = (choice: BusinessOptionChoice, index: number) =>
  choice.label.trim() || `Choice ${index + 1}`;

const guestChoiceModes = [
  { value: "optional-one", label: "Up to one choice", required: false, multiple: false },
  { value: "required-one", label: "One choice required", required: true, multiple: false },
  { value: "optional-many", label: "Multiple choices allowed", required: false, multiple: true },
  { value: "required-many", label: "One or more choices required", required: true, multiple: true },
];
const priceModes = { add: "Add to item price", replace: "Set item price" };

function choiceLimit(value: string) {
  const amount = Number(value);
  return Number.isInteger(amount) && amount >= 1 && amount <= 12 ? amount : undefined;
}

function ChoiceFields({
  choice,
  index,
  field,
  currency,
  setsItemPrice,
  errors,
  onUpdate,
  onRemove,
  onEnter,
  usedInCondition,
}: {
  choice: BusinessOptionChoice;
  index: number;
  field: string;
  currency: string;
  setsItemPrice: boolean;
  errors: Record<string, string>;
  onUpdate: (patch: Partial<BusinessOptionChoice>) => void;
  onRemove: () => void;
  onEnter: () => void;
  usedInCondition: boolean;
}) {
  const [detailsOpen, setDetailsOpen] = useState(false);
  const nameId = `setup-${field}-label`;
  const priceId = `setup-${field}-price`;
  const removalHelpId = `setup-${field}-remove-help`;
  const nameError = errors[`${field}-label`];
  const priceError = errors[`${field}-price`];
  const showNote = !!choice.description?.trim() && !detailsOpen && !nameError;
  const title = choiceName(choice, index);

  return (
    <li className="min-w-0">
      <Collapsible open={detailsOpen} onOpenChange={setDetailsOpen}>
        <div className="grid grid-cols-[minmax(0,3fr)_minmax(0,2fr)] items-start gap-x-3 gap-y-2 @md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)_auto]">
          <FieldLabel htmlFor={nameId} className="col-start-1 row-start-1 self-end">
            Choice name
          </FieldLabel>
          <FieldLabel htmlFor={priceId} className="col-start-2 row-start-1 self-end">
            {setsItemPrice ? "Full price" : "Extra charge"} ({currency})
          </FieldLabel>
          <div className="col-start-1 row-start-2">
            <Input
              id={nameId}
              leftIcon={<Icon name="edit" fill={false} />}
              aria-invalid={!!nameError}
              aria-describedby={fieldDescription(nameId, nameError, showNote)}
              value={choice.label}
              maxLength={60}
              placeholder={setsItemPrice ? "Regular" : "Extra cheese"}
              onChange={(event) => onUpdate({ label: event.target.value })}
              onKeyDown={(event) => {
                if (
                  event.key !== "Enter" ||
                  event.nativeEvent.isComposing ||
                  event.defaultPrevented
                )
                  return;
                event.preventDefault();
                onEnter();
              }}
            />
          </div>
          <div className="col-start-2 row-start-2">
            <Input
              id={priceId}
              variant="price"
              priceDisplay="decimal"
              aria-invalid={!!priceError}
              aria-describedby={fieldDescription(priceId, priceError)}
              value={choice.price}
              maxLength={16}
              placeholder={setsItemPrice ? "155" : "0"}
              onChange={(event) => onUpdate({ price: event.target.value })}
              onPriceCommit={({ amount }) => {
                if (amount !== choice.price) onUpdate({ price: amount });
              }}
            />
          </div>
          <div className="col-span-full flex items-center justify-end @md:col-span-1 @md:col-start-3 @md:row-start-2 @md:self-center">
            <IconTooltip
              icon="chat"
              label={detailsOpen ? "Close guest note" : "Edit guest note"}
              render={
                <CollapsibleTrigger
                  render={<Button variant="ghost" size="icon-md" type="button" />}
                  aria-label={`Guest note for ${title}`}
                >
                  <Icon name="chat" aria-hidden="true" />
                </CollapsibleTrigger>
              }
            />
            <IconTooltip
              icon="delete"
              label={`Remove ${title}`}
              render={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-md"
                  disabled={usedInCondition}
                  aria-label={`Remove ${title}`}
                  aria-describedby={usedInCondition ? removalHelpId : undefined}
                  onClick={onRemove}
                >
                  <Icon
                    name="delete"
                    className={usedInCondition ? undefined : "text-error"}
                    aria-hidden="true"
                  />
                </Button>
              }
            />
          </div>
          {nameError && (
            <FieldError id={`${nameId}-error`} className="col-start-1">
              {nameError}
            </FieldError>
          )}
          {priceError && (
            <FieldError id={`${priceId}-error`} className="col-start-2">
              {priceError}
            </FieldError>
          )}
          {showNote && (
            <FieldDescription id={`${nameId}-help`} className="col-span-full wrap-anywhere">
              {choice.description}
            </FieldDescription>
          )}
          {usedInCondition && (
            <Typography variant="Caption" tone="muted" id={removalHelpId} className="col-span-full">
              Remove this choice from its conditions before deleting it.
            </Typography>
          )}
        </div>
        <CollapsibleContent className="mt-4">
          <OwnerField
            id={`setup-${field}-description`}
            label="Guest note (optional)"
            leftIcon={<Icon name="chat" fill={false} />}
            value={choice.description ?? ""}
            maxLength={80}
            placeholder="Serves 2"
            onChange={(event) => onUpdate({ description: event.target.value || undefined })}
          />
        </CollapsibleContent>
      </Collapsible>
    </li>
  );
}

export function BusinessMenuGroupFields({
  group,
  index,
  groups,
  currency,
  errors,
  onUpdate,
  onRemoveChoice,
  onRemove,
}: {
  group: BusinessOptionGroup;
  index: number;
  groups: BusinessOptionGroup[];
  currency: string;
  errors: Record<string, string>;
  onUpdate: (patch: Partial<BusinessOptionGroup>) => void;
  onRemoveChoice: (choiceId: string) => void;
  onRemove: () => void;
}) {
  const [reordering, setReordering] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const { feedback } = useHaptics();
  const key = `group-${index}`;
  const canReorder = group.choices.length > 1;
  const hasPriceOverridesDependingOnGroup = groups.some(
    (entry) => entry.follows?.groupId === group.id,
  );
  const restrictToOne = hasPriceOverridesDependingOnGroup && !group.multiple;
  const hasFollowers = groups.some((entry) => businessOptionDependencies(entry).has(group.id));
  const hasChoiceErrors = Object.keys(errors).some((field) => field.startsWith(`${key}-choice-`));
  const setsItemPrice = group.priceMode === "replace";
  const limitError = errors[`${key}-limits`];
  const selectionError = group.multiple ? undefined : limitError;
  const selectionId = `setup-${key}-guest-choices`;
  const selectedMode = guestChoiceModes.find(
    (mode) => mode.required === group.required && mode.multiple === group.multiple,
  );
  const ruleIssue = errors[`${key}-follows`];
  const priceModeError = group.priceMode && errors[`${key}-priceMode`];
  const defaultError = group.defaultChoiceId && errors[`${key}-default`];
  const showReorder = reordering && canReorder && !hasChoiceErrors;
  const earlierGroups = groups.slice(0, index);
  const hasRules = !!(group.follows || group.visibility || group.choiceRules?.length);
  const otherPriceGroup = groups.findIndex(
    (entry) => entry.id !== group.id && entry.priceMode === "replace",
  );
  const priceModeRestriction =
    otherPriceGroup >= 0
      ? `${groupName(groups[otherPriceGroup]!, otherPriceGroup)} already sets the item price.`
      : hasRules
        ? "Remove the rules for this group before using it to set the item price."
        : undefined;
  const [previousRuleIssue, setPreviousRuleIssue] = useState<string>();
  if (ruleIssue !== previousRuleIssue) {
    setPreviousRuleIssue(ruleIssue);
    if (ruleIssue) setRulesOpen(true);
  }
  const defaults = [
    { value: "", label: "No default choice" },
    ...group.choices.map((choice, index) => ({
      value: choice.id,
      label: choiceName(choice, index),
    })),
  ];

  function updateGuestChoices(required: boolean, multiple: boolean) {
    onUpdate({
      required,
      multiple,
      min: required && multiple ? group.min : undefined,
      max: multiple ? group.max : undefined,
    });
    feedback("selection");
  }

  function focusChoice(choiceIndex: number) {
    requestAnimationFrame(() =>
      document.getElementById(`setup-${key}-choice-${choiceIndex}-label`)?.focus(),
    );
  }

  function addChoice() {
    const blank = group.choices.findIndex((choice) => !choice.label.trim());
    if (blank !== -1) {
      focusChoice(blank);
      return;
    }
    if (group.choices.length >= 12) return;
    onUpdate({ choices: [...group.choices, emptyChoice(setsItemPrice)] });
    focusChoice(group.choices.length);
  }

  return (
    <div className="@container grid min-w-0 gap-5 pt-2">
      <div className="grid min-w-0 gap-4">
        <OwnerField
          id={`setup-${key}-name`}
          label="Choice group name"
          leftIcon={<Icon name="list" fill={false} />}
          placeholder="Spice level"
          value={group.name}
          maxLength={60}
          error={errors[`${key}-name`]}
          onChange={(event) => onUpdate({ name: event.target.value })}
        />
        <div className={setsItemPrice ? "min-w-0" : "grid min-w-0 gap-4 @lg:grid-cols-2"}>
          <AuthField
            id={`setup-${key}-priceMode`}
            label="How this group affects the price"
            hint={priceModeRestriction && !setsItemPrice ? priceModeRestriction : undefined}
            error={priceModeError}
          >
            <Select
              items={priceModes}
              value={setsItemPrice ? "replace" : "add"}
              onValueChange={(value) => {
                if (value === "replace" && !priceModeRestriction) {
                  onUpdate({
                    priceMode: "replace",
                    required: true,
                    multiple: false,
                    min: undefined,
                    max: undefined,
                    choices: group.choices.map((choice) =>
                      !choice.label && choice.price === "0" ? { ...choice, price: "" } : choice,
                    ),
                  });
                } else if (value === "add") {
                  onUpdate({
                    priceMode: undefined,
                    choices: group.choices.map((choice) =>
                      !choice.label && !choice.price ? { ...choice, price: "0" } : choice,
                    ),
                  });
                } else {
                  return;
                }
                feedback("selection");
              }}
            >
              <SelectTrigger
                id={`setup-${key}-priceMode`}
                leadingIcon={<Icon name="payments" fill={false} />}
                className="w-full"
                aria-invalid={!!priceModeError}
                aria-describedby={fieldDescription(
                  `setup-${key}-priceMode`,
                  priceModeError,
                  !setsItemPrice && !!priceModeRestriction,
                )}
              >
                <SelectValue placeholder="Choose how prices apply" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="add">{priceModes.add}</SelectItem>
                <SelectItem value="replace" disabled={!setsItemPrice && !!priceModeRestriction}>
                  {priceModes.replace}
                </SelectItem>
              </SelectContent>
            </Select>
          </AuthField>
          {!setsItemPrice && (
            <AuthField
              id={selectionId}
              label="How guests choose"
              error={selectionError}
              hint={
                restrictToOne
                  ? "Guests can choose one because another group depends on this choice."
                  : undefined
              }
            >
              <Select
                value={selectedMode?.value}
                items={guestChoiceModes}
                onValueChange={(next) => {
                  const mode = guestChoiceModes.find(({ value }) => value === next);
                  if (mode) updateGuestChoices(mode.required, mode.multiple);
                }}
              >
                <SelectTrigger
                  id={selectionId}
                  leadingIcon={<Icon name="checklist" fill={false} />}
                  className="w-full"
                  aria-invalid={!!selectionError}
                  aria-describedby={fieldDescription(selectionId, selectionError, restrictToOne)}
                >
                  <SelectValue placeholder="Choose a selection rule" />
                </SelectTrigger>
                <SelectContent>
                  {guestChoiceModes.map(({ value, label, multiple }) => (
                    <SelectItem key={value} value={value} disabled={restrictToOne && multiple}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </AuthField>
          )}
        </div>
      </div>
      <section
        aria-labelledby={`setup-${key}-choices-title`}
        className="grid min-w-0 gap-3 border-t border-outline-variant pt-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <div className="grid gap-1">
            <Typography
              as="h5"
              variant="S3"
              id={`setup-${key}-choices-title`}
              className="text-on-surface"
            >
              Choices
            </Typography>
            {!showReorder && !!group.choices.length && (
              <Typography variant="Caption" tone="muted">
                {setsItemPrice
                  ? "Enter the full item price for each choice."
                  : "Enter 0 for an included choice."}
              </Typography>
            )}
          </div>
          {canReorder && (
            <Button
              type="button"
              variant="text"
              aria-expanded={showReorder}
              onClick={() => setReordering(!showReorder)}
            >
              {showReorder ? "Done reordering" : "Reorder choices"}
            </Button>
          )}
        </div>
        {showReorder ? (
          <BusinessMenuChoiceOrder
            kind="choices"
            items={group.choices}
            label={choiceName}
            onChange={(choices) => onUpdate({ choices })}
          />
        ) : (
          <>
            {!group.choices.length && (
              <Typography variant="Caption" tone="muted">
                Add at least one choice.
              </Typography>
            )}
            <ol className="grid min-w-0 gap-2">
              {group.choices.map((choice, choiceIndex) => (
                <ChoiceFields
                  key={choice.id}
                  choice={choice}
                  index={choiceIndex}
                  field={`${key}-choice-${choiceIndex}`}
                  currency={currency}
                  setsItemPrice={setsItemPrice}
                  errors={errors}
                  onUpdate={(patch) =>
                    onUpdate({
                      choices: group.choices.map((entry) =>
                        entry.id === choice.id ? { ...entry, ...patch } : entry,
                      ),
                    })
                  }
                  onRemove={() => {
                    onRemoveChoice(choice.id);
                    if (group.choices.length === 1) {
                      requestAnimationFrame(() =>
                        document.getElementById(`setup-${key}-add-choice`)?.focus(),
                      );
                    } else {
                      focusChoice(Math.min(choiceIndex, group.choices.length - 2));
                    }
                  }}
                  onEnter={() => {
                    if (!choice.label.trim()) return;
                    if (choiceIndex < group.choices.length - 1) focusChoice(choiceIndex + 1);
                    else addChoice();
                  }}
                  usedInCondition={groups.some((entry) =>
                    [entry.visibility, ...(entry.choiceRules?.map((rule) => rule.when) ?? [])].some(
                      (when) =>
                        when?.conditions.some(
                          (condition) =>
                            condition.groupId === group.id && condition.choiceId === choice.id,
                        ),
                    ),
                  )}
                />
              ))}
            </ol>
            <Button
              id={`setup-${key}-add-choice`}
              type="button"
              variant="tonal"
              className="mt-2 justify-self-start"
              onClick={addChoice}
              disabled={group.choices.length >= 12}
            >
              <Icon name="add" aria-hidden="true" /> Add choice
            </Button>
          </>
        )}
      </section>
      {(group.choices.length > 0 || group.multiple) && (
        <div className="min-w-0 border-t border-outline-variant pt-3">
          <Collapsible
            open={settingsOpen || (!!limitError && group.multiple) || !!defaultError}
            onOpenChange={setSettingsOpen}
          >
            <CollapsibleTrigger render={<Button type="button" variant="text" />}>
              <Icon name="tune" aria-hidden="true" /> Choice limits and default
            </CollapsibleTrigger>
            <CollapsibleContent keepMounted>
              <div className="grid min-w-0 gap-5 pt-4">
                {group.multiple && (
                  <section aria-labelledby={`setup-${key}-limits`} className="grid gap-3">
                    <Typography
                      as="h3"
                      variant="S3"
                      id={`setup-${key}-limits`}
                      tabIndex={-1}
                      className="text-on-surface"
                    >
                      Choice limits
                    </Typography>
                    {limitError && (
                      <Typography variant="B2" tone="error" role="alert">
                        {limitError}
                      </Typography>
                    )}
                    {group.required && (
                      <OwnerField
                        id={`setup-${key}-min`}
                        label="Fewest choices allowed"
                        leftIcon={<Icon name="arrow_downward" fill={false} />}
                        hint="Leave blank to require at least one choice."
                        type="number"
                        placeholder="1"
                        min={1}
                        max={12}
                        value={group.min ?? ""}
                        onChange={(event) => onUpdate({ min: choiceLimit(event.target.value) })}
                      />
                    )}
                    <OwnerField
                      id={`setup-${key}-max`}
                      label="Most choices allowed"
                      leftIcon={<Icon name="arrow_upward" fill={false} />}
                      hint="Leave blank to let guests choose as many as they want."
                      type="number"
                      placeholder="3"
                      min={1}
                      max={12}
                      value={group.max ?? ""}
                      onChange={(event) => onUpdate({ max: choiceLimit(event.target.value) })}
                    />
                  </section>
                )}
                {group.choices.length > 0 && (
                  <AuthField
                    id={`setup-${key}-default`}
                    label="Default choice"
                    hint="Guests can change this selection."
                    error={defaultError}
                  >
                    <Select
                      items={defaults}
                      value={group.defaultChoiceId ?? ""}
                      onValueChange={(value) => {
                        if (value === null) return;
                        onUpdate({ defaultChoiceId: value || undefined });
                        feedback("selection");
                      }}
                    >
                      <SelectTrigger
                        id={`setup-${key}-default`}
                        leadingIcon={<Icon name="check" fill={false} />}
                        className="w-full"
                        aria-invalid={!!defaultError}
                        aria-describedby={fieldDescription(
                          `setup-${key}-default`,
                          defaultError,
                          true,
                        )}
                      >
                        <SelectValue placeholder="Choose a default" />
                      </SelectTrigger>
                      <SelectContent>
                        {defaults.map(({ value, label }) => (
                          <SelectItem key={value} value={value}>
                            {label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </AuthField>
                )}
              </div>
            </CollapsibleContent>
          </Collapsible>
        </div>
      )}
      {group.follows && (
        <div className="min-w-0 rounded-lg bg-surface-container-low p-3">
          <Collapsible open={rulesOpen} onOpenChange={setRulesOpen}>
            <CollapsibleTrigger render={<Button type="button" variant="text" />}>
              <Icon name="tune" aria-hidden="true" />
              Rules based on earlier choices
              <Icon name={rulesOpen ? "expand_less" : "expand_more"} aria-hidden="true" />
            </CollapsibleTrigger>
            {ruleIssue && !rulesOpen && (
              <Typography variant="B2" tone="error">
                {ruleIssue}
              </Typography>
            )}
            <CollapsibleContent keepMounted>
              <div className="pt-3">
                <BusinessMenuChoiceSettings
                  group={group}
                  field={key}
                  currency={currency}
                  earlierGroups={earlierGroups}
                  errors={errors}
                  onUpdate={onUpdate}
                />
              </div>
            </CollapsibleContent>
          </Collapsible>
        </div>
      )}
      <div className="grid gap-1 border-t border-outline-variant pt-2">
        <Button
          type="button"
          variant="text"
          className="justify-self-start"
          aria-label={`Remove ${groupName(group, index)}`}
          disabled={hasFollowers}
          onClick={onRemove}
        >
          <Icon name="delete" aria-hidden="true" /> Remove group
        </Button>
        {hasFollowers && (
          <Typography variant="Caption">
            Remove the rules that use this group before deleting it.
          </Typography>
        )}
      </div>
    </div>
  );
}

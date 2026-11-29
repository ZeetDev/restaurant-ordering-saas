"use client";

import { type ReactNode, useId, useState } from "react";

import { useHaptics } from "@workspace/ui/behavior/haptics";
import { SortableList, useSortableListItem } from "@workspace/ui/behavior/sortable-list";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@workspace/ui/components/m3e/accordion";
import { Button } from "@workspace/ui/components/m3e/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@workspace/ui/components/m3e/collapsible";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/m3e/empty";
import { FieldDescription, FieldError, FieldLabel } from "@workspace/ui/components/m3e/field";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Input } from "@workspace/ui/components/m3e/input";
import { Label } from "@workspace/ui/components/m3e/label";
import { RadioGroup, RadioGroupItem } from "@workspace/ui/components/m3e/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/m3e/select";

import {
  type BusinessOptionChoice,
  businessOptionDependencies,
  type BusinessOptionGroup,
  businessOptionGroupOrderIssue,
} from "@/lib/business-menu-options";

import { AuthField, fieldDescription } from "@/components/auth/auth-field";

import { BusinessMenuChoiceOrder, useMenuChoiceReorder } from "./business-menu-choice-order";
import { BusinessMenuChoiceSettings } from "./business-menu-choice-settings";
import { OwnerField, SetupValue } from "./owner-setup-fields";

const emptyChoice = (setsItemPrice = false): BusinessOptionChoice => ({
  id: crypto.randomUUID(),
  label: "",
  price: setsItemPrice ? "" : "0",
});
const groupName = (group: BusinessOptionGroup, index: number) =>
  group.name.trim() || `Unnamed group ${index + 1}`;
const choiceName = (choice: BusinessOptionChoice, index: number) =>
  choice.label.trim() || `Choice ${index + 1}`;

const guestChoiceModes = [
  { value: "optional-one", label: "Choose one or skip", required: false, multiple: false },
  { value: "required-one", label: "Choose exactly one", required: true, multiple: false },
  { value: "optional-many", label: "Skip or choose one or more", required: false, multiple: true },
  { value: "required-many", label: "Choose at least one", required: true, multiple: true },
];

function choiceLimit(value: string) {
  const amount = Number(value);
  return Number.isInteger(amount) && amount >= 1 && amount <= 12 ? amount : undefined;
}

function guestChoiceSummary({ required, multiple, min = 1, max }: BusinessOptionGroup) {
  if (!multiple) {
    return required ? "Guests must choose one." : "Guests can choose one or skip this group.";
  }
  if (!required) {
    return max === undefined ? (
      "Guests can choose multiple options or skip this group."
    ) : (
      <>
        Guests can choose up to <SetupValue value={max} /> or skip this group.
      </>
    );
  }
  if (max !== undefined) {
    if (max < min) return "Check the choice limits in Selection settings.";
    if (max === min)
      return (
        <>
          Guests must choose exactly <SetupValue value={min} />.
        </>
      );
    return (
      <>
        Guests must choose between <SetupValue value={min} /> and <SetupValue value={max} />.
      </>
    );
  }
  return (
    <>
      Guests must choose at least <SetupValue value={min} />.
    </>
  );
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
        <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)] items-start gap-x-3 gap-y-2 @md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_auto]">
          <FieldLabel htmlFor={nameId} className="col-start-1 row-start-1 self-end">
            Choice name
          </FieldLabel>
          <FieldLabel htmlFor={priceId} className="col-start-2 row-start-1 self-end">
            {setsItemPrice ? "Item price" : "Extra charge"} ({currency})
          </FieldLabel>
          <Input
            id={nameId}
            className="col-start-1 row-start-2"
            aria-invalid={!!nameError}
            aria-describedby={fieldDescription(nameId, nameError, showNote)}
            value={choice.label}
            maxLength={60}
            placeholder={setsItemPrice ? "e.g. Regular" : "e.g. Extra cheese"}
            onChange={(event) => onUpdate({ label: event.target.value })}
            onKeyDown={(event) => {
              if (event.key !== "Enter" || event.nativeEvent.isComposing || event.defaultPrevented)
                return;
              event.preventDefault();
              onEnter();
            }}
          />
          <Input
            id={priceId}
            className="col-start-2 row-start-2"
            aria-invalid={!!priceError}
            aria-describedby={fieldDescription(priceId, priceError)}
            value={choice.price}
            inputMode="decimal"
            maxLength={16}
            placeholder={setsItemPrice ? "e.g. 155" : undefined}
            onChange={(event) => onUpdate({ price: event.target.value })}
          />
          <div className="col-span-full flex items-center justify-end @md:col-span-1 @md:col-start-3 @md:row-start-2 @md:self-center">
            <CollapsibleTrigger
              render={<Button variant="ghost" size="icon-md" type="button" />}
              aria-label={`Guest note for ${title}`}
              title={detailsOpen ? "Hide guest note" : "Show guest note"}
            >
              <Icon name={detailsOpen ? "expand_less" : "expand_more"} aria-hidden="true" />
            </CollapsibleTrigger>
            <Button
              type="button"
              variant="ghost"
              size="icon-md"
              disabled={usedInCondition}
              aria-label={`Remove ${title}`}
              aria-describedby={usedInCondition ? removalHelpId : undefined}
              title={`Remove ${title}`}
              onClick={onRemove}
            >
              <Icon
                name="delete"
                className={usedInCondition ? undefined : "text-error"}
                aria-hidden="true"
              />
            </Button>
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
            <p id={removalHelpId} className="col-span-full text-body-small text-on-surface-variant">
              Remove the display condition that uses this choice before deleting it.
            </p>
          )}
        </div>
        <CollapsibleContent className="mt-4">
          <OwnerField
            id={`setup-${field}-description`}
            label="Note for guests (optional)"
            value={choice.description ?? ""}
            maxLength={80}
            placeholder="e.g. Serves 2"
            onChange={(event) => onUpdate({ description: event.target.value || undefined })}
          />
        </CollapsibleContent>
      </Collapsible>
    </li>
  );
}

function GroupEditor({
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
  const ruleIssue = Object.keys(errors).find(
    (field) =>
      field === `${key}-visibility` ||
      field === `${key}-follows` ||
      field.startsWith(`${key}-rule-`),
  );
  const priceModeError = group.priceMode && errors[`${key}-priceMode`];
  const defaultError = group.defaultChoiceId && errors[`${key}-default`];
  const showReorder = reordering && canReorder && !hasChoiceErrors;
  const earlierGroups = groups.slice(0, index);
  const hasRules = !!(group.follows || group.visibility || group.choiceRules?.length);
  const canCustomize =
    hasRules || (!setsItemPrice && earlierGroups.some((entry) => entry.choices.length));
  const otherPriceGroup = groups.findIndex(
    (entry) => entry.id !== group.id && entry.priceMode === "replace",
  );
  const priceModeRestriction =
    otherPriceGroup >= 0
      ? `${groupName(groups[otherPriceGroup]!, otherPriceGroup)} already sets the item price.`
      : hasRules
        ? "Remove this group’s conditional settings to use it for item pricing."
        : undefined;
  const priceModeMessage = priceModeError || (!setsItemPrice ? priceModeRestriction : undefined);
  const [previousRuleIssue, setPreviousRuleIssue] = useState<string>();
  if (ruleIssue !== previousRuleIssue) {
    setPreviousRuleIssue(ruleIssue);
    if (ruleIssue) setRulesOpen(true);
  }
  const defaults = [
    { value: "", label: "No preselection" },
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
          label="Group name"
          placeholder="e.g. Spice level"
          value={group.name}
          maxLength={60}
          error={errors[`${key}-name`]}
          onChange={(event) => onUpdate({ name: event.target.value })}
        />
        <fieldset
          id={`setup-${key}-priceMode`}
          tabIndex={-1}
          className="min-w-0 rounded-lg border border-outline-variant px-4 pb-3"
        >
          <legend
            id={`setup-${key}-price-mode-label`}
            className="px-1 text-label-large text-on-surface"
          >
            How choices affect the price
          </legend>
          <RadioGroup
            value={setsItemPrice ? "replace" : "add"}
            aria-labelledby={`setup-${key}-price-mode-label`}
            aria-describedby={priceModeMessage ? `setup-${key}-price-mode-help` : undefined}
            aria-invalid={!!priceModeError}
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
            className="gap-1"
          >
            <Label
              htmlFor={`setup-${key}-price-add`}
              className="cursor-pointer items-start gap-4 px-2 py-3"
            >
              <RadioGroupItem id={`setup-${key}-price-add`} value="add" className="mt-0.5" />
              <span className="grid min-w-0 gap-0.5">
                <span className="text-label-large">Add to item price</span>
                <span className="text-body-small text-on-surface-variant">
                  Use for toppings, upgrades, or included choices.
                </span>
              </span>
            </Label>
            <Label htmlFor={`setup-${key}-price-replace`} className="items-start gap-4 px-2 py-3">
              <RadioGroupItem
                id={`setup-${key}-price-replace`}
                value="replace"
                disabled={!setsItemPrice && !!priceModeRestriction}
                className="mt-0.5"
              />
              <span className="grid min-w-0 gap-0.5">
                <span className="text-label-large">Set item price</span>
                <span className="text-body-small text-on-surface-variant">
                  Guests pick one choice at its full price, such as a pizza size.
                </span>
              </span>
            </Label>
          </RadioGroup>
          {priceModeMessage && (
            <p
              id={`setup-${key}-price-mode-help`}
              className={
                priceModeError
                  ? "text-body-small text-error"
                  : "text-body-small text-on-surface-variant"
              }
            >
              {priceModeMessage}
            </p>
          )}
        </fieldset>
        {!setsItemPrice && (
          <AuthField
            id={selectionId}
            label="How guests choose"
            error={selectionError}
            hint={
              restrictToOne ? (
                "Another group uses this answer, so guests can only choose one."
              ) : (
                <span role="status">{guestChoiceSummary(group)}</span>
              )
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
                className="w-full"
                aria-invalid={!!selectionError}
                aria-describedby={fieldDescription(selectionId, selectionError, true)}
              >
                <SelectValue />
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
      <section
        aria-labelledby={`setup-${key}-choices-title`}
        className="grid min-w-0 gap-3 border-t border-outline-variant pt-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <div className="grid gap-1">
            <h5 id={`setup-${key}-choices-title`} className="text-title-small text-on-surface">
              Choices
            </h5>
            {!showReorder && !!group.choices.length && (
              <p className="text-body-small text-on-surface-variant">
                {setsItemPrice
                  ? "Set the item price for each choice."
                  : "Enter 0 for choices included in the item price."}
              </p>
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
              <p className="text-body-small text-on-surface-variant">Add at least one choice.</p>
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
              <Icon name="tune" aria-hidden="true" /> Selection settings
            </CollapsibleTrigger>
            <CollapsibleContent keepMounted>
              <div className="grid min-w-0 gap-5 pt-4">
                {group.multiple && (
                  <section aria-labelledby={`setup-${key}-limits`} className="grid gap-3">
                    <h3
                      id={`setup-${key}-limits`}
                      tabIndex={-1}
                      className="text-title-small text-on-surface"
                    >
                      Choice limits
                    </h3>
                    {limitError && (
                      <p role="alert" className="text-body-small text-error">
                        {limitError}
                      </p>
                    )}
                    {group.required && (
                      <OwnerField
                        id={`setup-${key}-min`}
                        label="Minimum choices"
                        hint="Leave blank to require at least one choice."
                        type="number"
                        min={1}
                        max={12}
                        value={group.min ?? ""}
                        onChange={(event) => onUpdate({ min: choiceLimit(event.target.value) })}
                      />
                    )}
                    <OwnerField
                      id={`setup-${key}-max`}
                      label="Maximum choices"
                      hint="Leave blank to let guests select all available choices."
                      type="number"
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
                    label="Preselect a choice"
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
                        className="w-full"
                        aria-invalid={!!defaultError}
                        aria-describedby={fieldDescription(
                          `setup-${key}-default`,
                          defaultError,
                          true,
                        )}
                      >
                        <SelectValue />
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
      {canCustomize && (
        <div className="min-w-0 rounded-lg bg-surface-container-low p-3">
          <Collapsible open={rulesOpen} onOpenChange={setRulesOpen}>
            <CollapsibleTrigger render={<Button type="button" variant="text" />}>
              <Icon name="tune" aria-hidden="true" />
              Customize by earlier choice
              <Icon name={rulesOpen ? "expand_less" : "expand_more"} aria-hidden="true" />
            </CollapsibleTrigger>
            {ruleIssue && !rulesOpen && (
              <p className="text-body-small text-error">{errors[ruleIssue]}</p>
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
          <p className="text-body-small">
            Remove the rules that use this group before deleting it.
          </p>
        )}
      </div>
    </div>
  );
}

function ChoiceGroupRow({
  group,
  index,
  last,
  dragHelp,
  onMove,
  summary,
  children,
}: {
  group: BusinessOptionGroup;
  index: number;
  last: number;
  dragHelp?: string;
  onMove: (id: string, index: number) => void;
  summary: ReactNode;
  children: ReactNode;
}) {
  const { ref, handleRef, isDragSource } = useSortableListItem(group.id, index);
  return (
    <AccordionItem
      ref={ref}
      value={group.id}
      data-dragging={isDragSource || undefined}
      className="data-dragging:bg-secondary-container"
    >
      <div
        className={dragHelp ? "grid grid-cols-[auto_minmax(0,1fr)] items-center ps-2" : undefined}
      >
        {dragHelp && (
          <Button
            ref={handleRef}
            type="button"
            variant="ghost"
            size="icon"
            className="cursor-grab touch-none active:cursor-grabbing"
            aria-label={`Reorder ${groupName(group, index)}`}
            aria-describedby={dragHelp}
            title="Drag to reorder"
          >
            <Icon name="drag_indicator" aria-hidden="true" />
          </Button>
        )}
        <AccordionTrigger id={`setup-group-${index}`}>{summary}</AccordionTrigger>
      </div>
      <AccordionContent>
        {children}
        {dragHelp && (
          <div className="flex justify-end gap-1">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Move ${groupName(group, index)} up`}
              title="Move group up"
              disabled={index === 0}
              focusableWhenDisabled
              onClick={() => onMove(group.id, index - 1)}
            >
              <Icon name="arrow_upward" aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Move ${groupName(group, index)} down`}
              title="Move group down"
              disabled={index === last}
              focusableWhenDisabled
              onClick={() => onMove(group.id, index + 1)}
            >
              <Icon name="arrow_downward" aria-hidden="true" />
            </Button>
          </div>
        )}
      </AccordionContent>
    </AccordionItem>
  );
}

export function BusinessMenuChoices({
  groups,
  currency,
  errors,
  onChange,
  onPreview,
}: {
  groups: BusinessOptionGroup[];
  currency: string;
  errors: Record<string, string>;
  onChange: (groups: BusinessOptionGroup[]) => void;
  onPreview: () => void;
}) {
  const [expanded, setExpanded] = useState<string[]>([]);
  const [previousErrors, setPreviousErrors] = useState(errors);
  const dragHelp = useId();
  const canReorder = groups.length > 1;
  const { move, announcement, error } = useMenuChoiceReorder({
    items: groups,
    label: groupName,
    checkOrder: businessOptionGroupOrderIssue,
    onChange,
  });

  if (errors !== previousErrors) {
    setPreviousErrors(errors);
    const issue = Object.keys(errors).find((key) => /^(group|optionGroups)-\d+-/.test(key));
    const group = issue && groups[Number(issue.split("-")[1])];
    if (group) setExpanded([group.id]);
  }

  function addGroup() {
    const id = crypto.randomUUID();
    onChange([
      ...groups,
      { id, name: "", required: false, multiple: false, choices: [emptyChoice()] },
    ]);
    setExpanded([id]);
    requestAnimationFrame(() =>
      document.getElementById(`setup-group-${groups.length}-name`)?.focus(),
    );
  }

  function removeChoice(group: BusinessOptionGroup, choiceId: string) {
    onChange(
      groups.map((entry) => {
        if (entry.id === group.id) {
          const choiceRules = entry.choiceRules?.flatMap((rule) => {
            const changes = rule.changes.filter((change) => change.choiceId !== choiceId);
            return changes.length === rule.changes.length
              ? [rule]
              : changes.length
                ? [{ ...rule, changes }]
                : [];
          });
          return {
            ...entry,
            choices: entry.choices.filter((choice) => choice.id !== choiceId),
            defaultChoiceId: entry.defaultChoiceId === choiceId ? undefined : entry.defaultChoiceId,
            choiceRules: choiceRules?.length ? choiceRules : undefined,
            follows: entry.follows && {
              ...entry.follows,
              rules: entry.follows.rules.map((rule) => ({
                ...rule,
                overrides: rule.overrides.filter((option) => option.choiceId !== choiceId),
              })),
            },
          };
        }
        if (entry.follows?.groupId === group.id)
          return {
            ...entry,
            follows: {
              ...entry.follows,
              rules: entry.follows.rules.filter((rule) => rule.choiceId !== choiceId),
            },
          };
        return entry;
      }),
    );
  }

  const addGroupButton = (
    <Button
      id="setup-optionGroups"
      type="button"
      variant="tonal"
      onClick={addGroup}
      disabled={groups.length >= 8}
    >
      <Icon name="add" aria-hidden="true" />
      Add choice group
    </Button>
  );
  const groupError = errors.optionGroups && (
    <p role="alert" className="text-body-small text-error">
      {errors.optionGroups}
    </p>
  );

  if (groups.length === 0) {
    return (
      <section className="grid min-w-0 gap-4" aria-labelledby="menu-choices-title">
        <Empty className="bg-surface-container-low">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Icon name="tune" aria-hidden="true" />
            </EmptyMedia>
            <EmptyTitle id="menu-choices-title" role="heading" aria-level={2}>
              No choice groups yet
            </EmptyTitle>
            <EmptyDescription>
              Choices are optional. Add a group for sizes, spice levels, or extras.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>{addGroupButton}</EmptyContent>
        </Empty>
        {groupError}
      </section>
    );
  }

  return (
    <section className="grid min-w-0 gap-4" aria-labelledby="menu-choices-title">
      <div>
        <h2
          id="menu-choices-title"
          tabIndex={-1}
          className="scroll-mt-4 text-headline-small text-on-surface"
        >
          Customer choices
        </h2>
        <p className="mt-1 text-body-medium text-on-surface-variant">
          Set up sizes, included choices, and extras.
        </p>
      </div>
      {groupError}
      <div className="flex flex-wrap items-center gap-2">
        {addGroupButton}
        <Button type="button" variant="text" onClick={onPreview}>
          <Icon name="visibility" aria-hidden="true" /> Try guest choices
        </Button>
      </div>
      {canReorder && (
        <p id={dragHelp} className="sr-only">
          Press Space to pick up, arrow keys to move, Space to drop, or Escape to cancel.
        </p>
      )}
      {error && (
        <p role="alert" className="text-body-small text-error">
          {error}
        </p>
      )}
      <SortableList onMove={move}>
        <Accordion value={expanded} onValueChange={setExpanded}>
          {groups.map((group, index) => {
            const key = `group-${index}`;
            const problem = Object.entries(errors).find(
              ([field]) =>
                field.startsWith(`${key}-`) || field.startsWith(`optionGroups-${index}-`),
            )?.[1];
            const parent =
              group.follows && groups.find((entry) => entry.id === group.follows?.groupId);
            const conditions = group.visibility?.conditions;
            const first = conditions?.[0];
            const source = first && groups.find((entry) => entry.id === first.groupId);
            const choice = source?.choices.find((entry) => entry.id === first?.choiceId);
            return (
              <ChoiceGroupRow
                key={group.id}
                group={group}
                index={index}
                last={groups.length - 1}
                dragHelp={canReorder ? dragHelp : undefined}
                onMove={move}
                summary={
                  <span className="min-w-0">
                    <span className="block wrap-anywhere">{groupName(group, index)}</span>
                    <span className="block text-body-small text-on-surface-variant">
                      {group.required ? "Required" : "Optional"} ·{" "}
                      {group.multiple ? "Multiple picks" : "One pick"}
                      {" · "}
                      <SetupValue value={group.choices.length} />{" "}
                      {group.choices.length === 1 ? "choice" : "choices"}
                      {group.priceMode === "replace"
                        ? " · Sets item price"
                        : " · Adds to item price"}
                    </span>
                    {parent && (
                      <span className="block text-body-small wrap-anywhere text-on-surface-variant">
                        Depends on {parent.name.trim() || "an earlier group"}
                      </span>
                    )}
                    {conditions && (
                      <span className="block text-body-small text-on-surface-variant">
                        {conditions.length === 1 && source?.name.trim() && choice?.label.trim() ? (
                          <>
                            Shown when {source.name} · {choice.label} is{" "}
                            {first?.operator === "notSelected" ? "not " : ""}selected
                          </>
                        ) : conditions.length ? (
                          <>
                            Show when {group.visibility?.match === "all" ? "all" : "any"} of{" "}
                            <SetupValue value={conditions.length} />{" "}
                            {conditions.length === 1 ? "condition matches" : "conditions match"}
                          </>
                        ) : (
                          "Add a display condition"
                        )}
                      </span>
                    )}
                    {!!group.choiceRules?.length && (
                      <span className="block text-body-small text-on-surface-variant">
                        <SetupValue value={group.choiceRules.length} />{" "}
                        {group.choiceRules.length === 1 ? "conditional rule" : "conditional rules"}
                      </span>
                    )}
                    {problem && !expanded.includes(group.id) && (
                      <span className="block text-body-small text-error">{problem}</span>
                    )}
                  </span>
                }
              >
                <GroupEditor
                  group={group}
                  index={index}
                  groups={groups}
                  currency={currency}
                  errors={errors}
                  onUpdate={(patch) =>
                    onChange(
                      groups.map((entry) =>
                        entry.id === group.id ? { ...entry, ...patch } : entry,
                      ),
                    )
                  }
                  onRemoveChoice={(id) => removeChoice(group, id)}
                  onRemove={() => {
                    onChange(groups.filter((entry) => entry.id !== group.id));
                    setExpanded([]);
                    requestAnimationFrame(() =>
                      document.getElementById("setup-optionGroups")?.focus(),
                    );
                  }}
                />
              </ChoiceGroupRow>
            );
          })}
        </Accordion>
      </SortableList>
      <p className="sr-only" role="status">
        {announcement}
      </p>
    </section>
  );
}

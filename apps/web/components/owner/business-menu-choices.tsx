"use client";

import { useId, useState } from "react";

import { useHaptics } from "@workspace/ui/behavior/haptics";
import { SortableList, useSortableListItem } from "@workspace/ui/behavior/sortable-list";
import { Button } from "@workspace/ui/components/m3e/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@workspace/ui/components/m3e/collapsible";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@workspace/ui/components/m3e/dropdown-menu";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/m3e/select";

import {
  type BusinessChoiceAnswer,
  type BusinessOptionChoice,
  businessOptionDependencies,
  type BusinessOptionGroup,
  businessOptionGroupOrderIssue,
  type BusinessOptionSelections,
  resolveBusinessMenuOptions,
} from "@/lib/business-menu-options";

import { AuthField, fieldDescription } from "@/components/auth/auth-field";

import { BusinessMenuAnswerEditor } from "./business-menu-answer-editor";
import { BusinessMenuChoiceOrder, useMenuChoiceReorder } from "./business-menu-choice-order";
import { BusinessMenuChoiceSettings } from "./business-menu-choice-settings";
import { BusinessMenuGuestPreview } from "./business-menu-guest-preview";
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
const priceModes = { add: "Add to item price", replace: "Set item price" };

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
        <div className={setsItemPrice ? "min-w-0" : "grid min-w-0 gap-4 @lg:grid-cols-2"}>
          <AuthField
            id={`setup-${key}-priceMode`}
            label="Pricing"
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
                className="w-full"
                aria-invalid={!!priceModeError}
                aria-describedby={fieldDescription(
                  `setup-${key}-priceMode`,
                  priceModeError,
                  !setsItemPrice && !!priceModeRestriction,
                )}
              >
                <SelectValue />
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
                restrictToOne ? "A later group uses this answer. Guests can choose one." : undefined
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
                  aria-describedby={fieldDescription(selectionId, selectionError, restrictToOne)}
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
              Advanced rules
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
  active,
  affected,
  problem,
  onOpen,
  onMove,
}: {
  group: BusinessOptionGroup;
  index: number;
  last: number;
  dragHelp?: string;
  active: boolean;
  affected: boolean;
  problem?: string;
  onOpen: () => void;
  onMove: (id: string, index: number) => void;
}) {
  const { ref, handleRef, isDragSource } = useSortableListItem(group.id, index);
  const label = groupName(group, index);
  return (
    <li
      ref={ref}
      data-dragging={isDragSource || undefined}
      data-affected={affected || undefined}
      className="grid min-w-0 gap-1 rounded-lg border border-transparent bg-surface-container-low p-2 data-affected:border-outline-variant data-dragging:bg-secondary-container"
    >
      <div className="flex min-w-0 items-center gap-1">
        {dragHelp && (
          <Button
            ref={handleRef}
            type="button"
            variant="ghost"
            size="icon"
            className="cursor-grab touch-none active:cursor-grabbing"
            aria-label={`Reorder ${label}`}
            aria-describedby={dragHelp}
            title="Drag to reorder"
          >
            <Icon name="drag_indicator" aria-hidden="true" />
          </Button>
        )}
        <Button
          id={`setup-group-${index}`}
          type="button"
          variant={active ? "tonal" : "ghost"}
          aria-pressed={active}
          className="min-w-0 flex-1 justify-start"
          onClick={onOpen}
        >
          <span className="min-w-0 truncate" title={label}>
            {label}
          </span>
          {active && <Icon name="check" aria-hidden="true" />}
        </Button>
      </div>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 px-2 pb-1 text-body-small text-on-surface-variant">
        <span>
          {group.priceMode === "replace"
            ? "Sets item price"
            : group.required
              ? "Required"
              : "Optional"}
        </span>
        <span>
          <SetupValue value={group.choices.length} />{" "}
          {group.choices.length === 1 ? "choice" : "choices"}
        </span>
        {affected && (
          <span className="rounded-sm bg-secondary-container px-2 text-on-secondary-container">
            Changes
          </span>
        )}
        {problem && <span className="basis-full wrap-anywhere text-error">{problem}</span>}
      </div>
      {active && dragHelp && (
        <div className="flex justify-end gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Move ${label} up`}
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
            aria-label={`Move ${label} down`}
            title="Move group down"
            disabled={index === last}
            focusableWhenDisabled
            onClick={() => onMove(group.id, index + 1)}
          >
            <Icon name="arrow_downward" aria-hidden="true" />
          </Button>
        </div>
      )}
    </li>
  );
}

type BuilderView = "groups" | "answers" | "preview";
type GroupPreset = "variants" | "extras" | "single";

function preferredAnswer(group: BusinessOptionGroup) {
  const named = group.choices.filter((choice) => choice.label.trim());
  return named.find((choice) => choice.id === group.defaultChoiceId)?.id ?? named[0]?.id;
}

export function BusinessMenuChoices({
  groups,
  currency,
  errors,
  itemName,
  basePrice,
  startingPrice,
  onChange,
}: {
  groups: BusinessOptionGroup[];
  currency: string;
  errors: Record<string, string>;
  itemName: string;
  basePrice: string;
  startingPrice: string | null;
  onChange: (groups: BusinessOptionGroup[]) => void;
}) {
  const [view, setView] = useState<BuilderView>("groups");
  const [editingGroup, setEditingGroup] = useState<string>();
  const [mobileEditing, setMobileEditing] = useState(false);
  const [previousErrors, setPreviousErrors] = useState(errors);
  const [answer, setAnswer] = useState<BusinessChoiceAnswer>();
  const [selection, setSelection] = useState<BusinessOptionSelections>({});
  const [notice, setNotice] = useState("");
  const dragHelp = useId();
  const { feedback } = useHaptics();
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
    if (group) {
      setEditingGroup(group.id);
      setView("groups");
      setMobileEditing(true);
    }
  }

  const active = groups.find((group) => group.id === editingGroup) ?? groups[0];
  const activeIndex = active ? groups.indexOf(active) : -1;
  const sources = groups.filter(
    (group, index) =>
      group.choices.some((choice) => choice.label.trim()) &&
      groups.slice(index + 1).some((later) => later.priceMode !== "replace"),
  );
  const source =
    sources.find(({ id }) => id === answer?.groupId) ??
    sources.find((group) => group.priceMode === "replace") ??
    sources[0];
  const choiceId = source?.choices.some(
    (choice) => choice.id === answer?.choiceId && choice.label.trim(),
  )
    ? answer?.choiceId
    : source && preferredAnswer(source);
  const targets = source
    ? groups.slice(groups.indexOf(source) + 1).filter((group) => group.priceMode !== "replace")
    : [];
  const result = resolveBusinessMenuOptions(groups, selection, basePrice, currency);
  const previewGroupIds = new Set(result.visible.map(({ group }) => group.id));
  const canCreateVariants = !groups.some((group) => group.priceMode === "replace");

  function focusPanel(id: string) {
    requestAnimationFrame(() => {
      const target = document.getElementById(id);
      if (!target) return;
      target.focus({ preventScroll: true });
      const scrollArea = target.closest("[data-slot=dialog-body]");
      const toolbar = document.getElementById("setup-choice-toolbar");
      if (!scrollArea) return;
      scrollArea.scrollTop +=
        target.getBoundingClientRect().top -
        scrollArea.getBoundingClientRect().top -
        (toolbar?.getBoundingClientRect().height ?? 0) -
        12;
    });
  }

  function followPreview(
    nextGroups: BusinessOptionGroup[],
    requested: BusinessOptionSelections,
    changedGroupId?: string,
  ) {
    const updated = resolveBusinessMenuOptions(nextGroups, requested, basePrice, currency);
    const removed = result.visible.flatMap(({ group, choices, selected }) =>
      choices
        .filter(
          ({ id }) =>
            group.id !== changedGroupId &&
            selected.includes(id) &&
            !updated.selections[group.id]?.includes(id),
        )
        .map(({ label }) => label.trim() || "An unnamed choice"),
    );
    setSelection(updated.selections);
    setNotice(removed.length ? `Removed ${removed.join(", ")} for this combination.` : "");
  }

  function selectInPreview(groupId: string, choiceIds: string[]) {
    followPreview(groups, { ...result.selections, [groupId]: choiceIds }, groupId);
    feedback("selection");
  }

  function chooseAnswer(group: BusinessOptionGroup, id = preferredAnswer(group)) {
    if (!id) return;
    setAnswer({ groupId: group.id, choiceId: id });
    const previous = result.selections[group.id] ?? [];
    const selected = group.multiple
      ? [id, ...previous.filter((choiceId) => choiceId !== id)]
      : [id];
    if (!previous.includes(id)) selectInPreview(group.id, selected);
    else feedback("selection");
  }

  function showView(next: BuilderView) {
    setView(next);
    if (next === "answers") {
      if (source && choiceId) chooseAnswer(source, choiceId);
      focusPanel("setup-answer-title");
    } else {
      if (next === "groups") setMobileEditing(false);
      focusPanel(next === "preview" ? "setup-menu-choice-preview" : "setup-choice-groups");
    }
  }

  function openGroup(id: string) {
    setEditingGroup(id);
    setView("groups");
    setMobileEditing(true);
    focusPanel("setup-choice-group-title");
  }

  function addGroup(preset: GroupPreset) {
    if (groups.length >= 8 || (preset === "variants" && !canCreateVariants)) return;
    const id = crypto.randomUUID();
    const variant = preset === "variants";
    onChange([
      ...groups,
      {
        id,
        name: "",
        required: variant,
        multiple: preset === "extras",
        priceMode: variant ? "replace" : undefined,
        choices: [emptyChoice(variant)],
      },
    ]);
    setEditingGroup(id);
    setView("groups");
    setMobileEditing(true);
    focusPanel(`setup-group-${groups.length}-name`);
    feedback("selection");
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

  return (
    <section aria-label="Customer choices workspace" className="min-w-0">
      <div
        id="setup-choice-toolbar"
        role="group"
        aria-label="Workspace view"
        className="sticky top-0 z-20 flex flex-wrap items-center gap-1 border-b border-outline-variant bg-surface-container-high py-2"
      >
        <Button
          type="button"
          variant={view === "groups" ? "tonal" : "text"}
          aria-pressed={view === "groups"}
          onClick={() => showView("groups")}
        >
          Groups
        </Button>
        <Button
          type="button"
          variant={view === "answers" ? "tonal" : "text"}
          aria-pressed={view === "answers"}
          onClick={() => showView("answers")}
        >
          Changes
        </Button>
        <Button
          type="button"
          variant={view === "preview" ? "tonal" : "text"}
          aria-pressed={view === "preview"}
          className="lg:hidden"
          onClick={() => showView("preview")}
        >
          Preview
        </Button>
      </div>
      <div className="grid min-w-0 items-start gap-5 pt-4 lg:grid-cols-[clamp(11rem,18vw,19rem)_minmax(0,1fr)_clamp(15rem,25vw,25rem)] lg:gap-6">
        <nav
          aria-labelledby="setup-choice-groups"
          className={
            view === "groups" && !mobileEditing
              ? "grid min-w-0 gap-3 lg:sticky lg:top-16 lg:max-h-[calc(100dvh-10rem)] lg:overflow-y-auto"
              : "hidden min-w-0 gap-3 lg:sticky lg:top-16 lg:grid lg:max-h-[calc(100dvh-10rem)] lg:overflow-y-auto"
          }
        >
          <h2 id="setup-choice-groups" tabIndex={-1} className="text-title-large text-on-surface">
            Guest order
          </h2>
          <DropdownMenu>
            <DropdownMenuTrigger
              id="setup-optionGroups"
              render={
                <Button
                  type="button"
                  variant="tonal"
                  className="justify-self-start"
                  disabled={groups.length >= 8}
                />
              }
            >
              <Icon name="add" aria-hidden="true" /> Add group
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem disabled={!canCreateVariants} onClick={() => addGroup("variants")}>
                Sizes or variants
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => addGroup("extras")}>Add-ons</DropdownMenuItem>
              <DropdownMenuItem onClick={() => addGroup("single")}>Single choice</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          {errors.optionGroups && (
            <p className="text-body-small text-error" role="alert">
              {errors.optionGroups}
            </p>
          )}
          {groups.length > 1 && (
            <p id={dragHelp} className="sr-only">
              Press Space to pick up, arrow keys to move, Space to drop, or Escape to cancel.
            </p>
          )}
          {error && (
            <p className="text-body-small text-error" role="alert">
              {error}
            </p>
          )}
          <SortableList onMove={move}>
            <ol className="grid min-w-0 gap-2">
              {groups.map((group, index) => {
                const problem = Object.entries(errors).find(
                  ([field]) =>
                    field.startsWith(`group-${index}-`) ||
                    field.startsWith(`optionGroups-${index}-`),
                )?.[1];
                const affected =
                  !!source &&
                  view === "answers" &&
                  (group.follows?.groupId === source.id ||
                    [group.visibility, ...(group.choiceRules?.map(({ when }) => when) ?? [])].some(
                      (when) =>
                        when?.conditions.some(
                          (condition) =>
                            condition.groupId === source.id &&
                            (condition.operator === "notSelected"
                              ? condition.choiceId !== choiceId
                              : condition.choiceId === choiceId),
                        ),
                    ));
                return (
                  <ChoiceGroupRow
                    key={group.id}
                    group={group}
                    index={index}
                    last={groups.length - 1}
                    dragHelp={groups.length > 1 ? dragHelp : undefined}
                    active={view !== "answers" && active?.id === group.id}
                    affected={affected}
                    problem={problem}
                    onOpen={() => openGroup(group.id)}
                    onMove={move}
                  />
                );
              })}
            </ol>
          </SortableList>
          <p className="sr-only" role="status">
            {announcement}
          </p>
        </nav>

        <div
          className={
            view === "answers" || (view === "groups" && (mobileEditing || !active))
              ? "min-w-0"
              : "hidden min-w-0 lg:block"
          }
        >
          {view === "answers" ? (
            <BusinessMenuAnswerEditor
              sources={sources}
              source={source}
              choiceId={choiceId}
              targets={targets}
              currency={currency}
              previewGroupIds={previewGroupIds}
              onAnswer={chooseAnswer}
              onChange={(group) => {
                const next = groups.map((entry) => (entry.id === group.id ? group : entry));
                onChange(next);
                followPreview(next, result.selections);
              }}
              onEditGroup={openGroup}
            />
          ) : active ? (
            <section className="grid min-w-0 gap-4" aria-labelledby="setup-choice-group-title">
              <Button
                type="button"
                variant="text"
                className="justify-self-start lg:hidden"
                onClick={() => showView("groups")}
              >
                <Icon name="arrow_back" aria-hidden="true" /> All groups
              </Button>
              <div className="grid gap-1 border-b border-outline-variant pb-3">
                <h3
                  id="setup-choice-group-title"
                  tabIndex={-1}
                  className="text-headline-small wrap-anywhere text-on-surface"
                >
                  {groupName(active, activeIndex)}
                </h3>
                <p className="text-body-medium text-on-surface-variant">
                  {guestChoiceSummary(active)}
                </p>
              </div>
              <GroupEditor
                key={active.id}
                group={active}
                index={activeIndex}
                groups={groups}
                currency={currency}
                errors={errors}
                onUpdate={(patch) =>
                  onChange(
                    groups.map((entry) =>
                      entry.id === active.id ? { ...entry, ...patch } : entry,
                    ),
                  )
                }
                onRemoveChoice={(id) => removeChoice(active, id)}
                onRemove={() => {
                  onChange(groups.filter((entry) => entry.id !== active.id));
                  setEditingGroup(undefined);
                  setMobileEditing(false);
                  focusPanel("setup-optionGroups");
                }}
              />
            </section>
          ) : (
            <Empty className="bg-surface-container-low">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <Icon name="tune" aria-hidden="true" />
                </EmptyMedia>
                <EmptyTitle>Create your first choice group</EmptyTitle>
                <EmptyDescription>
                  Let guests pick a size, choose a preparation, or add extras.
                </EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <div className="flex flex-wrap justify-center gap-2">
                  <Button type="button" variant="tonal" onClick={() => addGroup("variants")}>
                    Sizes or variants
                  </Button>
                  <Button type="button" variant="outlined" onClick={() => addGroup("extras")}>
                    Add-ons
                  </Button>
                </div>
              </EmptyContent>
            </Empty>
          )}
        </div>

        <div
          className={
            view === "preview"
              ? "min-w-0 lg:sticky lg:top-16 lg:max-h-[calc(100dvh-10rem)] lg:overflow-y-auto lg:overscroll-contain"
              : "hidden min-w-0 lg:sticky lg:top-16 lg:block lg:max-h-[calc(100dvh-10rem)] lg:overflow-y-auto lg:overscroll-contain"
          }
        >
          <BusinessMenuGuestPreview
            name={itemName}
            groups={groups}
            startingPrice={startingPrice}
            currency={currency}
            result={result}
            notice={notice}
            resettable={Object.keys(selection).length > 0}
            onSelect={selectInPreview}
            onReset={() => {
              setSelection({});
              setNotice("");
            }}
          />
        </div>
      </div>
    </section>
  );
}

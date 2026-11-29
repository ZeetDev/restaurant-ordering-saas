"use client";

import { useId, useState } from "react";

import { useHaptics } from "@workspace/ui/behavior/haptics";
import { Button } from "@workspace/ui/components/m3e/button";
import { Checkbox } from "@workspace/ui/components/m3e/checkbox";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Label } from "@workspace/ui/components/m3e/label";
import { RadioGroup, RadioGroupItem } from "@workspace/ui/components/m3e/radio-group";

import {
  type BusinessOptionGroup,
  type BusinessOptionSelections,
  resolveBusinessMenuOptions,
} from "@/lib/business-menu-options";
import { currencyDigits, parseBusinessPrice } from "@/lib/business-money";

import { BusinessMoneyValue } from "./business-money-value";
import { SetupValue } from "./owner-setup-fields";

function ChoiceLimit({ min, max }: { min: number; max: number }) {
  if (min === 1 && max === 1) return "Required · Choose one";
  if (min === max)
    return (
      <>
        Required · Choose <SetupValue value={min} />
      </>
    );
  if (min > 0) {
    return (
      <>
        Required · Choose <SetupValue value={min} />–<SetupValue value={max} />
      </>
    );
  }
  return (
    <>
      Optional · Choose up to <SetupValue value={max} />
    </>
  );
}

export function BusinessMenuGuestPreview({
  name,
  groups,
  basePrice,
  startingPrice,
  currency,
  onBack,
}: {
  name: string;
  groups: BusinessOptionGroup[];
  basePrice: string;
  startingPrice: string | null;
  currency: string;
  onBack: () => void;
}) {
  const prefix = useId();
  const { feedback } = useHaptics();
  const [selection, setSelection] = useState<BusinessOptionSelections>({});
  const [notice, setNotice] = useState("");
  const result = resolveBusinessMenuOptions(groups, selection, basePrice, currency);
  const scale = 10 ** currencyDigits(currency);
  const needsPriceChoice = result.visible.some(
    ({ group, selected }) => group.priceMode === "replace" && !selected.length,
  );
  const amount = needsPriceChoice
    ? parseBusinessPrice(startingPrice ?? "", currency)
    : result.totalMinor;
  const blocked = result.visible.some(({ min, max }) => min > max);
  const incomplete = result.visible.some(({ min, selected }) => selected.length < min);

  function select(groupId: string, choices: string[]) {
    const updated = resolveBusinessMenuOptions(
      groups,
      { ...result.selections, [groupId]: choices },
      basePrice,
      currency,
    );
    const removed = result.visible.flatMap(({ group, choices, selected }) =>
      choices
        .filter(
          ({ id }) =>
            group.id !== groupId &&
            selected.includes(id) &&
            !updated.selections[group.id]?.includes(id),
        )
        .map(({ label }) => label.trim() || "An unnamed choice"),
    );
    setSelection(updated.selections);
    setNotice(removed.length ? `Removed ${removed.join(", ")} for this combination.` : "");
    feedback("selection");
  }

  return (
    <aside
      aria-labelledby="setup-menu-choice-preview"
      className="min-w-0 rounded-lg bg-surface-container-low"
    >
      <header className="grid gap-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2
            id="setup-menu-choice-preview"
            tabIndex={-1}
            className="text-title-medium text-on-surface"
          >
            Guest preview
          </h2>
          <Button
            type="button"
            variant="text"
            disabled={!Object.keys(selection).length}
            onClick={() => {
              setSelection({});
              setNotice("");
              feedback("tap");
            }}
          >
            Reset
          </Button>
        </div>
        <p className="text-title-large wrap-anywhere text-on-surface">
          {name.trim() || "Item name"}
        </p>
        <Button
          type="button"
          variant="text"
          className="justify-self-start lg:hidden"
          onClick={onBack}
        >
          <Icon name="arrow_back" aria-hidden="true" /> Back to choices
        </Button>
      </header>
      <div className="sticky top-0 z-10 bg-surface-container-low px-4 pb-3">
        <div
          className="flex flex-wrap items-baseline justify-between gap-2 rounded-md bg-secondary-container p-3 text-on-secondary-container"
          role="status"
          data-menu-preview-total=""
        >
          <span className="text-label-large">
            {needsPriceChoice ? "Starting at" : "Item total"}
          </span>
          <span className="text-title-medium">
            {amount === null ? (
              "Price pending"
            ) : (
              <BusinessMoneyValue amount={amount / scale} currency={currency} />
            )}
          </span>
        </div>
      </div>
      <div className="flex min-w-0 flex-col gap-5 px-4 pb-4">
        {!result.complete && (
          <p className="text-body-small text-on-surface-variant">
            {blocked
              ? "This combination has too few available choices."
              : needsPriceChoice
                ? "Choose an option that sets the item price."
                : incomplete
                  ? "Complete the required choices."
                  : "Check the item and choice prices in the editor."}
          </p>
        )}
        <div role="status" className="sr-only">
          {notice}
        </div>
        <div className="empty:hidden">
          {notice && (
            <p className="rounded-md bg-tertiary-container p-3 text-body-small text-on-tertiary-container">
              {notice}
            </p>
          )}
        </div>
        {result.visible.map(({ group, choices, selected, min, max }) => {
          const title = `${prefix}-${group.id}-title`;
          const hint = `${prefix}-${group.id}-hint`;
          const isRadio = !group.multiple && group.required;
          const rows = choices.map((choice) => {
            const id = `${prefix}-${choice.id}`;
            const isSelected = selected.includes(choice.id);
            const replacesPrice = group.priceMode === "replace";
            const price = parseBusinessPrice(choice.price, currency, !replacesPrice);
            return (
              <Label
                key={choice.id}
                htmlFor={id}
                className="cursor-pointer items-start gap-4 rounded-md bg-surface-container p-3 has-data-checked:bg-secondary-container has-data-checked:text-on-secondary-container"
              >
                <span className="grid min-w-0 flex-1 gap-1">
                  <span className="text-label-large wrap-anywhere">
                    {choice.label.trim() || "Unnamed choice"}
                  </span>
                  {choice.description?.trim() && (
                    <span className="text-body-small wrap-anywhere">
                      {choice.description.trim()}
                    </span>
                  )}
                  <span className="text-label-medium">
                    {price === null ? (
                      "Price pending"
                    ) : price === 0 ? (
                      "Included"
                    ) : (
                      <>
                        {!replacesPrice && "+"}
                        <BusinessMoneyValue amount={price / scale} currency={currency} />
                      </>
                    )}
                  </span>
                </span>
                {isRadio ? (
                  <RadioGroupItem id={id} value={choice.id} />
                ) : (
                  <Checkbox
                    id={id}
                    checked={isSelected}
                    disabled={group.multiple && selected.length >= max && !isSelected}
                    onCheckedChange={(checked) =>
                      select(
                        group.id,
                        checked
                          ? max === 1
                            ? [choice.id]
                            : [...selected, choice.id]
                          : selected.filter((id) => id !== choice.id),
                      )
                    }
                  />
                )}
              </Label>
            );
          });
          return (
            <fieldset
              key={group.id}
              className="grid min-w-0 gap-2 border-t border-outline-variant pt-3"
              aria-describedby={hint}
            >
              <legend id={title} className="text-title-small wrap-anywhere text-on-surface">
                {group.name.trim() || "Unnamed group"}
              </legend>
              <p
                id={hint}
                className={
                  min > max
                    ? "text-body-small text-error"
                    : "text-body-small text-on-surface-variant"
                }
              >
                {min > max ? (
                  "Make more choices available for this combination."
                ) : choices.length ? (
                  <ChoiceLimit min={min} max={max} />
                ) : (
                  "Add a choice in the editor."
                )}
              </p>
              {isRadio ? (
                <RadioGroup
                  aria-labelledby={title}
                  aria-describedby={hint}
                  value={selected[0] ?? ""}
                  onValueChange={(choice) => {
                    if (typeof choice === "string") select(group.id, [choice]);
                  }}
                  className="gap-2"
                >
                  {rows}
                </RadioGroup>
              ) : (
                <div className="grid gap-2">{rows}</div>
              )}
            </fieldset>
          );
        })}
        {!result.visible.length && (
          <p className="text-body-small text-on-surface-variant">
            No choices appear for this configuration.
          </p>
        )}
      </div>
    </aside>
  );
}

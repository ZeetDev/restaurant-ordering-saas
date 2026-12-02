"use client";

import { useId } from "react";

import { Button } from "@workspace/ui/components/m3e/button";
import { Checkbox } from "@workspace/ui/components/m3e/checkbox";
import { Label } from "@workspace/ui/components/m3e/label";
import { RadioGroup, RadioGroupItem } from "@workspace/ui/components/m3e/radio-group";
import { Typography } from "@workspace/ui/components/m3e/typography";

import {
  type BusinessOptionGroup,
  describeBusinessChoiceConditions,
  type resolveBusinessMenuOptions,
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
  startingPrice,
  currency,
  result,
  resettable,
  onSelect,
  onReset,
}: {
  name: string;
  groups: BusinessOptionGroup[];
  startingPrice: string | null;
  currency: string;
  result: ReturnType<typeof resolveBusinessMenuOptions>;
  resettable: boolean;
  onSelect: (groupId: string, choiceIds: string[]) => void;
  onReset: () => void;
}) {
  const prefix = useId();
  const scale = 10 ** currencyDigits(currency);
  const needsPriceChoice = result.visible.some(
    ({ group, selected }) => group.priceMode === "replace" && !selected.length,
  );
  const amount = needsPriceChoice
    ? parseBusinessPrice(startingPrice ?? "", currency)
    : result.totalMinor;
  const blocked = result.visible.some(({ min, max }) => min > max);
  const incomplete = result.visible.some(({ min, selected }) => selected.length < min);

  return (
    <aside aria-label="Guest preview" className="min-w-0 rounded-lg bg-surface-container-low">
      <header className="grid gap-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Typography variant="S1" className="wrap-anywhere text-on-surface">
            {name.trim() || "Item name"}
          </Typography>
          <Button type="button" variant="text" disabled={!resettable} onClick={onReset}>
            Reset choices
          </Button>
        </div>
      </header>
      <div className="sticky top-0 z-10 bg-surface-container-low px-4 pb-3">
        <div
          className="flex flex-wrap items-baseline justify-between gap-2 rounded-md bg-secondary-container p-3 text-on-secondary-container"
          role="status"
          data-menu-preview-total=""
        >
          <Typography as="span" variant="S3">
            {needsPriceChoice ? "Starting at" : "Item total"}
          </Typography>
          <Typography as="span" variant="S2">
            {amount === null ? (
              "Price not set"
            ) : (
              <BusinessMoneyValue amount={amount / scale} currency={currency} />
            )}
          </Typography>
        </div>
      </div>
      <div className="flex min-w-0 flex-col gap-5 px-4 pb-4">
        {!result.complete && (
          <Typography variant="Caption" tone="muted">
            {blocked
              ? "There aren’t enough choices to meet the required minimum."
              : needsPriceChoice
                ? "Select a choice to see the item price."
                : incomplete
                  ? "Make the required choices to complete the preview."
                  : groups.length
                    ? "Check the item price and the prices for each choice."
                    : "Set the item price in Item details."}
          </Typography>
        )}
        {result.visible.map(({ group, choices, selected, min, max, priceRules }) => {
          const title = `${prefix}-${group.id}-title`;
          const hint = `${prefix}-${group.id}-hint`;
          const isRadio = !group.multiple && group.required;
          const rows = choices.map((choice) => {
            const id = `${prefix}-${choice.id}`;
            const isSelected = selected.includes(choice.id);
            const replacesPrice = group.priceMode === "replace";
            const price = parseBusinessPrice(choice.price, currency, !replacesPrice);
            const priceRule = priceRules.get(choice.id);
            return (
              <Label
                key={choice.id}
                htmlFor={id}
                className="cursor-pointer items-start gap-4 rounded-md bg-surface-container p-3 has-data-checked:bg-secondary-container has-data-checked:text-on-secondary-container"
              >
                <span className="grid min-w-0 flex-1 gap-1">
                  <Typography as="span" variant="S3" className="wrap-anywhere">
                    {choice.label.trim() || "Unnamed choice"}
                  </Typography>
                  {priceRule && isSelected && (
                    <Typography as="span" variant="Caption" className="wrap-anywhere">
                      Price applies when {describeBusinessChoiceConditions(priceRule, groups)}.
                    </Typography>
                  )}
                  {choice.description?.trim() && (
                    <Typography as="span" variant="Caption" className="wrap-anywhere">
                      {choice.description.trim()}
                    </Typography>
                  )}
                  <Typography as="span" variant="Caption">
                    {price === null ? (
                      "Price not set"
                    ) : price === 0 ? (
                      "Included"
                    ) : (
                      <>
                        {!replacesPrice && "+"}
                        <BusinessMoneyValue amount={price / scale} currency={currency} />
                      </>
                    )}
                  </Typography>
                </span>
                {isRadio ? (
                  <RadioGroupItem id={id} value={choice.id} />
                ) : (
                  <Checkbox
                    id={id}
                    checked={isSelected}
                    disabled={group.multiple && selected.length >= max && !isSelected}
                    onCheckedChange={(checked) =>
                      onSelect(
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
              <Typography
                as="legend"
                variant="S3"
                id={title}
                className="wrap-anywhere text-on-surface"
              >
                {group.name.trim() || "Unnamed group"}
              </Typography>
              <Typography
                id={hint}
                variant={min > max ? "B2" : "Caption"}
                tone={min > max ? "error" : "muted"}
              >
                {min > max ? (
                  "Show more choices or lower the minimum for this group."
                ) : choices.length ? (
                  <ChoiceLimit min={min} max={max} />
                ) : (
                  "Add a choice to this group."
                )}
              </Typography>
              {isRadio ? (
                <RadioGroup
                  aria-labelledby={title}
                  aria-describedby={hint}
                  value={selected[0] ?? ""}
                  onValueChange={(choice) => {
                    if (typeof choice === "string") onSelect(group.id, [choice]);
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
          <Typography variant="Caption" tone="muted">
            {groups.length
              ? "No choices are shown for these selections."
              : "This item has no customer choices."}
          </Typography>
        )}
      </div>
    </aside>
  );
}

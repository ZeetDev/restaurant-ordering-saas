"use client";

import { useState } from "react";

import { hapticFeedback } from "@workspace/ui/behavior/haptics";
import { QuantityControl } from "@workspace/ui/behavior/quantity-control";
import { SlidingNumber } from "@workspace/ui/behavior/sliding-number";
import { Button } from "@workspace/ui/components/m3e/button";
import { FilterChip } from "@workspace/ui/components/m3e/chip";
import { Icon } from "@workspace/ui/components/m3e/icon";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/m3e/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@workspace/ui/components/m3e/sheet";
import { Typography } from "@workspace/ui/components/m3e/typography";
import { formatMoney } from "@workspace/ui/lib/currency";

import { type CustomerMealPlan, suggestCustomerMeals } from "@/lib/customer-meal-plan";

import type { CustomerMenuData } from "@/data/static/customer-menu";

import { CustomerMenuPhoto } from "./customer-menu-photo";
import { CustomerMoney } from "./customer-money";

const budgets = [400, 550, 750, 1000, 1500].map((amount) => ({
  value: String(amount),
  label: formatMoney(amount),
}));

export function CustomerMealPlanner({
  menu,
  cart,
  itemInstructions,
  onAdd,
}: {
  menu: CustomerMenuData;
  cart: Record<string, number>;
  itemInstructions: Record<string, string>;
  onAdd: (meal: CustomerMealPlan) => boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <Button type="button" variant="tonal" size="sm" onClick={() => hapticFeedback("tap")} />
        }
      >
        <Icon name="auto_awesome" />
        Plan a meal
      </SheetTrigger>
      <SheetContent
        side="bottom"
        className="mx-auto max-h-[calc(100dvh-env(safe-area-inset-top)-0.75rem)] max-w-205 pb-[env(safe-area-inset-bottom)]"
      >
        <MealOptions
          menu={menu}
          cart={cart}
          itemInstructions={itemInstructions}
          onAdd={(meal) => {
            if (!onAdd(meal)) return false;
            setOpen(false);
            return true;
          }}
        />
      </SheetContent>
    </Sheet>
  );
}

function MealOptions({
  menu,
  cart,
  itemInstructions,
  onAdd,
}: {
  menu: CustomerMenuData;
  cart: Record<string, number>;
  itemInstructions: Record<string, string>;
  onAdd: (meal: CustomerMealPlan) => boolean;
}) {
  const [diners, setDiners] = useState(2);
  const [budget, setBudget] = useState("750");
  const [vegetarian, setVegetarian] = useState(false);
  const [mild, setMild] = useState(false);
  const [index, setIndex] = useState(0);
  const [error, setError] = useState(false);
  const meals = suggestCustomerMeals(menu, {
    diners,
    perDiner: Number(budget),
    vegetarian,
    mild,
    cart,
    itemInstructions,
  });
  const meal = meals.length ? meals[index % meals.length] : undefined;

  function changePreference(update: () => void) {
    update();
    setIndex(0);
    setError(false);
    hapticFeedback("selection");
  }

  return (
    <>
      <SheetHeader>
        <SheetTitle>Plan a meal</SheetTitle>
        <SheetDescription>Find dishes for your group and budget.</SheetDescription>
      </SheetHeader>
      <div className="min-h-0 overflow-y-auto overscroll-contain px-4 pb-5 min-[375px]:px-6">
        <div className="grid gap-4 min-[580px]:grid-cols-2">
          <div className="grid content-start gap-2">
            <Typography variant="S3">Guests</Typography>
            <QuantityControl
              label="guest"
              min={1}
              max={8}
              value={diners}
              onValueChange={(value) => changePreference(() => setDiners(value))}
            />
          </div>
          <div className="grid content-start gap-2">
            <Typography as="label" htmlFor="meal-budget" variant="S3">
              Budget per guest
            </Typography>
            <Select
              items={budgets}
              value={budget}
              onValueChange={(value) => {
                if (value) changePreference(() => setBudget(value));
              }}
            >
              <SelectTrigger id="meal-budget" leadingIcon={<Icon name="payments" />}>
                <SelectValue placeholder="Choose a budget" />
              </SelectTrigger>
              <SelectContent>
                {budgets.map(({ value, label }) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div role="group" aria-label="Meal preferences" className="mt-4 flex flex-wrap gap-2">
          <FilterChip
            size="sm"
            icon="eco"
            pressed={vegetarian}
            onPressedChange={(value) => changePreference(() => setVegetarian(value))}
          >
            Vegetarian
          </FilterChip>
          <FilterChip
            size="sm"
            pressed={mild}
            onPressedChange={(value) => changePreference(() => setMild(value))}
          >
            Mild only
          </FilterChip>
        </div>

        {meal ? (
          <section
            aria-labelledby="meal-suggestion-title"
            className="mt-5 rounded-2xl bg-surface-container p-4 text-on-surface"
          >
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
              <Typography as="h3" id="meal-suggestion-title" variant="S1">
                Suggested meal
              </Typography>
              {meals.length > 1 ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setIndex((current) => (current + 1) % meals.length);
                    setError(false);
                    hapticFeedback("selection");
                  }}
                >
                  <Icon name="refresh" />
                  Try another
                </Button>
              ) : null}
            </div>
            <ul className="mt-2 divide-y divide-outline-variant" aria-label="Suggested dishes">
              {meal.lines.map(({ item, quantity }) => (
                <li key={item.id} className="flex items-center gap-3 py-2.5">
                  {item.image ? (
                    <div className="relative size-12 shrink-0 overflow-hidden rounded-md bg-surface-container-high">
                      <CustomerMenuPhoto src={item.image} alt="" sizes="48px" />
                    </div>
                  ) : null}
                  <div className="min-w-0 flex-1">
                    <Typography variant="S3" className="wrap-anywhere">
                      {item.name}
                    </Typography>
                    <Typography variant="Caption" tone="muted">
                      {formatMoney(item.price)} each
                    </Typography>
                  </div>
                  <Typography as="span" variant="S3">
                    <span className="sr-only">Quantity {quantity}</span>
                    <span aria-hidden="true">
                      ×<SlidingNumber value={quantity} />
                    </span>
                  </Typography>
                </li>
              ))}
            </ul>
            <Typography variant="Caption" tone="muted" className="mt-2">
              Estimate includes tax and fees for these dishes.
            </Typography>
            <span className="sr-only" role="status">
              {meal.lines.map(({ item, quantity }) => `${quantity} ${item.name}`).join(", ")}.
              Estimated total {formatMoney(meal.total)}.
            </span>
          </section>
        ) : (
          <div
            role="status"
            className="mt-5 rounded-2xl bg-tertiary-container p-4 text-on-tertiary-container"
          >
            <Typography as="h3" variant="S1">
              No meal matches yet
            </Typography>
            <Typography variant="B2" className="mt-1">
              Try a higher budget, fewer guests, or fewer filters.
            </Typography>
          </div>
        )}
        {error ? (
          <Typography role="alert" variant="B2" tone="error" className="mt-3">
            The cart changed. Review the suggestion before trying again.
          </Typography>
        ) : null}
      </div>
      {meal ? (
        <SheetFooter className="flex-wrap items-center justify-between">
          <div>
            <Typography variant="Caption" tone="muted">
              Meal estimate
            </Typography>
            <Typography as="div" variant="S2">
              <CustomerMoney value={meal.total} />
            </Typography>
          </div>
          <Button onClick={() => setError(!onAdd(meal))}>
            <Icon name="add_shopping_cart" />
            Add meal to cart
          </Button>
        </SheetFooter>
      ) : null}
    </>
  );
}

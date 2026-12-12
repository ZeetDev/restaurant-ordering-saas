"use client";

// @icons local_fire_department sort category tune

import { useEffect, useRef, useState } from "react";

import { hapticFeedback } from "@workspace/ui/behavior/haptics";
import {
  type AppliedFilter,
  AppliedFilterChips,
} from "@workspace/ui/components/m3e/applied-filter-chips";
import { Button } from "@workspace/ui/components/m3e/button";
import {
  type CarouselApi,
  Carousel,
  CarouselContent,
  CarouselItem,
} from "@workspace/ui/components/m3e/carousel";
import { FilterChip } from "@workspace/ui/components/m3e/chip";
import { FilterPanel } from "@workspace/ui/components/m3e/filter-panel";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { ListSearchBar } from "@workspace/ui/components/m3e/list-search-bar";
import { MultiSelectFilter } from "@workspace/ui/components/m3e/multi-select-filter";
import { NumericRangeFilter } from "@workspace/ui/components/m3e/numeric-range-filter";
import { RadioGroup, RadioGroupItem } from "@workspace/ui/components/m3e/radio-group";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@workspace/ui/components/m3e/sheet";
import { SingleSelectFilter } from "@workspace/ui/components/m3e/single-select-filter";
import { Switch } from "@workspace/ui/components/m3e/switch";
import { Typography } from "@workspace/ui/components/m3e/typography";
import { ViewSwitcher } from "@workspace/ui/components/m3e/view-switcher";
import { formatMoney } from "@workspace/ui/lib/currency";

import {
  type CustomerMenuBrowse,
  type CustomerMenuFilters,
  customerMenuPriceMaximum,
  defaultCustomerMenuFilters,
} from "@/lib/customer-menu-discovery";

import type { CustomerMenuData } from "@/data/static/customer-menu";
import {
  customerMenuDietaryOptions,
  customerMenuGroupOptions,
  customerMenuSortOptions,
  customerMenuSpiceOptions,
  customerMenuViews,
} from "@/data/static/customer-menu-controls";

type DishFilters = Omit<CustomerMenuFilters, "sort" | "group">;

const defaultDishFilters: DishFilters = {
  categories: defaultCustomerMenuFilters.categories,
  dietary: defaultCustomerMenuFilters.dietary,
  availableOnly: defaultCustomerMenuFilters.availableOnly,
  spices: defaultCustomerMenuFilters.spices,
  price: defaultCustomerMenuFilters.price,
};

const menuToolTriggerBase =
  "bg-surface-container text-on-surface-variant shadow-none hover:shadow-none aria-expanded:bg-primary aria-expanded:text-on-primary aria-expanded:rounded-full aria-pressed:bg-primary aria-pressed:text-on-primary aria-pressed:rounded-full";

function menuToolTriggerClass(position: "first" | "middle" | "last", active = false) {
  const shape = active
    ? "rounded-full"
    : position === "first"
      ? "rounded-l-[calc(var(--control-height)/2)] rounded-r-sm"
      : position === "last"
        ? "rounded-l-sm rounded-r-[calc(var(--control-height)/2)]"
        : "rounded-sm";
  return `${menuToolTriggerBase} ${shape}`;
}

function MenuOptionSheet<Value extends string>({
  title,
  label,
  icon,
  options,
  value,
  onValueChange,
  position,
  active = false,
}: {
  title: string;
  label: string;
  icon: string;
  options: readonly { value: Value; label: string }[];
  value: Value;
  onValueChange: (value: Value) => void;
  position: "first" | "middle" | "last";
  active?: boolean;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (next) hapticFeedback("selection");
        setOpen(next);
      }}
    >
      <SheetTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={label}
            aria-pressed={active}
            className={menuToolTriggerClass(position, active)}
          />
        }
      >
        <Icon name={icon} />
      </SheetTrigger>
      <SheetContent
        side="bottom"
        className="mx-auto max-h-[calc(100dvh-env(safe-area-inset-top)-0.75rem)] max-w-205"
        aria-describedby={undefined}
      >
        <SheetHeader className="shrink-0">
          <SheetTitle>{title}</SheetTitle>
        </SheetHeader>
        <div className="min-h-0 overflow-y-auto overscroll-contain px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          <RadioGroup
            aria-label={title}
            value={value}
            className="gap-1"
            onValueChange={(next) => {
              if (next === null) return;
              hapticFeedback("selection");
              onValueChange(next as Value);
              setOpen(false);
            }}
          >
            {options.map((option) => {
              const id = `${title}-${option.value}`;
              return (
                <label
                  key={option.value}
                  htmlFor={id}
                  className="flex min-h-14 cursor-pointer items-center justify-between gap-3 rounded-xl px-1 py-2"
                >
                  <Typography as="span" variant="B1">
                    {option.label}
                  </Typography>
                  <RadioGroupItem id={id} value={option.value} />
                </label>
              );
            })}
          </RadioGroup>
        </div>
      </SheetContent>
    </Sheet>
  );
}

export function CustomerMenuControls({
  data,
  browse,
  changeBrowse,
}: {
  data: CustomerMenuData;
  browse: CustomerMenuBrowse;
  changeBrowse: (update: Partial<CustomerMenuBrowse>) => void;
}) {
  const search = useRef<HTMLInputElement>(null);
  const [categoryCarousel, setCategoryCarousel] = useState<CarouselApi>();
  const maximum = Math.max(customerMenuPriceMaximum(data), browse.price?.[1] ?? 0);
  const categoryOptions = data.categories
    .filter(({ id }) =>
      data.items.some((item) => item.visible !== false && item.categoryIds.includes(id)),
    )
    .map(({ id, label }) => ({ value: id, label }));
  const selectedCategoryIndex =
    browse.categories.length === 0
      ? 0
      : categoryOptions.findIndex(({ value }) => value === browse.categories[0]) + 1;

  useEffect(() => {
    if (!categoryCarousel || selectedCategoryIndex < 0) return;
    categoryCarousel.scrollTo(selectedCategoryIndex);
  }, [categoryCarousel, selectedCategoryIndex]);

  const applied: AppliedFilter[] = [];
  if (browse.query.trim())
    applied.push({
      id: "search",
      label: `Search: ${browse.query.trim()}`,
      onRemove: () => changeBrowse({ query: "" }),
    });
  for (const id of browse.categories)
    applied.push({
      id: `category:${id}`,
      label: data.categories.find((category) => category.id === id)?.label ?? id,
      onRemove: () =>
        changeBrowse({ categories: browse.categories.filter((value) => value !== id) }),
    });
  if (browse.dietary !== "all")
    applied.push({
      id: "dietary",
      label: browse.dietary,
      onRemove: () => changeBrowse({ dietary: "all" }),
    });
  if (browse.availableOnly)
    applied.push({
      id: "available",
      label: "Available now",
      onRemove: () => changeBrowse({ availableOnly: false }),
    });
  for (const spice of browse.spices)
    applied.push({
      id: `spice:${spice}`,
      label: `${spice} spice`,
      onRemove: () => changeBrowse({ spices: browse.spices.filter((value) => value !== spice) }),
    });
  if (browse.price)
    applied.push({
      id: "price",
      label: `${formatMoney(browse.price[0])}–${formatMoney(browse.price[1])}`,
      onRemove: () => changeBrowse({ price: null }),
    });
  if (browse.sort !== "menu")
    applied.push({
      id: "sort",
      label: customerMenuSortOptions.find(({ value }) => value === browse.sort)!.label,
      onRemove: () => changeBrowse({ sort: "menu" }),
    });
  if (browse.group !== "category")
    applied.push({
      id: "group",
      label: customerMenuGroupOptions.find(({ value }) => value === browse.group)!.label,
      onRemove: () => changeBrowse({ group: "category" }),
    });

  const filtersActive =
    browse.categories.length > 0 ||
    browse.dietary !== defaultDishFilters.dietary ||
    browse.availableOnly ||
    browse.spices.length > 0 ||
    browse.price !== null;
  const sortActive = browse.sort !== "menu";
  const groupActive = browse.group !== "category";

  return (
    <div className="space-y-3" aria-label="Find a dish" role="group">
      <ListSearchBar
        ref={search}
        id="menu-search"
        label="Search the menu"
        placeholder="Paneer, rice or mint"
        value={browse.query}
        onValueChange={(query) => changeBrowse({ query })}
      />
      <Carousel
        opts={{ align: "center", dragFree: true, containScroll: "trimSnaps" }}
        setApi={setCategoryCarousel}
        aria-label="Menu categories"
        edgeFade={{ width: 48 }}
        className="-mx-4 px-4 py-1 min-[375px]:-mx-5 min-[375px]:px-5 sm:-mx-6 sm:px-6"
      >
        <CarouselContent className="-ml-2">
          <CarouselItem className="basis-auto pl-2">
            <FilterChip
              pressed={!browse.categories.length}
              onPressedChange={(pressed) => {
                if (pressed) {
                  changeBrowse({ categories: [] });
                  hapticFeedback("selection");
                }
              }}
            >
              All dishes
            </FilterChip>
          </CarouselItem>
          {categoryOptions.map(({ value, label }) => (
            <CarouselItem key={value} className="basis-auto pl-2">
              <FilterChip
                pressed={browse.categories.includes(value)}
                onPressedChange={(pressed) => {
                  changeBrowse({
                    categories: pressed
                      ? [value]
                      : browse.categories.filter((id) => id !== value),
                  });
                  hapticFeedback("selection");
                }}
              >
                {label}
              </FilterChip>
            </CarouselItem>
          ))}
        </CarouselContent>
      </Carousel>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Menu tools"
            className="inline-flex w-fit items-center gap-0.5"
          >
          <FilterPanel<DishFilters>
            title="Find your dish"
            triggerLabel="Filters"
            iconOnly
            triggerVariant="ghost"
            triggerPressed={filtersActive}
            triggerClassName={menuToolTriggerClass("first", filtersActive)}
            side="bottom"
            contentClassName="mx-auto max-h-[calc(100dvh-env(safe-area-inset-top)-0.75rem)] max-w-205"
            value={{
              categories: browse.categories,
              dietary: browse.dietary,
              availableOnly: browse.availableOnly,
              spices: browse.spices,
              price: browse.price,
            }}
            defaultValue={defaultDishFilters}
            onApply={changeBrowse}
          >
            {(draft, setDraft) => (
              <div className="flex w-full min-w-0 flex-col gap-8">
                <section aria-label="Dish preferences" className="grid w-full min-w-0 gap-3">
                  <div className="grid w-full min-w-0 grid-cols-1 gap-3 min-[400px]:grid-cols-2">
                    <div className="min-w-0 min-[400px]:col-span-2">
                      <MultiSelectFilter
                        label="Categories"
                        icon="restaurant"
                        placeholder="All categories"
                        options={categoryOptions}
                        value={draft.categories}
                        onValueChange={(categories) =>
                          setDraft((current) => ({ ...current, categories }))
                        }
                      />
                    </div>
                    <SingleSelectFilter
                      label="Dietary preference"
                      icon="eco"
                      placeholder="All dishes"
                      options={customerMenuDietaryOptions}
                      value={draft.dietary}
                      onValueChange={(dietary) =>
                        setDraft((current) => ({ ...current, dietary }))
                      }
                    />
                    <MultiSelectFilter
                      label="Spice level"
                      icon="local_fire_department"
                      placeholder="Any spice level"
                      options={customerMenuSpiceOptions}
                      value={draft.spices}
                      onValueChange={(spices) =>
                        setDraft((current) => ({ ...current, spices }))
                      }
                    />
                  </div>
                  <label
                    htmlFor="menu-available-only"
                    className="flex min-h-14 w-full min-w-0 items-center justify-between gap-3 rounded-xl bg-surface-container px-4 py-3"
                  >
                    <span className="min-w-0">
                      <Typography as="span" variant="B1">
                        Available now
                      </Typography>
                      <Typography as="span" variant="Caption" tone="muted" className="mt-0.5 block">
                        Hide sold-out dishes
                      </Typography>
                    </span>
                    <Switch
                      id="menu-available-only"
                      icons
                      checked={draft.availableOnly}
                      onCheckedChange={(availableOnly) => {
                        setDraft((current) => ({ ...current, availableOnly }));
                        hapticFeedback("selection");
                      }}
                    />
                  </label>
                </section>

                <section aria-label="Price" className="grid w-full min-w-0 gap-2">
                  <NumericRangeFilter
                    label="Price per dish (INR)"
                    min={0}
                    max={maximum}
                    value={draft.price ?? [0, maximum]}
                    onValueChange={(price) =>
                      setDraft((current) => ({
                        ...current,
                        price: price[0] === 0 && price[1] === maximum ? null : price,
                      }))
                    }
                  />
                  <Typography variant="Caption" tone="muted">
                    Before extras and bill charges.
                  </Typography>
                </section>
              </div>
            )}
          </FilterPanel>
          <MenuOptionSheet
            title="Sort by"
            label="Sort by"
            icon="sort"
            position="middle"
            active={sortActive}
            options={customerMenuSortOptions}
            value={browse.sort}
            onValueChange={(sort) => changeBrowse({ sort })}
          />
          <MenuOptionSheet
            title="Group by"
            label="Group by"
            icon="category"
            position="last"
            active={groupActive}
            options={customerMenuGroupOptions}
            value={browse.group}
            onValueChange={(group) => changeBrowse({ group })}
          />
          </div>
        </div>
        <ViewSwitcher
          label="Dish layout"
          value={browse.view}
          options={customerMenuViews}
          onValueChange={(view) => changeBrowse({ view, limit: browse.limit })}
        />
      </div>
      <AppliedFilterChips filters={applied} fallbackFocus={search} />
    </div>
  );
}

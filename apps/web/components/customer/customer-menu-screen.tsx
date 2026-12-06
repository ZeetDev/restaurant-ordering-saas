"use client";

import { useState } from "react";
import Link from "next/link";

import { hapticFeedback } from "@workspace/ui/behavior/haptics";
import { QuantityControl } from "@workspace/ui/behavior/quantity-control";
import { SlidingNumber } from "@workspace/ui/behavior/sliding-number";
import { Button } from "@workspace/ui/components/m3e/button";
import { FilterChip } from "@workspace/ui/components/m3e/chip";
import { Icon } from "@workspace/ui/components/m3e/icon";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@workspace/ui/components/m3e/input-group";
import { Shape } from "@workspace/ui/components/m3e/shape";
import { ToggleGroup, ToggleGroupItem } from "@workspace/ui/components/m3e/toggle-group";
import { Typography } from "@workspace/ui/components/m3e/typography";
import { formatMoney } from "@workspace/ui/lib/currency";

import { useCustomerCart, useCustomerMenu } from "@/lib/customer-cart";
import { adjustCustomerCartQuantity, getCustomerCartSummary } from "@/lib/customer-cart-summary";
import type { CustomerMealPlan } from "@/lib/customer-meal-plan";

import { CustomerAppShell } from "@/components/layout/app-shell";

import { customerCartPricing } from "@/data/static/customer-cart";
import { customerFeaturedDishes } from "@/data/static/customer-home";
import { customerMenu } from "@/data/static/customer-menu";
import { type CustomerMenuData, type MenuItem } from "@/data/static/customer-menu";

import { CustomerBottomBar } from "./customer-bottom-bar";
import { CustomerMealPlanner } from "./customer-meal-planner";
import { useCustomerMenuBrowse } from "./customer-menu-browse";
import { CustomerMenuPhoto } from "./customer-menu-photo";
import { CustomerTopBar } from "./customer-top-bar";

import styles from "./customer-menu-screen.module.css";

const menuPrice = (price: number) => formatMoney(price).replace(/\.00$/, "");
const dishLink = (base: string, id: string) => `${base}/items/${encodeURIComponent(id)}?from=menu`;

function FeaturedDish({ item, image, base }: { item: MenuItem; image: string; base: string }) {
  return (
    <section
      aria-label="Featured dish"
      className={`${styles.spotlight} min-w-0 overflow-hidden rounded-3xl bg-primary-container text-on-primary-container`}
    >
      <div className="z-1 min-w-0 py-4 ps-4 sm:py-6 sm:ps-6">
        <Typography variant="S3" className="mb-1">
          Featured dish
        </Typography>
        <Typography as="h2" variant="H2" className="wrap-anywhere text-pretty">
          {item.name}
        </Typography>
        <Typography variant="B2" className="mt-1">
          {menuPrice(item.basePrice ?? item.price)}
        </Typography>
        <Typography variant="B2" className="mt-2 hidden max-w-[26ch] min-[660px]:block">
          {item.description}
        </Typography>
        <div className="mt-3">
          <Button
            nativeButton={false}
            role="link"
            render={<Link href={dishLink(base, item.id)} />}
            size="sm"
          >
            View dish
            <Icon name="arrow_forward" />
          </Button>
        </div>
      </div>
      <div className={styles.spotlightArt}>
        <Shape
          name="9-sided-cookie"
          aria-hidden="true"
          className="bg-on-primary-container/12 motion-reduce:transition-none"
        />
        <CustomerMenuPhoto
          src={image}
          alt={item.imageAlt}
          className="object-contain"
          sizes="(max-width: 420px) 46vw, (max-width: 820px) 48vw, 405px"
          eager
        />
      </div>
    </section>
  );
}

function MenuDish({
  item,
  base,
  view,
  quantity,
  onChangeQuantity,
}: {
  item: MenuItem;
  base: string;
  view: "photos" | "compact";
  quantity: number;
  onChangeQuantity: (delta: 1 | -1) => void;
}) {
  const href = dishLink(base, item.id);
  const configurable = !!item.optionGroups?.length;
  return (
    <li className="min-w-0">
      <article
        className={`${styles.dish} relative h-full min-w-0 rounded-2xl bg-surface-container-low p-3 sm:p-4`}
      >
        <Typography
          as={Link}
          href={href}
          tone="link"
          variant="S2"
          aria-label={`View ${item.name}`}
          className="absolute inset-0 z-1 rounded-2xl"
        />
        {item.image ? (
          <div
            className={`${styles.dishImage} relative overflow-hidden rounded-xl bg-surface-container-high`}
          >
            <CustomerMenuPhoto
              src={item.image}
              alt={item.imageAlt}
              className="object-contain p-1"
              sizes={view === "photos" ? "(max-width: 671px) 28vw, 365px" : "132px"}
            />
          </div>
        ) : null}
        <div className={`${styles.dishInfo} min-w-0`}>
          <Typography as="h3" variant="S2" className="mb-1 wrap-anywhere">
            {item.name}
          </Typography>
          {view === "photos" && (
            <Typography variant="B2" tone="muted" className="wrap-anywhere">
              {item.description}
            </Typography>
          )}
          <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
            <Typography
              as="span"
              variant="Caption"
              tone="muted"
              className="inline-flex items-center gap-1"
            >
              <Icon name={item.dietaryLabel === "Vegetarian" ? "eco" : "restaurant"} size={14} />
              {item.dietaryLabel}
            </Typography>
            {item.spiceLabel === "Hot" || item.customerLabel ? (
              <Typography as="span" variant="Caption" tone="muted">
                {item.spiceLabel === "Hot" ? "Hot" : item.customerLabel}
              </Typography>
            ) : null}
          </div>
        </div>
        <div
          className={`${styles.dishActions} flex min-w-0 flex-wrap items-center justify-between gap-x-2 gap-y-1`}
        >
          <Typography as="span" variant="S2">
            {menuPrice(item.basePrice ?? item.price)}
          </Typography>
          <div className="relative z-2">
            {!item.available ? (
              <Typography as="span" variant="S3" className="text-error">
                Sold out
              </Typography>
            ) : configurable ? (
              <Button
                size="sm"
                variant="tonal"
                nativeButton={false}
                role="link"
                render={<Link href={href} />}
                aria-label={`Choose options for ${item.name}`}
              >
                Options
                <Icon name="chevron_right" />
              </Button>
            ) : quantity ? (
              <QuantityControl
                label={item.name}
                max={customerCartPricing.maximumItemQuantity}
                value={quantity}
                onValueChange={(value) => onChangeQuantity(value > quantity ? 1 : -1)}
              />
            ) : (
              <Button
                aria-label={`Add ${item.name}`}
                type="button"
                variant="tonal"
                size="icon-sm"
                onClick={() => onChangeQuantity(1)}
              >
                <Icon name="add" />
              </Button>
            )}
          </div>
        </div>
      </article>
    </li>
  );
}

export function CustomerMenuScreen({
  data: initialData,
  restaurantSlug,
}: {
  data: CustomerMenuData;
  restaurantSlug: string;
}) {
  const data = useCustomerMenu(initialData, restaurantSlug);
  const { browse, changeBrowse } = useCustomerMenuBrowse(restaurantSlug);
  const { cart, itemInstructions, setCart } = useCustomerCart(restaurantSlug);
  const [announcement, setAnnouncement] = useState("");
  const base = `/r/${restaurantSlug}`;
  const { query, vegetarian, view } = browse;
  const category = data.categories.find(({ id }) => id === browse.category);
  const terms = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);

  const visibleItems = data.items.filter((item) => {
    if (item.visible === false || (category && !item.categoryIds.includes(category.id)))
      return false;
    if (vegetarian && item.dietaryLabel !== "Vegetarian") return false;
    const text = [item.name, item.description, item.dietaryLabel, ...item.tags]
      .join(" ")
      .toLocaleLowerCase();
    return terms.every((term) => text.includes(term));
  });
  const featuredItems =
    !category && !terms.length && !vegetarian
      ? visibleItems.filter((item) => item.available && item.image)
      : [];
  const featuredItem =
    customerFeaturedDishes
      .map(({ id }) => featuredItems.find((item) => item.id === id))
      .find(Boolean) ?? featuredItems[0];
  const useFixtureArt =
    featuredItem &&
    customerMenu.items.some(
      ({ id, image }) => id === featuredItem.id && image === featuredItem.image,
    );
  const featuredImage =
    (useFixtureArt && customerFeaturedDishes.find(({ id }) => id === featuredItem.id)?.image) ||
    featuredItem?.image;
  const sections =
    category || terms.length
      ? [
          {
            id: "results",
            heading: terms.length ? "Search results" : category?.label,
            items: visibleItems,
          },
        ]
      : data.categories
          .map((group) => ({
            id: group.id,
            heading: group.label,
            items: visibleItems.filter(
              (item) =>
                (item.categoryIds.find(
                  (id) => id !== "popular" && data.categories.some((entry) => entry.id === id),
                ) ?? item.categoryIds[0]) === group.id,
            ),
          }))
          .filter((group) => group.items.length > 0);
  const { total } = getCustomerCartSummary(data.items, cart, data.billing);
  const cartItemCount = Object.values(cart).reduce((sum, quantity) => sum + quantity, 0);

  function updateQuantity(item: MenuItem, delta: 1 | -1) {
    if (!item.available) return;
    let quantity = 0;
    setCart((current) => {
      const next = adjustCustomerCartQuantity(current, item.id, delta);
      quantity = next[item.id] ?? 0;
      return next;
    });
    hapticFeedback("selection");
    setAnnouncement(
      quantity ? `${item.name}, quantity ${quantity}.` : `${item.name} removed from your cart.`,
    );
  }

  function addMeal(meal: CustomerMealPlan) {
    let added = false;
    setCart((current) => {
      if (
        meal.lines.some(
          ({ item, quantity }) =>
            (current[item.id] ?? 0) + quantity > customerCartPricing.maximumItemQuantity,
        )
      )
        return current;
      added = true;
      const next = { ...current };
      for (const { item, quantity } of meal.lines)
        next[item.id] = (current[item.id] ?? 0) + quantity;
      return next;
    });
    if (added) {
      setAnnouncement("Suggested meal added to your cart.");
      hapticFeedback("success");
    }
    return added;
  }

  return (
    <div className="min-h-dvh bg-surface-container">
      <CustomerAppShell
        header={<CustomerTopBar restaurantSlug={restaurantSlug} />}
        bottomNavigation={
          <CustomerBottomBar
            restaurantSlug={restaurantSlug}
            cartItemCount={cartItemCount}
            cartTotal={total}
          />
        }
      >
        <div
          id="menu"
          className="scroll-mt-24 space-y-5 px-4 pt-4 pb-8 min-[375px]:px-5 sm:space-y-6 sm:px-6 sm:pt-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Typography as="h1" variant="H1">
              Menu
            </Typography>
            <CustomerMealPlanner
              menu={data}
              cart={cart}
              itemInstructions={itemInstructions}
              onAdd={addMeal}
            />
          </div>
          <div className="space-y-3">
            <Typography as="label" htmlFor="menu-search" className="sr-only">
              Search the menu
            </Typography>
            <InputGroup>
              <InputGroupAddon>
                <Icon name="search" />
              </InputGroupAddon>
              <InputGroupInput
                id="menu-search"
                type="search"
                placeholder="Search dishes or ingredients"
                autoComplete="off"
                className="[&::-webkit-search-cancel-button]:hidden"
                value={query}
                onChange={(event) => changeBrowse({ query: event.target.value })}
              />
              {query ? (
                <InputGroupAddon align="inline-end">
                  <InputGroupButton
                    aria-label="Clear search"
                    size="icon-sm"
                    onClick={() => {
                      changeBrowse({ query: "" });
                      document.getElementById("menu-search")?.focus();
                    }}
                  >
                    <Icon name="close" />
                  </InputGroupButton>
                </InputGroupAddon>
              ) : null}
            </InputGroup>
            <div
              role="group"
              aria-label="Menu categories"
              className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1 min-[375px]:-mx-5 min-[375px]:px-5 sm:-mx-6 sm:px-6"
            >
              {[{ id: null, label: "All dishes" }, ...data.categories].map(({ id, label }) => (
                <FilterChip
                  key={id ?? "all"}
                  size="sm"
                  pressed={(category?.id ?? null) === id}
                  onPressedChange={(pressed) => {
                    if (!pressed) return;
                    changeBrowse({ category: id });
                    hapticFeedback("selection");
                  }}
                >
                  {label}
                </FilterChip>
              ))}
            </div>
          </div>

          {featuredItem && featuredImage ? (
            <FeaturedDish item={featuredItem} image={featuredImage} base={base} />
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <FilterChip
              icon="eco"
              size="sm"
              pressed={vegetarian}
              onPressedChange={(value) => {
                changeBrowse({ vegetarian: value });
                hapticFeedback("selection");
              }}
            >
              Vegetarian
            </FilterChip>
            <ToggleGroup
              aria-label="Dish layout"
              spacing={0}
              size="sm"
              value={[view]}
              onValueChange={(values) => {
                const next = values[0];
                if (next !== "photos" && next !== "compact") return;
                changeBrowse({ view: next });
                hapticFeedback("selection");
              }}
            >
              <ToggleGroupItem value="photos" aria-label="Photo view">
                <Icon name="grid_view" />
              </ToggleGroupItem>
              <ToggleGroupItem value="compact" aria-label="Compact list">
                <Icon name="list" />
              </ToggleGroupItem>
            </ToggleGroup>
          </div>

          <span className="sr-only" role="status">
            {visibleItems.length} {visibleItems.length === 1 ? "dish" : "dishes"}
          </span>
          {visibleItems.length === 0 ? (
            <section className="grid justify-items-start gap-2 rounded-2xl bg-surface-container p-5">
              <Icon name="search_off" className="text-primary" />
              <Typography as="h2" variant="S1">
                No dishes found
              </Typography>
              <Typography variant="B2" tone="muted">
                Try another search or clear your filters.
              </Typography>
              <Button
                variant="tonal"
                size="sm"
                onClick={() => changeBrowse({ query: "", category: null, vegetarian: false })}
              >
                Clear filters
              </Button>
            </section>
          ) : (
            sections.map((section) => (
              <section
                key={section.id}
                aria-labelledby={`menu-category-${section.id}`}
                className="space-y-3"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
                  <Typography as="h2" id={`menu-category-${section.id}`} variant="S1">
                    {section.heading}
                  </Typography>
                  <Typography as="div" variant="Caption" tone="muted">
                    <span className="sr-only">{section.items.length}</span>
                    <span aria-hidden="true">
                      <SlidingNumber value={section.items.length} />
                    </span>{" "}
                    {section.items.length === 1 ? "dish" : "dishes"}
                  </Typography>
                </div>
                <ul className={styles.rack} data-view={view}>
                  {section.items.map((item) => (
                    <MenuDish
                      key={item.id}
                      item={item}
                      base={base}
                      view={view}
                      quantity={cart[item.id] ?? 0}
                      onChangeQuantity={(delta) => updateQuantity(item, delta)}
                    />
                  ))}
                </ul>
              </section>
            ))
          )}
        </div>
        <span className="sr-only" role="status">
          {announcement}
        </span>
      </CustomerAppShell>
    </div>
  );
}

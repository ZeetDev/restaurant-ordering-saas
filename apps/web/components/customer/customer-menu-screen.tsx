"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

import { hapticFeedback } from "@workspace/ui/behavior/haptics";
import { SlidingNumber } from "@workspace/ui/behavior/sliding-number";
import { Button } from "@workspace/ui/components/m3e/button";
import { LoadMore } from "@workspace/ui/components/m3e/load-more";
import { NoResultsState } from "@workspace/ui/components/m3e/no-results-state";
import { Shape } from "@workspace/ui/components/m3e/shape";
import { Typography } from "@workspace/ui/components/m3e/typography";
import { formatMoney } from "@workspace/ui/lib/currency";

import { useCustomerCart, useCustomerMenu } from "@/lib/customer-cart";
import { getCustomerCartPreviews, getCustomerCartSummary } from "@/lib/customer-cart-summary";
import type { CustomerMealPlan } from "@/lib/customer-meal-plan";
import {
  customerMenuResults,
  customerMenuSections,
  defaultCustomerMenuFilters,
  limitCustomerMenuSections,
} from "@/lib/customer-menu-discovery";

import { CustomerAppShell } from "@/components/layout/app-shell";

import { customerCartPricing } from "@/data/static/customer-cart";
import { customerFeaturedDishes } from "@/data/static/customer-home";
import { customerMenu } from "@/data/static/customer-menu";
import { type CustomerMenuData, type MenuItem } from "@/data/static/customer-menu";
import { customerMenuBatchSize } from "@/data/static/customer-menu-controls";

import { CustomerBottomBar } from "./customer-bottom-bar";
import { CustomerMealPlanner } from "./customer-meal-planner";
import { useCustomerMenuBrowse } from "./customer-menu-browse";
import {
  menuBrowseCardStyles,
  MenuBrowseGridCard,
  MenuBrowseListCard,
  menuItemToBrowseDish,
} from "./customer-menu-browse-card";
import { CustomerMenuControls } from "./customer-menu-controls";
import { CustomerMenuPhoto } from "./customer-menu-photo";
import styles from "./customer-menu-screen.module.css";
import { CustomerTopBar } from "./customer-top-bar";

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
        <Typography as="h2" variant="H2" className="text-pretty wrap-anywhere">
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
  const { query, view } = browse;
  const visibleItems = customerMenuResults(data, browse);
  const featuredItems =
    !browse.categories.length &&
    !query.trim() &&
    browse.dietary === "all" &&
    !browse.availableOnly &&
    !browse.spices.length &&
    !browse.price &&
    browse.sort === "menu" &&
    browse.group === "category"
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
  const sections = customerMenuSections(data, visibleItems, browse.group);
  const loadedSections = limitCustomerMenuSections(sections, browse.limit);
  const loadFocus = useRef<string | null>(null);
  useEffect(() => {
    if (loadFocus.current) {
      document.getElementById(`menu-dish-${encodeURIComponent(loadFocus.current)}`)?.focus();
      loadFocus.current = null;
    }
  }, [browse.limit]);
  const { total } = getCustomerCartSummary(data.items, cart, data.billing);
  const cartItemCount = Object.values(cart).reduce((sum, quantity) => sum + quantity, 0);
  const { previews: cartPreviews, overflow: cartOverflow } = getCustomerCartPreviews(
    data.items,
    cart,
  );

  function setItemQuantity(item: MenuItem, quantity: number) {
    if (!item.available || item.optionGroups?.length) return;
    const nextQuantity = Math.max(0, Math.min(customerCartPricing.maximumItemQuantity, quantity));
    setCart((current) => {
      const next = { ...current };
      if (nextQuantity <= 0) delete next[item.id];
      else next[item.id] = nextQuantity;
      return next;
    });
    hapticFeedback("selection");
    setAnnouncement(
      nextQuantity
        ? `${item.name}, quantity ${nextQuantity}.`
        : `${item.name} removed from your cart.`,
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
            activeItem="menu"
            cartItemCount={cartItemCount}
            cartTotal={total}
            cartPreviews={cartPreviews}
            cartOverflow={cartOverflow}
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

          {featuredItem && featuredImage ? (
            <FeaturedDish item={featuredItem} image={featuredImage} base={base} />
          ) : null}

          <CustomerMenuControls data={data} browse={browse} changeBrowse={changeBrowse} />

          <div id="menu-results" className="space-y-5 sm:space-y-6">
            {visibleItems.length === 0 ? (
              <NoResultsState
                title="No dishes found"
                description="Try another search or clear your filters."
                headingAs="h2"
                action={
                  <Button
                    variant="tonal"
                    onClick={() => {
                      changeBrowse({ ...defaultCustomerMenuFilters, query: "" });
                      document.getElementById("menu-search")?.focus();
                      hapticFeedback("selection");
                    }}
                  >
                    Clear filters
                  </Button>
                }
              />
            ) : (
              loadedSections.map((section) => (
                <section
                  key={section.id}
                  aria-labelledby={`menu-category-${encodeURIComponent(section.id)}`}
                  className="space-y-3"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
                    <Typography
                      as="h2"
                      id={`menu-category-${encodeURIComponent(section.id)}`}
                      variant="S1"
                    >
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
                  <ul
                    className={
                      view === "photos"
                        ? menuBrowseCardStyles.gridRack
                        : menuBrowseCardStyles.listRack
                    }
                  >
                    {section.items.map((item) => {
                      const dish = menuItemToBrowseDish(item, dishLink(base, item.id));
                      const quantity = cart[item.id] ?? 0;
                      const Card = view === "photos" ? MenuBrowseGridCard : MenuBrowseListCard;
                      return (
                        <li key={item.id} className="min-w-0">
                          <Card
                            dish={dish}
                            quantity={quantity}
                            linkId={`menu-dish-${encodeURIComponent(item.id)}`}
                            onAdd={() => setItemQuantity(item, 1)}
                            onChangeQuantity={(value) => setItemQuantity(item, value)}
                          />
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))
            )}
          </div>
          {visibleItems.length > customerMenuBatchSize && (
            <div className="flex justify-center">
              <LoadMore
                hasMore={browse.limit < visibleItems.length}
                controls="menu-results"
                onLoadMore={() => {
                  loadFocus.current =
                    sections.flatMap((section) => section.items)[browse.limit]?.id ?? null;
                  changeBrowse({ limit: browse.limit + customerMenuBatchSize });
                }}
              />
            </div>
          )}
        </div>
        <span className="sr-only" role="status">
          {announcement}
        </span>
      </CustomerAppShell>
    </div>
  );
}

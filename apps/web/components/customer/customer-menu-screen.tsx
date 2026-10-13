"use client";

import { useMemo, useState } from "react";
import Image from "next/image";

import { CustomerAppShell } from "@workspace/ui/components/app-shell";
import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";
import { QuantityControl } from "@workspace/ui/components/quantity-control";
import { SlidingNumber } from "@workspace/ui/components/sliding-number";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@workspace/ui/components/tabs";
import { Description, Text } from "@workspace/ui/components/typography";
import { Search, SearchX, X } from "lucide-react";

import { useCustomerCart } from "@/lib/customer-cart";

import type { CustomerMenuData, MenuItem } from "@/data/static/customer-menu";

import { CustomerBottomBar } from "./customer-bottom-bar";
import { CustomerTopBar } from "./customer-top-bar";

type CustomerMenuScreenProps = {
  data: CustomerMenuData;
  restaurantSlug: string;
};

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const spiceBadgeVariants = {
  Mild: "mild",
  Medium: "medium",
  Hot: "hot",
} as const;

function centerCategoryTab(tab: HTMLElement) {
  const list = tab.closest<HTMLElement>('[role="tablist"]');
  if (!list || list.scrollWidth <= list.clientWidth) return;
  const tabBounds = tab.getBoundingClientRect();
  const listBounds = list.getBoundingClientRect();
  const left =
    list.scrollLeft + tabBounds.left - listBounds.left - (list.clientWidth - tabBounds.width) / 2;
  list.scrollTo({
    left: Math.max(0, Math.min(left, list.scrollWidth - list.clientWidth)),
    behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
  });
}

function MenuItemCard({
  item,
  quantity,
  eager,
  onAdd,
  onRemove,
}: {
  item: MenuItem;
  quantity: number;
  eager: boolean;
  onAdd: () => void;
  onRemove: () => void;
}) {
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <article
      data-slot="customer-menu-card"
      className="grid grid-cols-[7rem_minmax(0,1fr)] items-start gap-2 rounded-card border border-border/70 bg-card p-3 min-[400px]:gap-x-4 min-[400px]:p-4"
    >
      {!imageFailed ? (
        <div
          data-slot="customer-menu-photo"
          className="relative col-start-1 row-span-2 row-start-1 aspect-square w-full overflow-hidden rounded-inset bg-muted"
        >
          <Image
            fill
            alt={item.imageAlt}
            className="object-cover"
            loading={eager ? "eager" : "lazy"}
            sizes="112px"
            src={item.image}
            onError={() => setImageFailed(true)}
          />
        </div>
      ) : null}

      <div
        data-slot="customer-menu-content"
        className={`row-start-1 min-w-0 ${imageFailed ? "col-span-2 col-start-1" : "col-start-2"}`}
      >
        <Text as="h3" variant="heading">
          {item.name}
        </Text>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
          <Badge variant={item.dietaryLabel === "Vegetarian" ? "vegetarian" : "nonVegetarian"}>
            {item.dietaryLabel}
          </Badge>
          <Badge variant={spiceBadgeVariants[item.spiceLabel]}>{item.spiceLabel}</Badge>
        </div>
      </div>

      <div
        data-slot="customer-menu-actions"
        className={`min-w-0 ${imageFailed ? "col-span-2 col-start-1" : "col-start-2"}`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Text as="p" variant="heading" weight="bold" numeric>
            {currency.format(item.price)}
          </Text>

          {!item.available ? (
            <Button disabled type="button" variant="outline">
              Sold out
            </Button>
          ) : (
            <QuantityControl
              label={item.name}
              size="xs"
              value={quantity}
              onValueChange={(nextQuantity) => {
                if (nextQuantity > quantity) onAdd();
                else onRemove();
              }}
            />
          )}
        </div>
      </div>
    </article>
  );
}

function EmptyResults({ onClear }: { onClear: () => void }) {
  return (
    <div className="grid min-h-72 place-items-center rounded-card border border-dashed border-border bg-card px-6 py-12 text-center md:col-span-2">
      <div className="grid justify-items-center">
        <span className="grid size-14 place-items-center rounded-full bg-secondary text-secondary-foreground">
          <SearchX aria-hidden="true" className="size-6" />
        </span>
        <Text as="h3" variant="heading" className="mt-5">
          No dishes found
        </Text>
        <Description className="mt-2 max-w-[32ch]">
          Try another dish, ingredient, or category.
        </Description>
        <Button className="mt-6" onClick={onClear} type="button" variant="outline">
          Clear search
        </Button>
      </div>
    </div>
  );
}

export function CustomerMenuScreen({ data, restaurantSlug }: CustomerMenuScreenProps) {
  const [activeCategory, setActiveCategory] = useState(data.categories[0]?.id ?? "popular");
  const [query, setQuery] = useState("");
  const { cart, setCart } = useCustomerCart(restaurantSlug);
  const [announcement, setAnnouncement] = useState("");

  const normalizedQuery = query.trim().toLocaleLowerCase();
  const activeCategoryData =
    data.categories.find((category) => category.id === activeCategory) ?? data.categories[0];

  const visibleItems = useMemo(
    () =>
      data.items.filter((item) => {
        const matchesCategory = item.categoryIds.includes(activeCategory);
        const searchableText = [item.name, item.description, ...item.tags]
          .join(" ")
          .toLocaleLowerCase();
        const matchesQuery = !normalizedQuery || searchableText.includes(normalizedQuery);
        return matchesCategory && matchesQuery;
      }),
    [activeCategory, data.items, normalizedQuery],
  );

  const { cartItemCount, cartTotal } = useMemo(
    () =>
      data.items.reduce(
        (summary, item) => {
          const quantity = cart[item.id] ?? 0;
          return {
            cartItemCount: summary.cartItemCount + quantity,
            cartTotal: summary.cartTotal + item.price * quantity,
          };
        },
        { cartItemCount: 0, cartTotal: 0 },
      ),
    [cart, data.items],
  );

  function updateItem(item: MenuItem, delta: 1 | -1) {
    setCart((current) => {
      const nextQuantity = Math.max(0, (current[item.id] ?? 0) + delta);
      const next = { ...current };

      if (nextQuantity === 0) {
        delete next[item.id];
      } else {
        next[item.id] = nextQuantity;
      }

      setAnnouncement(
        nextQuantity === 0
          ? `${item.name} removed from your cart.`
          : `${item.name} quantity ${nextQuantity}.`,
      );
      return next;
    });
  }

  function clearSearch() {
    setQuery("");
  }

  return (
    <div className="min-h-dvh bg-background">
      <CustomerAppShell
        header={
          <CustomerTopBar
            restaurantName={data.restaurant.name}
            restaurantSlug={restaurantSlug}
            tableLabel={data.restaurant.tableLabel}
          />
        }
        bottomNavigation={
          <CustomerBottomBar
            cartItemCount={cartItemCount}
            cartTotal={cartTotal}
            restaurantSlug={restaurantSlug}
          />
        }
        bottomNavigationExpanded={cartItemCount > 0}
      >
        <h1 className="sr-only">{data.restaurant.name} menu</h1>

        <section id="menu" aria-labelledby="menu-heading" className="mt-2 scroll-mt-24">
          <div className="px-5 sm:px-6">
            <label className="sr-only" htmlFor="menu-search">
              Search the menu
            </label>
            <div className="relative">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-4 z-10 size-5 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                autoComplete="off"
                className="h-12 rounded-control border-border bg-card px-12 text-base shadow-none placeholder:text-muted-foreground"
                id="menu-search"
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search the menu"
                type="search"
                value={query}
              />
              {query ? (
                <Button
                  aria-label="Clear menu search"
                  className="absolute top-1/2 right-1.5 -translate-y-1/2"
                  onClick={clearSearch}
                  size="icon-sm"
                  type="button"
                  variant="ghost"
                >
                  <X aria-hidden="true" />
                </Button>
              ) : null}
            </div>
          </div>

          <Tabs
            value={activeCategory}
            onValueChange={(value) => {
              if (typeof value === "string") setActiveCategory(value);
            }}
            className="mt-4 gap-3"
          >
            <div className="px-5 sm:px-6">
              <TabsList
                aria-label="Menu categories"
                variant="tonal"
                className="w-full scrollbar-none [--control-padding:1.25rem] [&::-webkit-scrollbar]:hidden"
                style={{ gap: 0, paddingInline: 0 }}
              >
                {data.categories.map((category) => (
                  <TabsTrigger
                    key={category.id}
                    value={category.id}
                    onFocus={(event) => centerCategoryTab(event.currentTarget)}
                    onClick={(event) => centerCategoryTab(event.currentTarget)}
                  >
                    {category.label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </div>

            <TabsContent value={activeCategory} className="rounded-none px-5 sm:px-6">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <Text as="h2" id="menu-heading" variant="heading">
                    {activeCategoryData?.heading}
                  </Text>
                  {normalizedQuery ? (
                    <Description size="caption" className="mt-1">
                      Results for “{query.trim()}”
                    </Description>
                  ) : null}
                </div>
                <Text as="p" variant="caption" tone="muted" numeric className="shrink-0">
                  <span className="sr-only">{visibleItems.length}</span>
                  <span aria-hidden="true" className="inline-flex align-middle">
                    <SlidingNumber value={visibleItems.length} />
                  </span>{" "}
                  {visibleItems.length === 1 ? "dish" : "dishes"}
                </Text>
              </div>

              <div className="mt-4 grid items-start gap-4 md:grid-cols-2">
                {visibleItems.length > 0 ? (
                  visibleItems.map((item, index) => (
                    <MenuItemCard
                      eager={index < 2}
                      item={item}
                      key={item.id}
                      onAdd={() => updateItem(item, 1)}
                      onRemove={() => updateItem(item, -1)}
                      quantity={cart[item.id] ?? 0}
                    />
                  ))
                ) : (
                  <EmptyResults onClear={clearSearch} />
                )}
              </div>
            </TabsContent>
          </Tabs>
        </section>

        <p aria-live="polite" className="sr-only" role="status">
          {announcement}
        </p>
      </CustomerAppShell>
    </div>
  );
}

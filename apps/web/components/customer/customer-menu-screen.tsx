"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";

import { CustomerAppShell } from "@workspace/ui/components/app-shell";
import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";
import { Description, Text } from "@workspace/ui/components/typography";
import {
  ArrowRight,
  ClipboardList,
  Minus,
  Plus,
  Search,
  SearchX,
  ShoppingBag,
  Utensils,
  X,
} from "lucide-react";

import type { CustomerMenuData, MenuItem } from "@/data/static/customer-menu";

type CustomerMenuScreenProps = {
  data: CustomerMenuData;
  restaurantSlug: string;
};

type Cart = Record<string, number>;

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

function MenuHeader({ data }: { data: CustomerMenuData }) {
  return (
    <div className="flex items-center justify-between gap-4 px-5 py-3 sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <span
          aria-hidden="true"
          className="grid size-11 shrink-0 place-items-center rounded-full bg-foreground text-sm font-bold text-background"
        >
          A
        </span>
        <div className="min-w-0">
          <Text as="p" variant="heading" className="truncate">
            {data.restaurant.name}
          </Text>
          <Description size="caption" className="truncate">
            Dine-in menu
          </Description>
        </div>
      </div>
      <span className="shrink-0 rounded-full bg-secondary px-3 py-2 text-caption font-semibold text-secondary-foreground">
        {data.restaurant.tableLabel}
      </span>
    </div>
  );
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
  return (
    <article className="group grid min-h-40 grid-cols-[7rem_minmax(0,1fr)] gap-3 rounded-card border border-border bg-card p-3 shadow-[0_8px_24px_color-mix(in_srgb,var(--foreground)_4%,transparent)] transition-[border-color,box-shadow,transform] duration-200 ease-out active:translate-y-px sm:grid-cols-[8rem_minmax(0,1fr)] md:min-h-48 md:grid-cols-1 md:gap-0 md:overflow-hidden md:p-0">
      <div className="relative aspect-square self-center overflow-hidden rounded-control bg-muted md:aspect-16/10 md:self-auto md:rounded-none">
        <Image
          fill
          alt={item.imageAlt}
          className="object-cover transition-transform duration-300 ease-out motion-safe:group-hover:scale-[1.025]"
          loading={eager ? "eager" : "lazy"}
          sizes="(min-width: 768px) 372px, (min-width: 640px) 128px, 112px"
          src={item.image}
        />
      </div>

      <div className="flex min-w-0 flex-col justify-center gap-3 md:justify-start md:gap-4 md:p-4">
        <div>
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant={item.dietaryLabel === "Vegetarian" ? "vegetarian" : "nonVegetarian"}>
              {item.dietaryLabel}
            </Badge>
            <Badge variant={spiceBadgeVariants[item.spiceLabel]}>{item.spiceLabel}</Badge>
          </div>
          <Text as="h3" variant="heading" className="mt-2 text-base/5 md:text-heading">
            {item.name}
          </Text>
        </div>

        <div className="flex items-center justify-between gap-3">
          <Text as="p" variant="label" weight="bold" numeric>
            {currency.format(item.price)}
          </Text>

          {!item.available ? (
            <Button disabled size="sm" type="button" variant="outline">
              Sold out
            </Button>
          ) : quantity > 0 ? (
            <div
              className="flex items-center rounded-full border border-border bg-background"
              aria-label={`${item.name} quantity`}
            >
              <Button
                aria-label={`Remove one ${item.name}`}
                onClick={onRemove}
                size="icon-sm"
                type="button"
                variant="ghost"
              >
                <Minus aria-hidden="true" />
              </Button>
              <output
                aria-live="polite"
                className="min-w-7 text-center text-label font-bold tabular-nums"
              >
                {quantity}
              </output>
              <Button
                aria-label={`Add another ${item.name}`}
                onClick={onAdd}
                size="icon-sm"
                type="button"
                variant="ghost"
              >
                <Plus aria-hidden="true" />
              </Button>
            </div>
          ) : (
            <Button onClick={onAdd} size="sm" type="button" variant="ink">
              <Plus aria-hidden="true" data-icon="inline-start" />
              Add
            </Button>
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

function CustomerNavigation({
  cartCount,
  cartTotal,
  restaurantSlug,
}: {
  cartCount: number;
  cartTotal: number;
  restaurantSlug: string;
}) {
  return (
    <div className="space-y-2">
      {cartCount > 0 ? (
        <Link
          href={`/r/${restaurantSlug}/cart`}
          className="flex min-h-14 items-center justify-between gap-4 rounded-control bg-primary px-5 text-primary-foreground shadow-[0_8px_24px_color-mix(in_srgb,var(--primary)_24%,transparent)] transition-[background-color,box-shadow,transform] duration-200 ease-out outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background active:translate-y-px motion-safe:hover:bg-restaurant-hover"
        >
          <span className="font-semibold tabular-nums">
            {cartCount} {cartCount === 1 ? "item" : "items"} · {currency.format(cartTotal)}
          </span>
          <span className="inline-flex items-center gap-2 font-semibold">
            View cart
            <ArrowRight aria-hidden="true" className="size-4" />
          </span>
        </Link>
      ) : null}

      <div className="grid min-h-16 grid-cols-3 rounded-full border border-border bg-card p-1 shadow-[0_10px_30px_color-mix(in_srgb,var(--foreground)_8%,transparent)]">
        <a
          aria-current="page"
          className="flex min-h-12 items-center justify-center gap-2 rounded-full bg-secondary px-3 text-label font-semibold text-secondary-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          href="#menu"
        >
          <Utensils aria-hidden="true" className="size-5" />
          Menu
        </a>
        <Link
          className="flex min-h-12 items-center justify-center gap-2 rounded-full px-3 text-label font-semibold text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 active:bg-muted"
          href={`/r/${restaurantSlug}/orders`}
        >
          <ClipboardList aria-hidden="true" className="size-5" />
          Orders
        </Link>
        <Link
          className="relative flex min-h-12 items-center justify-center gap-2 rounded-full px-3 text-label font-semibold text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 active:bg-muted"
          href={`/r/${restaurantSlug}/cart`}
        >
          <ShoppingBag aria-hidden="true" className="size-5" />
          Cart
          {cartCount > 0 ? (
            <span className="absolute top-1 right-3 grid min-h-5 min-w-5 place-items-center rounded-full bg-foreground px-1 text-[0.6875rem] leading-none font-bold text-background tabular-nums">
              {cartCount}
            </span>
          ) : null}
        </Link>
      </div>
    </div>
  );
}

export function CustomerMenuScreen({ data, restaurantSlug }: CustomerMenuScreenProps) {
  const [activeCategory, setActiveCategory] = useState(data.categories[0]?.id ?? "popular");
  const [query, setQuery] = useState("");
  const [cart, setCart] = useState<Cart>({});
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

  const cartSummary = useMemo(
    () =>
      data.items.reduce(
        (summary, item) => {
          const quantity = cart[item.id] ?? 0;
          summary.count += quantity;
          summary.total += quantity * item.price;
          return summary;
        },
        { count: 0, total: 0 },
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
    <div className="min-h-dvh bg-restaurant-bg">
      <CustomerAppShell
        header={<MenuHeader data={data} />}
        bottomNavigationExpanded={cartSummary.count > 0}
        bottomNavigation={
          <CustomerNavigation
            cartCount={cartSummary.count}
            cartTotal={cartSummary.total}
            restaurantSlug={restaurantSlug}
          />
        }
      >
        <div id="restaurant-intro" className="px-5 pt-6 sm:px-6 sm:pt-8">
          <Text
            as="p"
            variant="caption"
            tone="brand"
            weight="bold"
            className="tracking-[0.12em] uppercase"
          >
            Fresh from our kitchen
          </Text>
          <div className="max-w-72 sm:max-w-none">
            <Text as="h1" variant="title" className="mt-2 text-balance">
              What would you like at the table?
            </Text>
          </div>
          <Description className="mt-2">{data.restaurant.descriptor}</Description>
        </div>

        <section id="menu" aria-labelledby="menu-heading" className="mt-7">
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
                className="h-14 rounded-full px-12 text-base"
                id="menu-search"
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search dishes or ingredients"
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

          <div
            aria-label="Menu categories"
            className="mt-4 flex scroll-px-5 scrollbar-none gap-2 overflow-x-auto px-5 pb-2 sm:scroll-px-6 sm:px-6 [&::-webkit-scrollbar]:hidden"
          >
            {data.categories.map((category) => {
              const selected = activeCategory === category.id;

              return (
                <Button
                  aria-pressed={selected}
                  className={selected ? "shadow-sm" : undefined}
                  key={category.id}
                  onClick={() => setActiveCategory(category.id)}
                  size="sm"
                  type="button"
                  variant={selected ? "default" : "outline"}
                >
                  {category.label}
                </Button>
              );
            })}
          </div>

          <div className="px-5 pt-5 sm:px-6 sm:pt-6">
            <div className="flex items-end justify-between gap-4">
              <div>
                <Text as="h2" id="menu-heading" variant="heading">
                  {activeCategoryData?.heading}
                </Text>
                <Description size="caption" className="mt-1">
                  {normalizedQuery
                    ? `Results for “${query.trim()}”`
                    : activeCategoryData?.description}
                </Description>
              </div>
              <Text as="p" variant="caption" tone="muted" numeric className="shrink-0 pb-0.5">
                {visibleItems.length} {visibleItems.length === 1 ? "dish" : "dishes"}
              </Text>
            </div>

            <div className="mt-4 grid gap-3 md:grid-cols-2 md:gap-4">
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
          </div>
        </section>

        <p aria-live="polite" className="sr-only" role="status">
          {announcement}
        </p>
      </CustomerAppShell>
    </div>
  );
}

"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";

import { CustomerAppShell } from "@workspace/ui/components/app-shell";
import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";
import { StatusBadge } from "@workspace/ui/components/status-badge";
import { Description, Text } from "@workspace/ui/components/typography";
import {
  ArrowRight,
  ClipboardList,
  Drumstick,
  Flame,
  Leaf,
  MapPin,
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

function MenuHeader({ data }: { data: CustomerMenuData }) {
  return (
    <div className="flex items-center justify-between gap-4 px-5 py-4 sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <span
          aria-hidden="true"
          className="grid size-11 shrink-0 place-items-center rounded-control bg-secondary text-heading font-bold text-secondary-foreground"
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
      <span className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full bg-secondary px-3 text-caption font-semibold text-secondary-foreground">
        <MapPin aria-hidden="true" className="size-3.5 text-primary" />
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
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <article
      data-slot="customer-menu-card"
      className="grid grid-cols-[minmax(0,1fr)_6rem] items-start gap-4 rounded-card border border-border/70 bg-card p-4 sm:grid-cols-[minmax(0,1fr)_7rem] md:grid-cols-1 md:gap-0 md:overflow-hidden md:p-0"
    >
      {!imageFailed ? (
        <div
          data-slot="customer-menu-photo"
          className="relative col-start-2 row-start-1 aspect-square overflow-hidden rounded-inset bg-muted md:col-start-1 md:aspect-16/10 md:rounded-none"
        >
          <Image
            fill
            alt={item.imageAlt}
            className="object-cover"
            loading={eager ? "eager" : "lazy"}
            sizes="(min-width: 768px) 372px, (min-width: 640px) 112px, 96px"
            src={item.image}
            onError={() => setImageFailed(true)}
          />
        </div>
      ) : null}

      <div
        data-slot="customer-menu-content"
        className={`col-start-1 row-start-1 min-w-0 md:row-start-2 md:p-5 md:pb-0 ${imageFailed ? "col-span-2 md:col-span-1" : ""}`}
      >
        <Text as="h3" variant="heading">
          {item.name}
        </Text>
        <Description className="mt-2 text-pretty">{item.description}</Description>
      </div>

      <div
        data-slot="customer-menu-actions"
        className="col-span-2 flex min-w-0 flex-col gap-4 md:col-span-1 md:p-5 md:pt-4"
      >
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <StatusBadge
            className="min-h-0 gap-1.5 rounded-none bg-transparent p-0 font-medium"
            icon={
              item.dietaryLabel === "Vegetarian" ? (
                <Leaf aria-hidden="true" className="size-3" />
              ) : (
                <Drumstick aria-hidden="true" className="size-3" />
              )
            }
            tone={item.dietaryLabel === "Vegetarian" ? "success" : "error"}
          >
            {item.dietaryLabel}
          </StatusBadge>
          <StatusBadge
            className="min-h-0 gap-1.5 rounded-none bg-transparent p-0 font-normal"
            icon={<Flame aria-hidden="true" className="size-3" />}
            tone="neutral"
          >
            {item.spiceLabel}
          </StatusBadge>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-4">
          <Text as="p" variant="label" weight="bold" numeric>
            {currency.format(item.price)}
          </Text>

          {!item.available ? (
            <Button disabled type="button" variant="outline">
              Sold out
            </Button>
          ) : quantity > 0 ? (
            <div
              className="flex min-h-12 items-center rounded-control bg-secondary text-secondary-foreground"
              role="group"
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
              <output className="min-w-7 text-center text-label font-bold tabular-nums">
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
            <Button
              aria-label={`Add ${item.name}`}
              className="min-w-24 shadow-none"
              onClick={onAdd}
              type="button"
              variant="secondary"
            >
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
          className="flex min-h-14 flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-control bg-primary px-4 py-3 text-label text-primary-foreground transition-[background-color,transform] duration-200 ease-out outline-none hover:bg-restaurant-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background active:translate-y-px"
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

      <div className="grid min-h-16 grid-cols-3 gap-2">
        <a
          aria-current="page"
          className="flex min-h-16 flex-col items-center justify-center gap-1 rounded-control bg-secondary px-2 text-caption font-semibold text-secondary-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          href="#menu"
        >
          <Utensils aria-hidden="true" className="size-5" />
          Menu
        </a>
        <Link
          className="flex min-h-16 flex-col items-center justify-center gap-1 rounded-control px-2 text-caption font-medium text-muted-foreground transition-colors duration-200 ease-out outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 active:bg-muted"
          href={`/r/${restaurantSlug}/orders`}
        >
          <ClipboardList aria-hidden="true" className="size-5" />
          Orders
        </Link>
        <Link
          className="relative flex min-h-16 flex-col items-center justify-center gap-1 rounded-control px-2 text-caption font-medium text-muted-foreground transition-colors duration-200 ease-out outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 active:bg-muted"
          href={`/r/${restaurantSlug}/cart`}
        >
          <ShoppingBag aria-hidden="true" className="size-5" />
          Cart
          {cartCount > 0 ? (
            <span className="absolute top-1 right-3 grid min-h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-caption font-bold text-primary-foreground tabular-nums">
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
    <div className="min-h-dvh bg-background">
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
        <div id="restaurant-intro" className="px-5 pt-8 sm:px-6">
          <div className="max-w-72 sm:max-w-none">
            <Text as="h1" variant="title" className="text-balance">
              What would you like at the table?
            </Text>
          </div>
          <Description className="mt-2">{data.restaurant.descriptor}</Description>
        </div>

        <section id="menu" aria-labelledby="menu-heading" className="mt-6 scroll-mt-24">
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
            className="mt-4 flex scroll-px-5 scrollbar-none gap-2 overflow-x-auto px-5 py-2 sm:scroll-px-6 sm:px-6 [&::-webkit-scrollbar]:hidden"
          >
            {data.categories.map((category) => {
              const selected = activeCategory === category.id;

              return (
                <Button
                  aria-pressed={selected}
                  className="px-4 shadow-none"
                  key={category.id}
                  onClick={(event) => {
                    setActiveCategory(category.id);
                    event.currentTarget.scrollIntoView({ block: "nearest", inline: "nearest" });
                  }}
                  type="button"
                  variant={selected ? "secondary" : "ghost"}
                >
                  {category.label}
                </Button>
              );
            })}
          </div>

          <div className="px-5 pt-6 sm:px-6">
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
              <Text as="p" variant="caption" tone="muted" numeric className="shrink-0">
                {visibleItems.length} {visibleItems.length === 1 ? "dish" : "dishes"}
              </Text>
            </div>

            <div className="mt-5 grid items-start gap-4 md:grid-cols-2">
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

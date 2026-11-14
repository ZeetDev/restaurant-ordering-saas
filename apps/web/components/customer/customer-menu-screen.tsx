"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";

import {
  IconLayoutGrid,
  IconList,
  IconPhotoOff,
  IconPlus,
  IconSearch,
  IconX,
  IconZoomCancel,
} from "@tabler/icons-react";
import { CustomerAppShell } from "@workspace/ui/components/app-shell";
import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/m3e/input";
import { QuantityControl } from "@workspace/ui/components/quantity-control";
import { SlidingNumber } from "@workspace/ui/components/sliding-number";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@workspace/ui/components/tabs";
import { Description, Text } from "@workspace/ui/components/typography";

import { useCustomerCart, useCustomerMenu } from "@/lib/customer-cart";
import { adjustCustomerCartQuantity } from "@/lib/customer-cart-summary";

import { customerCartPricing } from "@/data/static/customer-cart";
import type { CustomerMenuData, MenuItem } from "@/data/static/customer-menu";

import { CustomerBottomBar } from "./customer-bottom-bar";
import { CustomerHomeCarousel } from "./customer-home-carousel";
import { CustomerTopBar } from "./customer-top-bar";

type CustomerMenuScreenProps = {
  data: CustomerMenuData;
  restaurantSlug: string;
};

type MenuView = "grid" | "list";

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
  restaurantSlug,
  view,
  onAdd,
  onRemove,
}: {
  item: MenuItem;
  quantity: number;
  eager: boolean;
  restaurantSlug: string;
  view: MenuView;
  onAdd: () => void;
  onRemove: () => void;
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const itemHref = `/r/${restaurantSlug}/items/${item.id}?from=menu`;

  const photo = item.image ? (
    <div
      data-slot="customer-menu-photo"
      className={
        view === "grid"
          ? "relative aspect-4/3 w-full overflow-hidden rounded-inset bg-muted"
          : "relative aspect-square w-24 shrink-0 overflow-hidden rounded-inset bg-muted min-[400px]:w-28"
      }
    >
      {!imageFailed ? (
        <Image
          fill
          alt={item.imageAlt}
          className="object-contain p-2 transition-transform duration-200 ease-out group-hover/menu-card:scale-[1.02] motion-reduce:transition-none"
          loading={eager ? "eager" : "lazy"}
          sizes={view === "grid" ? "(max-width: 820px) 45vw, 360px" : "112px"}
          src={item.image}
          onError={() => setImageFailed(true)}
        />
      ) : (
        <div className="grid size-full place-items-center text-center text-muted-foreground">
          <span className="grid justify-items-center gap-1 text-caption font-semibold">
            <IconPhotoOff aria-hidden="true" className="size-5" />
            Image unavailable
          </span>
        </div>
      )}
    </div>
  ) : null;

  const quantityControl = !item.available ? (
    <Button disabled size="sm" type="button" variant="outline">
      Sold out
    </Button>
  ) : item.optionGroups?.length ? (
    <Button size="sm" variant="outline" nativeButton={false} render={<Link href={itemHref} />}>
      Choose options
    </Button>
  ) : quantity === 0 ? (
    <Button
      aria-label={`Add ${item.name}`}
      onClick={onAdd}
      size="icon-sm"
      type="button"
      title={`Add ${item.name}`}
    >
      <IconPlus aria-hidden="true" />
    </Button>
  ) : (
    <QuantityControl
      label={item.name}
      max={customerCartPricing.maximumItemQuantity}
      size="xs"
      value={quantity}
      onValueChange={(nextQuantity) => {
        if (nextQuantity > quantity) onAdd();
        else onRemove();
      }}
    />
  );

  if (view === "grid") {
    return (
      <article
        data-slot="customer-menu-card"
        className="group/menu-card relative flex h-full min-w-0 flex-col rounded-card border border-border/80 bg-card p-2.5 transition-[border-color,transform] duration-200 ease-out active:scale-[0.99] has-focus-visible:border-ring motion-reduce:transition-none"
      >
        <Link
          aria-label={`View ${item.name}`}
          className="absolute inset-0 z-1 rounded-card outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          href={itemHref}
        />
        {photo}
        <div className="flex min-w-0 flex-1 flex-col px-0.5 pt-3 pb-0.5">
          <Text
            as="h3"
            variant="label"
            weight="bold"
            className="line-clamp-2 min-h-10 wrap-anywhere"
          >
            {item.name}
          </Text>
          <div className="mt-2 flex flex-wrap gap-1">
            <Badge
              size="sm"
              variant={item.dietaryLabel === "Vegetarian" ? "vegetarian" : "nonVegetarian"}
            >
              {item.dietaryLabel}
            </Badge>
            {item.customerLabel && (
              <Badge size="sm" variant="neutral">
                {item.customerLabel}
              </Badge>
            )}
          </div>
          <div
            className={`mt-auto flex gap-2 pt-3 ${
              quantity > 0 ? "flex-col items-start" : "items-end justify-between"
            }`}
          >
            <Text as="p" variant="label" weight="bold" numeric>
              {currency.format(item.price)}
            </Text>
            <div className={`relative z-10 ${quantity > 0 ? "self-end" : ""}`}>
              {quantityControl}
            </div>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article
      data-slot="customer-menu-card"
      className="group/menu-card relative flex min-w-0 items-start gap-3 rounded-card border border-border/80 bg-card p-3 transition-[border-color,transform] duration-200 ease-out active:scale-[0.99] has-focus-visible:border-ring motion-reduce:transition-none min-[400px]:gap-4"
    >
      <Link
        aria-label={`View ${item.name}`}
        className="absolute inset-0 z-1 rounded-card outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        href={itemHref}
      />
      {photo}
      <div data-slot="customer-menu-content" className="flex min-w-0 flex-1 flex-col self-stretch">
        <Text
          as="h3"
          variant="label"
          weight="bold"
          className="wrap-anywhere min-[400px]:text-heading"
        >
          {item.name}
        </Text>
        <Description size="caption" className="mt-1 line-clamp-2">
          {item.description}
        </Description>
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <Badge
            size="sm"
            variant={item.dietaryLabel === "Vegetarian" ? "vegetarian" : "nonVegetarian"}
          >
            {item.dietaryLabel}
          </Badge>
          <Badge size="sm" variant={spiceBadgeVariants[item.spiceLabel]}>
            {item.spiceLabel}
          </Badge>
          {item.customerLabel && (
            <Badge size="sm" variant="neutral">
              {item.customerLabel}
            </Badge>
          )}
        </div>
        <div
          data-slot="customer-menu-actions"
          className="mt-auto flex flex-wrap items-end justify-between gap-2 pt-3"
        >
          <Text as="p" variant="label" weight="bold" numeric>
            {currency.format(item.price)}
          </Text>
          <div className="relative z-10">{quantityControl}</div>
        </div>
      </div>
    </article>
  );
}

function EmptyResults({ onClear }: { onClear: () => void }) {
  return (
    <div className="col-span-full grid min-h-72 place-items-center rounded-card border border-dashed border-border bg-card px-6 py-12 text-center">
      <div className="grid justify-items-center">
        <span className="grid size-14 place-items-center rounded-full bg-secondary-container text-on-secondary-container">
          <IconZoomCancel aria-hidden="true" className="size-6" />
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

export function CustomerMenuScreen({ data: initialData, restaurantSlug }: CustomerMenuScreenProps) {
  const data = useCustomerMenu(initialData, restaurantSlug);
  useEffect(() => {
    function focusSearch() {
      if (window.location.hash === "#menu-search") {
        document.getElementById("menu-search")?.focus();
      }
    }
    focusSearch();
    window.addEventListener("hashchange", focusSearch);
    return () => window.removeEventListener("hashchange", focusSearch);
  }, []);
  const [selectedCategory, setActiveCategory] = useState(data.categories[0]?.id ?? "popular");
  const activeCategory = data.categories.some((category) => category.id === selectedCategory)
    ? selectedCategory
    : (data.categories[0]?.id ?? "");
  const [query, setQuery] = useState("");
  const [view, setView] = useState<MenuView>("grid");
  const { cart, setCart } = useCustomerCart(restaurantSlug);
  const [announcement, setAnnouncement] = useState("");

  const normalizedQuery = query.trim().toLocaleLowerCase();
  const activeCategoryData =
    data.categories.find((category) => category.id === activeCategory) ?? data.categories[0];

  const visibleItems = useMemo(
    () =>
      data.items.filter((item) => {
        const matchesCategory = normalizedQuery || item.categoryIds.includes(activeCategory);
        const searchableText = [item.name, item.description, ...item.tags]
          .join(" ")
          .toLocaleLowerCase();
        const matchesQuery = !normalizedQuery || searchableText.includes(normalizedQuery);
        return item.visible !== false && matchesCategory && matchesQuery;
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
      const next = adjustCustomerCartQuantity(current, item.id, delta);
      const nextQuantity = next[item.id] ?? 0;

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
        <section id="menu" aria-labelledby="menu-heading" className="mt-2 scroll-mt-24">
          <div className="@container px-5 sm:px-6">
            <div className="pt-2">
              <Text as="h1" variant="title" balance>
                Good food, at your table.
              </Text>
              <Description className="mt-1">{data.restaurant.descriptor}</Description>
            </div>

            <div className="mt-5">
              {data.restaurant.welcome && (
                <p className="mb-4 text-body text-muted-foreground">{data.restaurant.welcome}</p>
              )}
              <CustomerHomeCarousel />
            </div>

            <label className="sr-only" htmlFor="menu-search">
              Search the menu
            </label>
            <div className="relative mt-4">
              <IconSearch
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
                  <IconX aria-hidden="true" />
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
              <div className="flex items-center justify-between gap-3">
                <div>
                  <Text as="h2" id="menu-heading" variant="heading">
                    {normalizedQuery ? "Search results" : activeCategoryData?.heading}
                  </Text>
                  {normalizedQuery ? (
                    <Description size="caption" className="mt-1">
                      Results for “{query.trim()}”
                    </Description>
                  ) : null}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Text
                    as="p"
                    variant="caption"
                    tone="muted"
                    numeric
                    className="hidden min-[390px]:block"
                  >
                    <span className="sr-only">{visibleItems.length}</span>
                    <span aria-hidden="true" className="inline-flex align-middle">
                      <SlidingNumber value={visibleItems.length} />
                    </span>{" "}
                    {visibleItems.length === 1 ? "dish" : "dishes"}
                  </Text>
                  <div
                    aria-label="Menu view"
                    className="flex rounded-control bg-muted p-1"
                    role="group"
                  >
                    <Button
                      aria-label="Grid view"
                      aria-pressed={view === "grid"}
                      className={
                        view === "grid"
                          ? "bg-card shadow-sm hover:bg-card"
                          : "text-muted-foreground"
                      }
                      onClick={() => setView("grid")}
                      size="icon-sm"
                      title="Grid view"
                      type="button"
                      variant="ghost"
                    >
                      <IconLayoutGrid aria-hidden="true" />
                    </Button>
                    <Button
                      aria-label="List view"
                      aria-pressed={view === "list"}
                      className={
                        view === "list"
                          ? "bg-card shadow-sm hover:bg-card"
                          : "text-muted-foreground"
                      }
                      onClick={() => setView("list")}
                      size="icon-sm"
                      title="List view"
                      type="button"
                      variant="ghost"
                    >
                      <IconList aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              </div>

              <div
                className={`mt-4 grid items-stretch gap-3 sm:gap-4 ${
                  view === "grid" ? "grid-cols-1 min-[360px]:grid-cols-2" : "grid-cols-1"
                }`}
              >
                {visibleItems.length > 0 ? (
                  visibleItems.map((item, index) => (
                    <MenuItemCard
                      eager={index < 2}
                      item={item}
                      key={item.id}
                      onAdd={() => updateItem(item, 1)}
                      onRemove={() => updateItem(item, -1)}
                      quantity={cart[item.id] ?? 0}
                      restaurantSlug={restaurantSlug}
                      view={view}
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

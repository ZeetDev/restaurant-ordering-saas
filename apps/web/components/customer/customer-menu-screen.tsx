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
import { QuantityControl } from "@workspace/ui/behavior/quantity-control";
import { SlidingNumber } from "@workspace/ui/behavior/sliding-number";
import { Badge } from "@workspace/ui/components/m3e/badge";
import { Button } from "@workspace/ui/components/m3e/button";
import { Input } from "@workspace/ui/components/m3e/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@workspace/ui/components/m3e/tabs";

import { useCustomerCart, useCustomerMenu } from "@/lib/customer-cart";
import { adjustCustomerCartQuantity } from "@/lib/customer-cart-summary";

import { CustomerAppShell } from "@/components/layout/app-shell";

import { customerCartPricing } from "@/data/static/customer-cart";
import { type CustomerMenuData, type MenuItem } from "@/data/static/customer-menu";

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
          ? "relative aspect-4/3 w-full overflow-hidden rounded-md bg-muted"
          : "relative aspect-square w-24 shrink-0 overflow-hidden rounded-md bg-muted min-[400px]:w-28"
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
          <span className="grid justify-items-center gap-1 text-body-small font-semibold">
            <IconPhotoOff aria-hidden="true" className="size-5" />
            Image unavailable
          </span>
        </div>
      )}
    </div>
  ) : null;

  const quantityControl = !item.available ? (
    <Button disabled type="button" variant={"outline"}>
      Sold out
    </Button>
  ) : item.optionGroups?.length ? (
    <Button nativeButton={false} render={<Link href={itemHref} />} variant={"outline"}>
      Choose options
    </Button>
  ) : quantity === 0 ? (
    <Button
      aria-label={`Add ${item.name}`}
      onClick={onAdd}
      type="button"
      title={`Add ${item.name}`}
      size={"icon"}
    >
      <IconPlus aria-hidden="true" />
    </Button>
  ) : (
    <QuantityControl
      label={item.name}
      max={customerCartPricing.maximumItemQuantity}
      value={quantity}
      onValueChange={(nextQuantity) => {
        if (nextQuantity > quantity) onAdd();
        else onRemove();
      }}
    ></QuantityControl>
  );

  if (view === "grid") {
    return (
      <article
        data-slot="customer-menu-card"
        className="group/menu-card relative flex h-full min-w-0 flex-col rounded-md border border-border/80 bg-card p-2.5 transition-[border-color,transform] duration-200 ease-out active:scale-[0.99] has-focus-visible:border-ring motion-reduce:transition-none"
      >
        <Link
          aria-label={`View ${item.name}`}
          className="absolute inset-0 z-1 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          href={itemHref}
        />
        {photo}
        <div className="flex min-w-0 flex-1 flex-col px-0.5 pt-3 pb-0.5">
          <h3 className={"text-label-large"}>{item.name}</h3>
          <div className="mt-2 flex flex-wrap gap-1">
            <Badge
              variant={((value: string) =>
                value === "success" ||
                value === "info" ||
                value === "vegetarian" ||
                value === "mild"
                  ? "secondary"
                  : value === "warning" || value === "medium"
                    ? "tertiary"
                    : value === "hot" || value === "nonVegetarian"
                      ? "destructive"
                      : value === "neutral"
                        ? "outline"
                        : "default")(
                item.dietaryLabel === "Vegetarian" ? "vegetarian" : "nonVegetarian",
              )}
            >
              {item.dietaryLabel}
            </Badge>
            {item.customerLabel && <Badge variant={"outline"}>{item.customerLabel}</Badge>}
          </div>
          <div
            className={`mt-auto flex gap-2 pt-3 ${
              quantity > 0 ? "flex-col items-start" : "items-end justify-between"
            }`}
          >
            <p className={"text-label-large"}>{currency.format(item.price)}</p>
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
      className="group/menu-card relative flex min-w-0 items-start gap-3 rounded-md border border-border/80 bg-card p-3 transition-[border-color,transform] duration-200 ease-out active:scale-[0.99] has-focus-visible:border-ring motion-reduce:transition-none min-[400px]:gap-4"
    >
      <Link
        aria-label={`View ${item.name}`}
        className="absolute inset-0 z-1 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        href={itemHref}
      />
      {photo}
      <div data-slot="customer-menu-content" className="flex min-w-0 flex-1 flex-col self-stretch">
        <h3 className={"text-label-large"}>{item.name}</h3>
        <p className={"text-body-small"}>{item.description}</p>
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <Badge
            variant={((value: string) =>
              value === "success" || value === "info" || value === "vegetarian" || value === "mild"
                ? "secondary"
                : value === "warning" || value === "medium"
                  ? "tertiary"
                  : value === "hot" || value === "nonVegetarian"
                    ? "destructive"
                    : value === "neutral"
                      ? "outline"
                      : "default")(
              item.dietaryLabel === "Vegetarian" ? "vegetarian" : "nonVegetarian",
            )}
          >
            {item.dietaryLabel}
          </Badge>
          <Badge
            variant={((value: string) =>
              value === "success" || value === "info" || value === "vegetarian" || value === "mild"
                ? "secondary"
                : value === "warning" || value === "medium"
                  ? "tertiary"
                  : value === "hot" || value === "nonVegetarian"
                    ? "destructive"
                    : value === "neutral"
                      ? "outline"
                      : "default")(spiceBadgeVariants[item.spiceLabel])}
          >
            {item.spiceLabel}
          </Badge>
          {item.customerLabel && <Badge variant={"outline"}>{item.customerLabel}</Badge>}
        </div>
        <div
          data-slot="customer-menu-actions"
          className="mt-auto flex flex-wrap items-end justify-between gap-2 pt-3"
        >
          <p className={"text-label-large"}>{currency.format(item.price)}</p>
          <div className="relative z-10">{quantityControl}</div>
        </div>
      </div>
    </article>
  );
}

function EmptyResults({ onClear }: { onClear: () => void }) {
  return (
    <div className="col-span-full grid min-h-72 place-items-center rounded-md border border-dashed border-border bg-card px-6 py-12 text-center">
      <div className="grid justify-items-center">
        <span className="grid size-14 place-items-center rounded-full bg-secondary-container text-on-secondary-container">
          <IconZoomCancel aria-hidden="true" className="size-6" />
        </span>
        <h3 className={"text-title-large"}>No dishes found</h3>
        <p className={"text-body-medium"}>Try another dish, ingredient, or category.</p>
        <Button onClick={onClear} type="button" variant={"outline"}>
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
              <h1 className={"text-headline-small"}>Good food, at your table.</h1>
              <p className={"text-body-medium"}>{data.restaurant.descriptor}</p>
            </div>

            <div className="mt-5">
              {data.restaurant.welcome && (
                <p className="mb-4 text-body-medium text-muted-foreground">
                  {data.restaurant.welcome}
                </p>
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
                id="menu-search"
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search the menu"
                type="search"
                value={query}
              ></Input>
              {query ? (
                <Button
                  aria-label="Clear menu search"
                  onClick={clearSearch}
                  type="button"
                  variant={"ghost"}
                  size={"icon"}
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
          >
            <div className="px-5 sm:px-6">
              <TabsList aria-label="Menu categories" variant={"segmented"}>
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
            <TabsContent value={activeCategory}>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 id="menu-heading" className={"text-title-large"}>
                    {normalizedQuery ? "Search results" : activeCategoryData?.heading}
                  </h2>
                  {normalizedQuery ? (
                    <p className={"text-body-small"}>Results for “{query.trim()}”</p>
                  ) : null}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <p className={"text-body-small"}>
                    <span className="sr-only">{visibleItems.length}</span>
                    <span aria-hidden="true" className="inline-flex align-middle">
                      <SlidingNumber value={visibleItems.length} />
                    </span>{" "}
                    {visibleItems.length === 1 ? "dish" : "dishes"}
                  </p>
                  <div
                    aria-label="Menu view"
                    className="flex rounded-full bg-muted p-1"
                    role="group"
                  >
                    <Button
                      aria-label="Grid view"
                      aria-pressed={view === "grid"}
                      onClick={() => setView("grid")}
                      title="Grid view"
                      type="button"
                      variant={"ghost"}
                      size={"icon"}
                    >
                      <IconLayoutGrid aria-hidden="true" />
                    </Button>
                    <Button
                      aria-label="List view"
                      aria-pressed={view === "list"}
                      onClick={() => setView("list")}
                      title="List view"
                      type="button"
                      variant={"ghost"}
                      size={"icon"}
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

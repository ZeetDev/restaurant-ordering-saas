"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";

import { CustomerAppShell } from "@workspace/ui/components/app-shell";
import { Badge } from "@workspace/ui/components/badge";
import { BottomActionBar } from "@workspace/ui/components/bottom-action-bar";
import { Button } from "@workspace/ui/components/button";
import { Notice } from "@workspace/ui/components/notice";
import { QuantityControl } from "@workspace/ui/components/quantity-control";
import { SlidingNumber } from "@workspace/ui/components/sliding-number";
import { Surface } from "@workspace/ui/components/surface";
import { Textarea } from "@workspace/ui/components/textarea";
import { Description, Text } from "@workspace/ui/components/typography";
import {
  ArrowRight,
  Check,
  ChefHat,
  Clock3,
  ImageOff,
  RefreshCw,
  ShoppingBag,
  Trash2,
  Utensils,
  WifiOff,
} from "lucide-react";

import { useCustomerCart } from "@/lib/customer-cart";

import { customerCartPricing } from "@/data/static/customer-cart";
import type { CustomerMenuData, MenuItem } from "@/data/static/customer-menu";

import { CustomerBackBar } from "./customer-back-bar";

type CustomerCartScreenProps = {
  backDestinationLabel: string;
  backHref: string;
  data: CustomerMenuData;
  restaurantSlug: string;
};

type CartLine = {
  item: MenuItem;
  instructions?: string;
  quantity: number;
  total: number;
};

const currency = new Intl.NumberFormat(customerCartPricing.locale, {
  style: "currency",
  currency: customerCartPricing.currency,
  maximumFractionDigits: 0,
});

function Money({ value, className = "" }: { value: number; className?: string }) {
  return (
    <span className={`inline-flex items-center tabular-nums ${className}`}>
      <span className="sr-only">{currency.format(value)}</span>
      <span aria-hidden="true" className="inline-flex items-center">
        ₹
        <SlidingNumber locale={customerCartPricing.locale} useGrouping value={value} />
      </span>
    </span>
  );
}

function CartItemRow({
  line,
  restaurantSlug,
  onChangeQuantity,
  onRemove,
}: {
  line: CartLine;
  restaurantSlug: string;
  onChangeQuantity: (quantity: number) => void;
  onRemove: () => void;
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const { item, quantity, total } = line;

  return (
    <li className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-3 py-5 first:pt-0 last:pb-0 min-[430px]:grid-cols-[6.5rem_minmax(0,1fr)] min-[430px]:gap-4">
      <Link
        aria-label={`View ${item.name}`}
        className="relative aspect-square overflow-hidden rounded-inset bg-muted outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        href={`/r/${restaurantSlug}/items/${item.id}?from=cart`}
      >
        {!imageFailed ? (
          <Image
            fill
            alt={item.imageAlt}
            className="object-contain p-2"
            sizes="104px"
            src={item.image}
            onError={() => setImageFailed(true)}
          />
        ) : (
          <span className="grid size-full place-items-center text-muted-foreground">
            <ImageOff aria-hidden="true" className="size-5" />
            <span className="sr-only">Image unavailable</span>
          </span>
        )}
      </Link>

      <div className="flex min-w-0 flex-col">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Link
              className="rounded-sm outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              href={`/r/${restaurantSlug}/items/${item.id}?from=cart`}
            >
              <Text as="h3" variant="label" weight="bold" className="wrap-anywhere">
                {item.name}
              </Text>
            </Link>
            {line.instructions ? (
              <Description size="caption" className="mt-2">
                Special instructions: {line.instructions}
              </Description>
            ) : null}
          </div>
          <Text as="p" variant="label" weight="bold" numeric className="shrink-0">
            <Money value={total} />
          </Text>
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <Badge
            size="sm"
            variant={item.dietaryLabel === "Vegetarian" ? "vegetarian" : "nonVegetarian"}
          >
            {item.dietaryLabel}
          </Badge>
          {!item.available ? (
            <Badge size="sm" variant="warning">
              Unavailable
            </Badge>
          ) : null}
        </div>

        <div className="mt-auto flex flex-wrap items-end justify-between gap-2 pt-3">
          {item.available ? (
            <QuantityControl
              label={item.name}
              max={customerCartPricing.maximumItemQuantity}
              size="xs"
              value={quantity}
              onValueChange={onChangeQuantity}
            />
          ) : (
            <Button onClick={onRemove} size="xs" type="button" variant="outline">
              Remove item
            </Button>
          )}
          <Button
            aria-label={`Remove ${item.name} from cart`}
            className="h-auto min-h-10 px-2.5 text-restaurant-error-ink hover:bg-restaurant-error-soft"
            onClick={onRemove}
            size="xs"
            type="button"
            variant="ghost"
          >
            <Trash2 aria-hidden="true" />
            Remove
          </Button>
        </div>
      </div>
    </li>
  );
}

function EmptyCart({ restaurantSlug }: { restaurantSlug: string }) {
  return (
    <section className="grid min-h-[calc(100dvh-5rem-env(safe-area-inset-top))] place-items-center px-5 py-12 text-center sm:px-6">
      <div className="grid max-w-sm justify-items-center">
        <span className="grid size-20 place-items-center rounded-full bg-secondary text-primary">
          <ShoppingBag aria-hidden="true" className="size-8" strokeWidth={1.75} />
        </span>
        <Text as="h1" variant="title" className="mt-6">
          Your cart is waiting
        </Text>
        <Description align="center" measure="none" className="mt-2 max-w-[34ch]">
          Add a few favourites from the menu and they will appear here.
        </Description>
        <Button
          className="mt-7"
          nativeButton={false}
          render={<Link href={`/r/${restaurantSlug}`} />}
          role="link"
          size="lg"
        >
          Explore the menu
          <ArrowRight aria-hidden="true" />
        </Button>
      </div>
    </section>
  );
}

function OrderConfirmation({
  itemCount,
  orderNumber,
  restaurantSlug,
  tableLabel,
}: {
  itemCount: number;
  orderNumber: string;
  restaurantSlug: string;
  tableLabel: string;
}) {
  return (
    <section className="px-5 py-10 sm:px-6 sm:py-14" aria-labelledby="order-confirmation-title">
      <div className="mx-auto max-w-lg text-center">
        <span className="mx-auto grid size-20 place-items-center rounded-full bg-restaurant-success-soft text-restaurant-success-ink">
          <Check aria-hidden="true" className="size-9" strokeWidth={2} />
        </span>
        <Text as="h1" id="order-confirmation-title" variant="title" className="mt-6">
          Your order is in
        </Text>
        <Description className="mx-auto mt-2 max-w-[42ch]">
          The kitchen has received your order. We will bring it to {tableLabel} when it is ready.
        </Description>

        <Surface className="mt-8 text-left" variant="flat">
          <dl className="grid gap-4">
            <div className="flex items-center justify-between gap-4">
              <Text as="dt" variant="body" tone="muted">
                Order number
              </Text>
              <Text as="dd" variant="label" weight="bold" numeric>
                #{orderNumber}
              </Text>
            </div>
            <div className="flex items-center justify-between gap-4 border-t border-border pt-4">
              <Text as="dt" variant="body" tone="muted">
                Items sent
              </Text>
              <Text as="dd" variant="label" weight="bold" numeric>
                {itemCount}
              </Text>
            </div>
            <div className="flex items-center justify-between gap-4 border-t border-border pt-4">
              <Text as="dt" variant="body" tone="muted">
                Estimated time
              </Text>
              <Text as="dd" variant="label" weight="bold" numeric>
                {customerCartPricing.estimatedPrepTime}
              </Text>
            </div>
          </dl>
        </Surface>

        <div className="mt-7 grid gap-3 min-[430px]:grid-cols-2">
          <Button
            nativeButton={false}
            render={<Link href={`/r/${restaurantSlug}`} />}
            role="link"
            size="lg"
          >
            Order more
          </Button>
          <Button
            nativeButton={false}
            render={<Link href={`/r/${restaurantSlug}/request-service`} />}
            role="link"
            size="lg"
            variant="outline"
          >
            Request service
          </Button>
        </div>
      </div>
    </section>
  );
}

export function CustomerCartScreen({
  backDestinationLabel,
  backHref,
  data,
  restaurantSlug,
}: CustomerCartScreenProps) {
  const { cart, setCart, itemInstructions } = useCustomerCart(restaurantSlug);
  const [announcement, setAnnouncement] = useState("");
  const [instructions, setInstructions] = useState("");
  const [needsCutlery, setNeedsCutlery] = useState(false);
  const [confirmingClear, setConfirmingClear] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<{
    itemCount: number;
    orderNumber: string;
  } | null>(null);

  useEffect(() => {
    const updateConnection = () => setIsOnline(window.navigator.onLine);
    updateConnection();
    window.addEventListener("online", updateConnection);
    window.addEventListener("offline", updateConnection);
    return () => {
      window.removeEventListener("online", updateConnection);
      window.removeEventListener("offline", updateConnection);
    };
  }, []);

  const lines = useMemo(
    () =>
      data.items.flatMap((item): CartLine[] => {
        const quantity = cart[item.id] ?? 0;
        return quantity > 0
          ? [
              {
                item,
                quantity,
                total: item.price * quantity,
                instructions: itemInstructions[item.id],
              },
            ]
          : [];
      }),
    [cart, data.items, itemInstructions],
  );

  const summary = useMemo(() => {
    const availableLines = lines.filter((line) => line.item.available);
    const itemCount = availableLines.reduce((total, line) => total + line.quantity, 0);
    const subtotal = availableLines.reduce((total, line) => total + line.total, 0);
    const serviceFee = subtotal > 0 ? customerCartPricing.serviceFee : 0;
    const taxes = Math.round(subtotal * customerCartPricing.taxRate);
    return { itemCount, subtotal, serviceFee, taxes, total: subtotal + serviceFee + taxes };
  }, [lines]);

  function updateQuantity(item: MenuItem, quantity: number) {
    setCart((current) => {
      const next = { ...current };
      if (quantity <= 0) delete next[item.id];
      else next[item.id] = quantity;
      return next;
    });
    setAnnouncement(
      quantity <= 0 ? `${item.name} removed from your cart.` : `${item.name} quantity ${quantity}.`,
    );
    setConfirmingClear(false);
  }

  function clearCart() {
    setCart(() => ({}));
    setConfirmingClear(false);
    setAnnouncement("Your cart has been cleared.");
  }

  async function placeOrder() {
    if (!isOnline || isSubmitting || summary.itemCount === 0) return;
    setIsSubmitting(true);
    setAnnouncement("Sending your order to the kitchen.");
    await new Promise((resolve) => window.setTimeout(resolve, 900));
    const orderNumber = String(Date.now()).slice(-4);
    setCompletedOrder({ itemCount: summary.itemCount, orderNumber });
    setCart(() => ({}));
    setIsSubmitting(false);
    setAnnouncement(`Order ${orderNumber} sent to the kitchen.`);
    window.scrollTo({
      top: 0,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }

  return (
    <div className="min-h-dvh bg-muted/45">
      <CustomerAppShell
        header={
          <CustomerBackBar
            pageTitle={completedOrder ? "Order confirmation" : "Your cart"}
            serviceHref={`/r/${restaurantSlug}/request-service`}
            destinationLabel={backDestinationLabel}
            fallbackHref={backHref}
          />
        }
      >
        {completedOrder ? (
          <OrderConfirmation
            itemCount={completedOrder.itemCount}
            orderNumber={completedOrder.orderNumber}
            restaurantSlug={restaurantSlug}
            tableLabel={data.restaurant.tableLabel}
          />
        ) : lines.length === 0 ? (
          <EmptyCart restaurantSlug={restaurantSlug} />
        ) : (
          <section className="px-5 pt-4 sm:px-6 sm:pt-6" aria-labelledby="cart-title">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <Text as="h1" id="cart-title" variant="title">
                  Your cart
                </Text>
                <Description className="mt-1">
                  Review everything before it goes to the kitchen.
                </Description>
              </div>
            </div>

            {confirmingClear ? (
              <Surface
                className="mt-5 flex items-start gap-3"
                role="alert"
                aria-labelledby="clear-cart-title"
                variant="flat"
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-secondary text-primary">
                  <Trash2 aria-hidden="true" className="size-4.5" />
                </span>
                <div className="min-w-0">
                  <Text as="h2" id="clear-cart-title" variant="label" weight="bold">
                    Clear your entire cart?
                  </Text>
                  <Description className="mt-1">
                    All dishes and quantities will be removed.
                  </Description>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button onClick={() => setConfirmingClear(false)} size="sm" variant="outline">
                      Keep my cart
                    </Button>
                    <Button
                      className="text-restaurant-error-ink hover:text-restaurant-error-ink"
                      onClick={clearCart}
                      size="sm"
                      variant="link"
                    >
                      Clear cart
                    </Button>
                  </div>
                </div>
              </Surface>
            ) : null}

            {!isOnline ? (
              <Notice
                className="mt-5"
                icon={<WifiOff className="size-5" />}
                role="status"
                title="You are offline"
                tone="error"
              >
                Your cart is safe. Reconnect before placing the order.
              </Notice>
            ) : null}

            <div className="mt-6 grid gap-6 sm:grid-cols-[minmax(0,1.15fr)_minmax(17rem,0.85fr)] sm:items-start">
              <div className="min-w-0 space-y-6">
                <Surface padding="default" variant="flat">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
                    <div className="min-w-0">
                      <Text as="h2" variant="heading">
                        Dishes
                      </Text>
                      <Text as="p" variant="caption" tone="muted" numeric className="mt-1">
                        <span className="sr-only">{summary.itemCount}</span>
                        <span aria-hidden="true" className="inline-flex">
                          <SlidingNumber value={summary.itemCount} />
                        </span>{" "}
                        {summary.itemCount === 1 ? "item" : "items"}
                      </Text>
                    </div>
                    <Button
                      aria-expanded={confirmingClear}
                      onClick={() => setConfirmingClear(true)}
                      size="sm"
                      type="button"
                      variant="link"
                      className="px-0 text-restaurant-error-ink hover:text-restaurant-error-ink"
                    >
                      <Trash2 aria-hidden="true" />
                      Clear cart
                    </Button>
                  </div>
                  <ul className="divide-y divide-border" aria-label="Items in your cart">
                    {lines.map((line) => (
                      <CartItemRow
                        key={line.item.id}
                        line={line}
                        onChangeQuantity={(quantity) => updateQuantity(line.item, quantity)}
                        onRemove={() => updateQuantity(line.item, 0)}
                        restaurantSlug={restaurantSlug}
                      />
                    ))}
                  </ul>
                  <Button
                    className="mt-5 w-full"
                    nativeButton={false}
                    render={<Link href={`/r/${restaurantSlug}`} />}
                    role="link"
                    variant="outline"
                  >
                    Add more dishes
                  </Button>
                </Surface>

                <Surface padding="default" variant="flat">
                  <Text as="h2" variant="heading">
                    Table details
                  </Text>
                  <Description size="caption" className="mt-1">
                    Help the team prepare your table exactly as you need it.
                  </Description>

                  <label className="mt-5 block text-label font-semibold" htmlFor="order-notes">
                    Special instructions
                  </label>
                  <Textarea
                    className="mt-2 rounded-inset"
                    id="order-notes"
                    maxLength={customerCartPricing.instructionLimit}
                    onChange={(event) => setInstructions(event.target.value)}
                    placeholder="For example, serve the drinks first"
                    value={instructions}
                  />
                  <div className="mt-2 flex items-start justify-between gap-4 text-caption text-muted-foreground">
                    <p>For allergies, please speak with our team.</p>
                    <p className="shrink-0 tabular-nums">
                      <span className="sr-only">
                        {instructions.length} of {customerCartPricing.instructionLimit} characters
                      </span>
                      <span aria-hidden="true" className="inline-flex">
                        <SlidingNumber value={instructions.length} />/
                        {customerCartPricing.instructionLimit}
                      </span>
                    </p>
                  </div>
                </Surface>
              </div>

              <div className="min-w-0 sm:sticky sm:top-28">
                <Surface padding="default" variant="flat">
                  <div className="flex items-center gap-3">
                    <span className="grid size-10 place-items-center rounded-full bg-secondary text-primary">
                      <ChefHat aria-hidden="true" className="size-5" />
                    </span>
                    <div>
                      <Text as="h2" variant="heading">
                        Order summary
                      </Text>
                      <Description size="caption" className="mt-0.5 flex items-center gap-1.5">
                        <Clock3 aria-hidden="true" className="size-3.5" />
                        Ready in about {customerCartPricing.estimatedPrepTime}
                      </Description>
                    </div>
                  </div>

                  <dl className="mt-6 grid gap-3">
                    <div className="flex items-center justify-between gap-4">
                      <Text as="dt" variant="body" tone="muted">
                        Item subtotal
                      </Text>
                      <Text as="dd" variant="body" numeric>
                        <Money value={summary.subtotal} />
                      </Text>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <Text as="dt" variant="body" tone="muted">
                        Dine-in service fee
                      </Text>
                      <Text as="dd" variant="body" numeric>
                        <Money value={summary.serviceFee} />
                      </Text>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <Text as="dt" variant="body" tone="muted">
                        {customerCartPricing.taxLabel}
                      </Text>
                      <Text as="dd" variant="body" numeric>
                        <Money value={summary.taxes} />
                      </Text>
                    </div>
                    <div className="mt-1 flex items-center justify-between gap-4 border-t border-border pt-4">
                      <Text as="dt" variant="heading">
                        Total
                      </Text>
                      <Text as="dd" variant="heading" numeric>
                        <Money value={summary.total} />
                      </Text>
                    </div>
                  </dl>

                  <button
                    aria-pressed={needsCutlery}
                    className="mt-5 flex min-h-14 w-full items-center gap-3 rounded-inset border border-border bg-card p-4 text-left transition-[background-color,border-color,transform] duration-200 ease-out outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background active:translate-y-px"
                    onClick={() => {
                      setNeedsCutlery((current) => !current);
                      setAnnouncement(
                        needsCutlery ? "Cutlery request removed." : "Cutlery requested.",
                      );
                    }}
                    type="button"
                  >
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-secondary text-primary">
                      <Utensils aria-hidden="true" className="size-4.5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-label font-semibold">Request cutlery</span>
                      <span className="block text-caption text-muted-foreground">
                        Ask the team for spoons, forks or knives.
                      </span>
                    </span>
                    <span
                      aria-hidden="true"
                      className={`grid size-6 shrink-0 place-items-center rounded-full border transition-colors duration-200 ease-out ${
                        needsCutlery
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-input bg-background text-transparent"
                      }`}
                    >
                      <Check className="size-3.5" />
                    </span>
                  </button>

                  <p className="mt-5 flex items-start gap-2 rounded-inset bg-secondary p-3 text-caption text-secondary-foreground">
                    <RefreshCw aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
                    Quantities and totals update immediately. Payment is collected at your table.
                  </p>
                </Surface>
              </div>
            </div>
          </section>
        )}

        {!completedOrder && lines.length > 0 ? (
          <BottomActionBar role="region" aria-label="Cart actions">
            <Button
              className="w-full"
              disabled={!isOnline || summary.itemCount === 0}
              isLoading={isSubmitting}
              loadingText="Sending order"
              onClick={placeOrder}
              size="xl"
              type="button"
            >
              Place order
              <ArrowRight aria-hidden="true" />
            </Button>
          </BottomActionBar>
        ) : null}

        <p aria-live="polite" className="sr-only" role="status">
          {announcement}
        </p>
      </CustomerAppShell>
    </div>
  );
}

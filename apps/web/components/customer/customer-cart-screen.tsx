"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  IconArrowRight,
  IconCheck,
  IconChefHat,
  IconClockHour3,
  IconPhotoOff,
  IconRefresh,
  IconShoppingBag,
  IconToolsKitchen2,
  IconTrash,
  IconWifiOff,
} from "@tabler/icons-react";
import { CustomerAppShell } from "@workspace/ui/components/app-shell";
import { Badge } from "@workspace/ui/components/badge";
import { BottomActionBar } from "@workspace/ui/components/bottom-action-bar";
import { Button } from "@workspace/ui/components/button";
import { Textarea } from "@workspace/ui/components/m3e/textarea";
import { Notice } from "@workspace/ui/components/notice";
import { QuantityControl } from "@workspace/ui/components/quantity-control";
import { SlidingNumber } from "@workspace/ui/components/sliding-number";
import { Surface } from "@workspace/ui/components/surface";
import { Description, Text } from "@workspace/ui/components/typography";

import { useCustomerCart, useCustomerCheckout, useCustomerMenu } from "@/lib/customer-cart";
import { getCustomerCartSummary } from "@/lib/customer-cart-summary";
import { createCheckout } from "@/lib/customer-checkout";
import { orderTaxLabel } from "@/lib/order-pricing";

import { customerCartPricing } from "@/data/static/customer-cart";
import { customerDesignPreview } from "@/data/static/customer-design-preview";
import type { CustomerMenuData, MenuItem } from "@/data/static/customer-menu";

import { CustomerBackBar } from "./customer-back-bar";
import { CheckoutLoading } from "./customer-checkout-parts";
import { CustomerMoney as Money } from "./customer-money";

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
    <li
      className={`grid gap-3 py-5 first:pt-0 last:pb-0 min-[430px]:gap-4 ${item.image ? "grid-cols-[5.5rem_minmax(0,1fr)] min-[430px]:grid-cols-[6.5rem_minmax(0,1fr)]" : "grid-cols-1"}`}
    >
      {item.image && (
        <Link
          aria-label={`View ${item.name}`}
          className="relative aspect-square overflow-hidden rounded-inset bg-muted outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          href={`/r/${restaurantSlug}/items/${encodeURIComponent(item.id)}?from=cart`}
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
              <IconPhotoOff aria-hidden="true" className="size-5" />
              <span className="sr-only">Image unavailable</span>
            </span>
          )}
        </Link>
      )}

      <div className="flex min-w-0 flex-col">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Link
              className="rounded-sm outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              href={`/r/${restaurantSlug}/items/${encodeURIComponent(item.id)}?from=cart`}
            >
              <Text as="h3" variant="label" weight="bold" className="wrap-anywhere">
                {item.name}
              </Text>
            </Link>
            {item.selectedOptions?.length ? (
              <p className="mt-2 text-caption text-muted-foreground">
                {item.selectedOptions
                  .map((option) => `${option.group}: ${option.name}`)
                  .join(" · ")}
              </p>
            ) : null}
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
              {item.configurationInvalid ? "Choose options" : "Unavailable"}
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
            <Button onClick={onRemove} size="sm" type="button" variant="outline">
              Remove item
            </Button>
          )}
          <Button
            aria-label={`Remove ${item.name} from cart`}
            className="h-auto min-h-11 px-2.5 text-restaurant-error-ink hover:bg-restaurant-error-soft"
            onClick={onRemove}
            size="sm"
            type="button"
            variant="ghost"
          >
            <IconTrash aria-hidden="true" />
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
        <span className="grid size-20 place-items-center rounded-full bg-secondary-container text-primary">
          <IconShoppingBag aria-hidden="true" className="size-8" stroke={1.75} />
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
          <IconArrowRight aria-hidden="true" />
        </Button>
      </div>
    </section>
  );
}

export function CustomerCartScreen({
  backDestinationLabel,
  backHref,
  data: initialData,
  restaurantSlug,
}: CustomerCartScreenProps) {
  const data = useCustomerMenu(initialData, restaurantSlug);
  const router = useRouter();
  const { ready, checkout, saveCheckout } = useCustomerCheckout(restaurantSlug);
  const { cart, setCart, itemInstructions, checkoutDetails, setCheckoutDetails } =
    useCustomerCart(restaurantSlug);
  const [announcement, setAnnouncement] = useState("");
  const { instructions, needsCutlery } = checkoutDetails;
  const [checkoutError, setCheckoutError] = useState("");
  const [confirmingClear, setConfirmingClear] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [isSubmitting, startNavigation] = useTransition();

  useEffect(() => {
    const updateConnection = () => setIsOnline(customerDesignPreview || window.navigator.onLine);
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
                instructions:
                  item.allowInstructions === false ? undefined : itemInstructions[item.id],
              },
            ]
          : [];
      }),
    [cart, data.items, itemInstructions],
  );

  const summary = getCustomerCartSummary(data.items, cart, data.billing);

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

  function placeOrder() {
    if (!isOnline || isSubmitting || summary.itemCount === 0) return;
    setCheckoutError("");
    try {
      if (
        !checkout?.orderId &&
        (checkout?.paymentStatus === "pending" || checkout?.paymentStatus === "paid")
      ) {
        router.push(`/r/${restaurantSlug}/payment`);
        return;
      }
      saveCheckout(createCheckout(data, restaurantSlug, cart, itemInstructions, checkoutDetails));
      startNavigation(() => router.push(`/r/${restaurantSlug}/payment`));
    } catch (cause) {
      setCheckoutError(
        cause instanceof Error ? cause.message : "Please review your cart before continuing.",
      );
    }
  }

  return (
    <div className="min-h-dvh bg-muted/45">
      <CustomerAppShell
        header={
          <CustomerBackBar
            pageTitle="Your cart"
            serviceHref={`/r/${restaurantSlug}/request-service`}
            destinationLabel={backDestinationLabel}
            fallbackHref={backHref}
          />
        }
      >
        {!ready ? (
          <CheckoutLoading />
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

            {checkoutError ? (
              <Notice className="mt-5" tone="error" role="alert" title="Review your cart">
                {checkoutError}
              </Notice>
            ) : null}

            {!checkout?.orderId &&
            (checkout?.paymentStatus === "pending" || checkout?.paymentStatus === "paid") ? (
              <Notice className="mt-5" tone="warning" title="Finish your existing checkout">
                A payment is already in progress. Continue to check its status before starting
                another order.
              </Notice>
            ) : null}

            {confirmingClear ? (
              <Surface
                className="mt-5 flex items-start gap-3"
                role="alert"
                aria-labelledby="clear-cart-title"
                variant="flat"
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-secondary-container text-primary">
                  <IconTrash aria-hidden="true" className="size-4.5" />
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
                icon={<IconWifiOff className="size-5" />}
                role="status"
                title="You are offline"
                tone="error"
              >
                Your cart is safe. Reconnect before placing the order.
              </Notice>
            ) : null}

            {summary.hasUnavailableItems ? (
              <Notice
                className="mt-5"
                tone="warning"
                title="Some dishes are unavailable"
                role="alert"
              >
                Remove the unavailable dishes below to continue to payment.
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
                      <IconTrash aria-hidden="true" />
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
                    className="mt-2"
                    id="order-notes"
                    maxLength={customerCartPricing.instructionLimit}
                    onChange={(event) => setCheckoutDetails({ instructions: event.target.value })}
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
                    <span className="grid size-10 place-items-center rounded-full bg-secondary-container text-primary">
                      <IconChefHat aria-hidden="true" className="size-5" />
                    </span>
                    <div>
                      <Text as="h2" variant="heading">
                        Order summary
                      </Text>
                      <Description size="caption" className="mt-0.5 flex items-center gap-1.5">
                        <IconClockHour3 aria-hidden="true" className="size-3.5" />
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
                        {data.billing?.chargeLabel ?? "Dine-in service fee"}
                      </Text>
                      <Text as="dd" variant="body" numeric>
                        <Money value={summary.serviceFee} />
                      </Text>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <Text as="dt" variant="body" tone="muted">
                        {orderTaxLabel(data.billing)}
                      </Text>
                      <Text as="dd" variant="body" numeric>
                        <Money value={summary.taxes} />
                      </Text>
                    </div>
                    {!!summary.roundOff && (
                      <div className="flex items-center justify-between gap-4">
                        <dt className="text-body text-muted-foreground">Round off</dt>
                        <dd>
                          <Money value={summary.roundOff} />
                        </dd>
                      </div>
                    )}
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
                      setCheckoutDetails({ needsCutlery: !needsCutlery });
                      setAnnouncement(
                        needsCutlery ? "Cutlery request removed." : "Cutlery requested.",
                      );
                    }}
                    type="button"
                  >
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-secondary-container text-primary">
                      <IconToolsKitchen2 aria-hidden="true" className="size-4.5" />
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
                      <IconCheck className="size-3.5" />
                    </span>
                  </button>

                  <p className="mt-5 flex items-start gap-2 rounded-inset bg-secondary-container p-3 text-caption text-on-secondary-container">
                    <IconRefresh aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
                    Review your payment options next. Nothing has been sent to the kitchen yet.
                  </p>
                </Surface>
              </div>
            </div>
          </section>
        )}

        {ready && lines.length > 0 ? (
          <BottomActionBar role="region" aria-label="Cart actions">
            <Button
              className="w-full"
              disabled={!isOnline || summary.itemCount === 0}
              isLoading={isSubmitting}
              loadingText="Opening payment options"
              onClick={placeOrder}
              size="xl"
              type="button"
            >
              Place order
              <IconArrowRight aria-hidden="true" />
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

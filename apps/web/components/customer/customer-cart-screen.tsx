"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { QuantityControl } from "@workspace/ui/behavior/quantity-control";
import { SlidingNumber } from "@workspace/ui/behavior/sliding-number";
import {
  Alert as NativeM3Alert,
  AlertDescription as NativeM3AlertDescription,
  AlertTitle as NativeM3AlertTitle,
} from "@workspace/ui/components/m3e/alert";
import { Badge } from "@workspace/ui/components/m3e/badge";
import { Button } from "@workspace/ui/components/m3e/button";
import {
  Card as NativeM3Card,
  CardContent as NativeM3CardContent,
} from "@workspace/ui/components/m3e/card";
import { Checkbox } from "@workspace/ui/components/m3e/checkbox";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
} from "@workspace/ui/components/m3e/field";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Textarea } from "@workspace/ui/components/m3e/textarea";

import { useCustomerCart, useCustomerCheckout, useCustomerMenu } from "@/lib/customer-cart";
import { getCustomerCartSummary } from "@/lib/customer-cart-summary";
import { createCheckout } from "@/lib/customer-checkout";
import { orderTaxLabel } from "@/lib/order-pricing";

import { CustomerAppShell } from "@/components/layout/app-shell";
import { BottomActionBar } from "@/components/layout/bottom-action-bar";

import { customerCartPricing } from "@/data/static/customer-cart";
import { customerDesignPreview } from "@/data/static/customer-design-preview";
import { type CustomerMenuData, type MenuItem } from "@/data/static/customer-menu";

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
          className="relative aspect-square overflow-hidden rounded-md bg-muted outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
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
              <Icon name="hide_image" aria-hidden="true" className="size-5" />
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
              <h3 className={"text-label-large"}>{item.name}</h3>
            </Link>
            {item.selectedOptions?.length ? (
              <p className="mt-2 text-body-small text-muted-foreground">
                {item.selectedOptions
                  .map((option) => `${option.group}: ${option.name}`)
                  .join(" · ")}
              </p>
            ) : null}
            {line.instructions ? (
              <p className={"text-body-small"}>Special instructions: {line.instructions}</p>
            ) : null}
          </div>
          <p className={"text-label-large"}>
            <Money value={total} />
          </p>
        </div>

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
          {!item.available ? (
            <Badge variant={"tertiary"}>
              {item.configurationInvalid ? "Choose options" : "Unavailable"}
            </Badge>
          ) : null}
        </div>

        <div className="mt-auto flex flex-wrap items-end justify-between gap-2 pt-3">
          {item.available ? (
            <QuantityControl
              label={item.name}
              max={customerCartPricing.maximumItemQuantity}
              value={quantity}
              onValueChange={onChangeQuantity}
            ></QuantityControl>
          ) : (
            <Button onClick={onRemove} type="button" variant={"outline"}>
              Remove item
            </Button>
          )}
          <Button
            aria-label={`Remove ${item.name} from cart`}
            onClick={onRemove}
            type="button"
            variant={"ghost"}
          >
            <Icon name="delete" aria-hidden="true" />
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
          <Icon name="shopping_bag" aria-hidden="true" className="size-8" />
        </span>
        <h1 className={"text-headline-small"}>Your cart is waiting</h1>
        <p className={"text-body-medium"}>
          Add a few favourites from the menu and they will appear here.
        </p>
        <Button nativeButton={false} render={<Link href={`/r/${restaurantSlug}`} />} role="link">
          Explore the menu
          <Icon name="arrow_forward" aria-hidden="true" />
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
                <h1 id="cart-title" className={"text-headline-small"}>
                  Your cart
                </h1>
                <p className={"text-body-medium"}>
                  Review everything before it goes to the kitchen.
                </p>
              </div>
            </div>

            {checkoutError ? (
              <NativeM3Alert variant={"destructive"} role={"alert"}>
                <NativeM3AlertTitle>{"Review your cart"}</NativeM3AlertTitle>
                <NativeM3AlertDescription>{checkoutError}</NativeM3AlertDescription>
              </NativeM3Alert>
            ) : null}

            {!checkout?.orderId &&
            (checkout?.paymentStatus === "pending" || checkout?.paymentStatus === "paid") ? (
              <NativeM3Alert variant={"tertiary"} role={"status"}>
                <NativeM3AlertTitle>{"Finish your existing checkout"}</NativeM3AlertTitle>
                <NativeM3AlertDescription>
                  A payment is already in progress. Continue to check its status before starting
                  another order.
                </NativeM3AlertDescription>
              </NativeM3Alert>
            ) : null}

            {confirmingClear ? (
              <NativeM3Card role="alert" aria-labelledby="clear-cart-title" variant={"outlined"}>
                <NativeM3CardContent>
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-secondary-container text-primary">
                    <Icon name="delete" aria-hidden="true" className="size-4.5" />
                  </span>
                  <div className="min-w-0">
                    <h2 id="clear-cart-title" className={"text-label-large"}>
                      Clear your entire cart?
                    </h2>
                    <p className={"text-body-medium"}>All dishes and quantities will be removed.</p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <Button onClick={() => setConfirmingClear(false)} variant={"outline"}>
                        Keep my cart
                      </Button>
                      <Button onClick={clearCart} variant={"link"}>
                        Clear cart
                      </Button>
                    </div>
                  </div>
                </NativeM3CardContent>
              </NativeM3Card>
            ) : null}

            {!isOnline ? (
              <NativeM3Alert variant={"destructive"} role={"status"}>
                {<Icon name="wifi_off" className="size-5" />}
                <NativeM3AlertTitle>{"You are offline"}</NativeM3AlertTitle>
                <NativeM3AlertDescription>
                  Your cart is safe. Reconnect before placing the order.
                </NativeM3AlertDescription>
              </NativeM3Alert>
            ) : null}

            {summary.hasUnavailableItems ? (
              <NativeM3Alert variant={"tertiary"} role={"alert"}>
                <NativeM3AlertTitle>{"Some dishes are unavailable"}</NativeM3AlertTitle>
                <NativeM3AlertDescription>
                  Remove the unavailable dishes below to continue to payment.
                </NativeM3AlertDescription>
              </NativeM3Alert>
            ) : null}

            <div className="mt-6 grid gap-6 sm:grid-cols-[minmax(0,1.15fr)_minmax(17rem,0.85fr)] sm:items-start">
              <div className="min-w-0 space-y-6">
                <NativeM3Card variant={"outlined"}>
                  <NativeM3CardContent>
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
                      <div className="min-w-0">
                        <h2 className={"text-title-large"}>Dishes</h2>
                        <p className={"text-body-small"}>
                          <span className="sr-only">{summary.itemCount}</span>
                          <span aria-hidden="true" className="inline-flex">
                            <SlidingNumber value={summary.itemCount} />
                          </span>{" "}
                          {summary.itemCount === 1 ? "item" : "items"}
                        </p>
                      </div>
                      <Button
                        aria-expanded={confirmingClear}
                        onClick={() => setConfirmingClear(true)}
                        type="button"
                        variant={"link"}
                      >
                        <Icon name="delete" aria-hidden="true" />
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
                      nativeButton={false}
                      render={<Link href={`/r/${restaurantSlug}`} />}
                      role="link"
                      variant={"outline"}
                    >
                      Add more dishes
                    </Button>
                  </NativeM3CardContent>
                </NativeM3Card>

                <NativeM3Card variant={"outlined"}>
                  <NativeM3CardContent>
                    <h2 className={"text-title-large"}>Table details</h2>
                    <p className={"text-body-small"}>
                      Help the team prepare your table exactly as you need it.
                    </p>
                    <label
                      className="mt-5 block text-label-large font-semibold"
                      htmlFor="order-notes"
                    >
                      Special instructions
                    </label>
                    <Textarea
                      id="order-notes"
                      maxLength={customerCartPricing.instructionLimit}
                      onChange={(event) => setCheckoutDetails({ instructions: event.target.value })}
                      placeholder="For example, serve the drinks first"
                      value={instructions}
                    ></Textarea>
                    <div className="mt-2 flex items-start justify-between gap-4 text-body-small text-muted-foreground">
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
                  </NativeM3CardContent>
                </NativeM3Card>
              </div>

              <div className="min-w-0 sm:sticky sm:top-28">
                <NativeM3Card variant={"outlined"}>
                  <NativeM3CardContent>
                    <div className="flex items-center gap-3">
                      <span className="grid size-10 place-items-center rounded-full bg-secondary-container text-primary">
                        <Icon name="chef_hat" aria-hidden="true" className="size-5" />
                      </span>
                      <div>
                        <h2 className={"text-title-large"}>Order summary</h2>
                        <p className={"text-body-small"}>
                          <Icon name="schedule" aria-hidden="true" className="size-3.5" />
                          Ready in about {customerCartPricing.estimatedPrepTime}
                        </p>
                      </div>
                    </div>
                    <dl className="mt-6 grid gap-3">
                      <div className="flex items-center justify-between gap-4">
                        <dt className={"text-body-medium"}>Item subtotal</dt>
                        <dd className={"text-body-medium"}>
                          <Money value={summary.subtotal} />
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-4">
                        <dt className={"text-body-medium"}>
                          {data.billing?.chargeLabel ?? "Dine-in service fee"}
                        </dt>
                        <dd className={"text-body-medium"}>
                          <Money value={summary.serviceFee} />
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-4">
                        <dt className={"text-body-medium"}>{orderTaxLabel(data.billing)}</dt>
                        <dd className={"text-body-medium"}>
                          <Money value={summary.taxes} />
                        </dd>
                      </div>
                      {!!summary.roundOff && (
                        <div className="flex items-center justify-between gap-4">
                          <dt className="text-body-medium text-muted-foreground">Round off</dt>
                          <dd>
                            <Money value={summary.roundOff} />
                          </dd>
                        </div>
                      )}
                      <div className="mt-1 flex items-center justify-between gap-4 border-t border-border pt-4">
                        <dt className={"text-title-large"}>Total</dt>
                        <dd className={"text-title-large"}>
                          <Money value={summary.total} />
                        </dd>
                      </div>
                    </dl>
                    <Field orientation="horizontal">
                      <Checkbox
                        id="request-cutlery"
                        checked={needsCutlery}
                        onCheckedChange={(checked) => {
                          setCheckoutDetails({ needsCutlery: checked });
                          setAnnouncement(
                            checked ? "Cutlery requested." : "Cutlery request removed.",
                          );
                        }}
                      />
                      <FieldContent>
                        <FieldLabel htmlFor="request-cutlery">Request cutlery</FieldLabel>
                        <FieldDescription>
                          Ask the team for spoons, forks or knives.
                        </FieldDescription>
                      </FieldContent>
                    </Field>
                    <p className="mt-5 flex items-start gap-2 rounded-md bg-secondary-container p-3 text-body-small text-on-secondary-container">
                      <Icon
                        name="refresh"
                        aria-hidden="true"
                        className="mt-0.5 size-3.5 shrink-0"
                      />
                      Review your payment options next. Nothing has been sent to the kitchen yet.
                    </p>
                  </NativeM3CardContent>
                </NativeM3Card>
              </div>
            </div>
          </section>
        )}
        {ready && lines.length > 0 ? (
          <BottomActionBar role="region" aria-label="Cart actions">
            <Button
              onClick={placeOrder}
              type="button"
              disabled={!isOnline || summary.itemCount === 0 || isSubmitting}
              aria-busy={isSubmitting}
            >
              {isSubmitting ? (
                "Opening payment options"
              ) : (
                <>
                  Place order
                  <Icon name="arrow_forward" aria-hidden="true" />
                </>
              )}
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

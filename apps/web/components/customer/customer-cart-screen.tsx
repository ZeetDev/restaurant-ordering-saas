"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { hapticFeedback } from "@workspace/ui/behavior/haptics";
import { QuantityControl } from "@workspace/ui/behavior/quantity-control";
import { SlidingNumber } from "@workspace/ui/behavior/sliding-number";
import { TextareaField } from "@workspace/ui/behavior/textarea-field";
import { Alert, AlertDescription, AlertTitle } from "@workspace/ui/components/m3e/alert";
import { Button } from "@workspace/ui/components/m3e/button";
import { Checkbox } from "@workspace/ui/components/m3e/checkbox";
import { Field, FieldLabel } from "@workspace/ui/components/m3e/field";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Shape } from "@workspace/ui/components/m3e/shape";
import { Typography } from "@workspace/ui/components/m3e/typography";

import { useCustomerCart, useCustomerCheckout, useCustomerMenu } from "@/lib/customer-cart";
import { getCustomerCartSummary } from "@/lib/customer-cart-summary";
import { createCheckout } from "@/lib/customer-checkout";

import { CustomerAppShell } from "@/components/layout/app-shell";
import { BottomActionBar } from "@/components/layout/bottom-action-bar";

import { customerCartPricing } from "@/data/static/customer-cart";
import { customerDesignPreview } from "@/data/static/customer-design-preview";
import type { CustomerMenuData, MenuItem } from "@/data/static/customer-menu";

import { CustomerBackBar } from "./customer-back-bar";
import { CheckoutLoading } from "./customer-checkout-parts";
import { CustomerMenuPhoto } from "./customer-menu-photo";
import { CustomerMoney } from "./customer-money";
import { CustomerPriceBreakdown } from "./customer-price-breakdown";

function CartItemRow({
  id,
  item,
  instructions,
  quantity,
  restaurantSlug,
  onChangeQuantity,
}: {
  id: string;
  item?: MenuItem;
  instructions?: string;
  quantity: number;
  restaurantSlug: string;
  onChangeQuantity: (quantity: number) => void;
}) {
  const name = item?.name ?? "Dish removed from the menu";
  const editHref = `/r/${restaurantSlug}/items/${encodeURIComponent(id)}?from=cart`;

  return (
    <li className="grid gap-2.5 py-4 first:pt-0 last:pb-0">
      <div className="flex items-start gap-3">
        {item?.image ? (
          <div className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-surface-container-high min-[400px]:size-18">
            <CustomerMenuPhoto
              src={item.image}
              alt={item.imageAlt}
              className="object-contain p-1"
              sizes="72px"
            />
          </div>
        ) : null}
        <div className="min-w-0 flex-1 space-y-1">
          <Typography as="h3" variant="S2" className="wrap-anywhere">
            {name}
          </Typography>
          {item?.selectedOptions?.length ? (
            <Typography variant="B2" tone="muted" className="wrap-anywhere">
              {item.selectedOptions.map((option) => option.name).join(", ")}
            </Typography>
          ) : null}
          {instructions && item?.allowInstructions !== false ? (
            <Typography variant="B2" tone="muted" className="wrap-anywhere">
              {instructions}
            </Typography>
          ) : null}
          {item?.available ? (
            <Typography as="div" variant="S3">
              <CustomerMoney value={quantity * item.price} />
            </Typography>
          ) : (
            <Typography variant="S3" tone="error">
              {item?.configurationInvalid ? "Review options" : "Unavailable"}
            </Typography>
          )}
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        {item?.available ? (
          <QuantityControl
            label={name}
            max={customerCartPricing.maximumItemQuantity}
            value={quantity}
            onValueChange={onChangeQuantity}
          />
        ) : null}
        <div className="ms-auto flex flex-wrap items-center gap-1">
          {item && (item.available || item.configurationInvalid) ? (
            <Button
              aria-label={`Edit ${name}`}
              nativeButton={false}
              role="link"
              render={<Link href={editHref} />}
              size="icon-sm"
              variant="tonal"
            >
              <Icon name="edit" />
            </Button>
          ) : null}
          <Button
            aria-label={`Remove ${name} from cart`}
            onClick={() => onChangeQuantity(0)}
            size="icon-sm"
            variant="ghost"
          >
            <Icon name="delete" />
          </Button>
        </div>
      </div>
    </li>
  );
}

export function CustomerCartScreen({
  backDestinationLabel,
  backHref,
  data: initialData,
  restaurantSlug,
}: {
  backDestinationLabel: string;
  backHref: string;
  data: CustomerMenuData;
  restaurantSlug: string;
}) {
  const data = useCustomerMenu(initialData, restaurantSlug);
  const router = useRouter();
  const { ready, checkout, saveCheckout } = useCustomerCheckout(restaurantSlug);
  const { cart, setCart, itemInstructions, checkoutDetails, setCheckoutDetails } =
    useCustomerCart(restaurantSlug);
  const [announcement, setAnnouncement] = useState("");
  const [checkoutError, setCheckoutError] = useState("");
  const [confirmingClear, setConfirmingClear] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [isSubmitting, startNavigation] = useTransition();
  const base = `/r/${restaurantSlug}`;
  const unfinished = Boolean(
    !checkout?.orderId &&
    (checkout?.paymentStatus === "pending" || checkout?.paymentStatus === "paid"),
  );

  useEffect(() => {
    const updateConnection = () => setIsOnline(customerDesignPreview || navigator.onLine);
    updateConnection();
    window.addEventListener("online", updateConnection);
    window.addEventListener("offline", updateConnection);
    return () => {
      window.removeEventListener("online", updateConnection);
      window.removeEventListener("offline", updateConnection);
    };
  }, []);

  const dishes = new Map(data.items.map((item) => [item.id, item]));
  const lines = Object.entries(cart)
    .filter(([, quantity]) => quantity > 0)
    .map(([id, quantity]) => ({ id, quantity, item: dishes.get(id) }));
  const itemCount = lines.reduce((sum, { quantity }) => sum + quantity, 0);
  const summary = getCustomerCartSummary(data.items, cart, data.billing);
  const hasUnavailable = lines.some(({ item }) => !item?.available);

  function changeQuantity(id: string, name: string, quantity: number) {
    setCart((current) => {
      const next = { ...current };
      if (quantity <= 0) delete next[id];
      else next[id] = quantity;
      return next;
    });
    setAnnouncement(quantity > 0 ? `${name}, quantity ${quantity}.` : `${name} removed from cart.`);
    setCheckoutError("");
    setConfirmingClear(false);
    hapticFeedback("selection");
  }

  function clearCart() {
    setCart(() => ({}));
    setConfirmingClear(false);
    setCheckoutError("");
    setAnnouncement("Your cart is empty.");
    hapticFeedback("selection");
  }

  function continueToPayment() {
    if (!isOnline || isSubmitting || (!unfinished && (hasUnavailable || !summary.itemCount)))
      return;
    setCheckoutError("");
    hapticFeedback("tap");
    try {
      if (!unfinished)
        saveCheckout(createCheckout(data, restaurantSlug, cart, itemInstructions, checkoutDetails));
      startNavigation(() => router.push(`${base}/checkout`));
    } catch (cause) {
      setCheckoutError(
        cause instanceof Error ? cause.message : "Review your cart before continuing.",
      );
    }
  }

  return (
    <div className="min-h-dvh bg-surface-container">
      <CustomerAppShell
        header={
          <CustomerBackBar
            pageTitle="Cart"
            destinationLabel={backDestinationLabel}
            fallbackHref={backHref}
            serviceHref={`${base}/request-service`}
          />
        }
      >
        {!ready ? (
          <CheckoutLoading />
        ) : (
          <section
            aria-labelledby="cart-title"
            className="space-y-5 px-4 pt-5 pb-6 min-[375px]:px-5 sm:px-6 sm:pt-6"
          >
            <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-1">
              <Typography as="h1" id="cart-title" variant="H1">
                Your cart
              </Typography>
              {itemCount > 0 ? (
                <Typography as="div" variant="B2" tone="muted">
                  <span className="sr-only">{itemCount}</span>
                  <span aria-hidden="true">
                    <SlidingNumber value={itemCount} />
                  </span>{" "}
                  {itemCount === 1 ? "item" : "items"}
                </Typography>
              ) : null}
            </div>

            {unfinished ? (
              <Alert variant="tertiary" role="status">
                <Icon name="payments" />
                <AlertTitle>
                  {checkout?.paymentStatus === "paid" ? "Payment confirmed" : "Payment in progress"}
                </AlertTitle>
                <AlertDescription>
                  {checkout?.paymentStatus === "paid"
                    ? "Return to checkout to finish sending your order."
                    : "Check your existing payment before starting another order."}
                </AlertDescription>
              </Alert>
            ) : null}
            {!isOnline || checkoutError ? (
              <Alert variant="destructive" role="alert">
                <Icon name={!isOnline ? "wifi_off" : "warning"} />
                <AlertTitle>{!isOnline ? "You’re offline" : "Review your cart"}</AlertTitle>
                <AlertDescription>
                  {!isOnline ? "Your cart is saved. Reconnect to continue." : checkoutError}
                </AlertDescription>
              </Alert>
            ) : null}
            {hasUnavailable ? (
              <Alert variant="tertiary" role="status">
                <Icon name="info" />
                <AlertTitle>Some dishes need your attention</AlertTitle>
                <AlertDescription>
                  Remove unavailable dishes or update their options.
                </AlertDescription>
              </Alert>
            ) : null}

            {!lines.length ? (
              <div className="grid justify-items-start gap-3 rounded-3xl bg-primary-container p-5 text-on-primary-container sm:p-7">
                <Shape
                  name="6-sided-cookie"
                  aria-hidden="true"
                  className="grid size-16 place-items-center bg-surface-container-low text-primary motion-reduce:transition-none"
                >
                  <Icon name="shopping_bag" size={30} />
                </Shape>
                <Typography as="h2" variant="S1">
                  Your cart is empty
                </Typography>
                <Typography variant="B2">Add a dish from the menu to start your order.</Typography>
                <Button nativeButton={false} role="link" render={<Link href={base} />}>
                  Browse menu
                </Button>
              </div>
            ) : (
              <div className="grid gap-5 min-[700px]:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] min-[700px]:items-start">
                <div className="min-w-0 space-y-5">
                  <section
                    aria-labelledby="cart-dishes"
                    className="rounded-2xl bg-surface-container-low p-4 sm:p-5"
                  >
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-1">
                      <Typography as="h2" id="cart-dishes" variant="S1">
                        Dishes
                      </Typography>
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-expanded={confirmingClear}
                        onClick={() => setConfirmingClear(true)}
                      >
                        Clear cart
                      </Button>
                    </div>
                    {confirmingClear ? (
                      <section
                        aria-labelledby="clear-cart-title"
                        className="mb-4 space-y-2 rounded-xl bg-tertiary-container p-3 text-on-tertiary-container"
                      >
                        <Typography as="h3" variant="S2" id="clear-cart-title">
                          Remove all dishes?
                        </Typography>
                        <div className="flex flex-wrap gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setConfirmingClear(false)}
                          >
                            Keep dishes
                          </Button>
                          <Button size="sm" onClick={clearCart}>
                            Clear cart
                          </Button>
                        </div>
                      </section>
                    ) : null}
                    <ul className="divide-y divide-outline-variant">
                      {lines.map(({ id, item, quantity }) => (
                        <CartItemRow
                          key={id}
                          id={id}
                          item={item}
                          instructions={itemInstructions[id]}
                          quantity={quantity}
                          restaurantSlug={restaurantSlug}
                          onChangeQuantity={(value) =>
                            changeQuantity(id, item?.name ?? "Dish", value)
                          }
                        />
                      ))}
                    </ul>
                    <div className="mt-4 border-t border-outline-variant pt-3">
                      <Button
                        nativeButton={false}
                        role="link"
                        render={<Link href={base} />}
                        variant="tonal"
                        size="sm"
                      >
                        <Icon name="add" />
                        Add more dishes
                      </Button>
                    </div>
                  </section>

                  <section aria-labelledby="table-details" className="grid gap-3">
                    <Typography as="h2" id="table-details" variant="S1">
                      Table details
                    </Typography>
                    <TextareaField
                      id="order-notes"
                      label="Order note"
                      optional
                      description="For allergies, speak to a member of staff."
                      placeholder="e.g. Serve drinks first"
                      leftIcon={<Icon name="edit_note" />}
                      maxLength={customerCartPricing.instructionLimit}
                      value={checkoutDetails.instructions}
                      onChange={(event) => setCheckoutDetails({ instructions: event.target.value })}
                    />
                    <Field orientation="horizontal">
                      <Checkbox
                        id="request-cutlery"
                        checked={checkoutDetails.needsCutlery}
                        onCheckedChange={(checked) => {
                          setCheckoutDetails({ needsCutlery: checked });
                          hapticFeedback("selection");
                        }}
                      />
                      <FieldLabel htmlFor="request-cutlery">Include cutlery</FieldLabel>
                    </Field>
                  </section>
                </div>

                <section
                  aria-labelledby="cart-pricing"
                  className="min-w-0 rounded-3xl bg-secondary-container p-4 text-on-secondary-container sm:p-5 min-[700px]:sticky min-[700px]:top-24"
                >
                  <Typography as="h2" id="cart-pricing" variant="S1" className="mb-4">
                    Price details
                  </Typography>
                  <CustomerPriceBreakdown prices={summary} billing={data.billing} />
                </section>
              </div>
            )}
          </section>
        )}
        {ready && (lines.length > 0 || unfinished) ? (
          <BottomActionBar role="region" aria-label="Cart actions">
            <div>
              <Typography variant="Caption" tone="muted">
                Order total
              </Typography>
              <Typography as="div" variant="S2">
                <CustomerMoney value={unfinished ? checkout!.total : summary.total} />
              </Typography>
            </div>
            <Button
              onClick={continueToPayment}
              disabled={
                !isOnline || isSubmitting || (!unfinished && (hasUnavailable || !summary.itemCount))
              }
              aria-busy={isSubmitting}
            >
              {isSubmitting ? "Opening…" : unfinished ? "Resume checkout" : "Continue to payment"}
              <Icon name="arrow_forward" />
            </Button>
          </BottomActionBar>
        ) : null}
        <span className="sr-only" role="status">
          {announcement}
        </span>
      </CustomerAppShell>
    </div>
  );
}

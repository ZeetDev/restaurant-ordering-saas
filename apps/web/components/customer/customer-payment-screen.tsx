"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

import { CustomerAppShell } from "@workspace/ui/components/app-shell";
import { Badge } from "@workspace/ui/components/badge";
import { BottomActionBar } from "@workspace/ui/components/bottom-action-bar";
import { Button } from "@workspace/ui/components/button";
import { Notice } from "@workspace/ui/components/notice";
import { RadioGroup, RadioGroupItem } from "@workspace/ui/components/radio-group";
import { SlidingNumber } from "@workspace/ui/components/sliding-number";
import { Surface } from "@workspace/ui/components/surface";
import { Description, Text } from "@workspace/ui/components/typography";
import {
  ArrowRight,
  Check,
  ChefHat,
  ChevronDown,
  CircleCheck,
  ReceiptText,
  ShoppingBag,
  Smartphone,
  Store,
  WifiOff,
} from "lucide-react";

import type { CustomerDemoOrder } from "@/lib/customer-cart";
import { useCustomerCart, useCustomerCheckout } from "@/lib/customer-cart";
import { getCustomerCartSummary } from "@/lib/customer-cart-summary";

import { customerCartPricing } from "@/data/static/customer-cart";
import type { CustomerMenuData } from "@/data/static/customer-menu";
import { customerPaymentMessages, customerPaymentOptions } from "@/data/static/customer-payment";

import { CustomerBackBar } from "./customer-back-bar";
import { CustomerMoney } from "./customer-money";

const paymentOptionIcons = { receipt: ReceiptText, online: Smartphone, counter: Store };

function DemoOrderConfirmation({
  order,
  restaurantSlug,
  tableLabel,
}: {
  order: CustomerDemoOrder;
  restaurantSlug: string;
  tableLabel: string;
}) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    titleRef.current?.focus();
  }, []);

  return (
    <section
      className="mx-auto max-w-xl px-5 py-10 sm:px-6 sm:py-14"
      aria-labelledby="order-confirmation-title"
    >
      <span className="mx-auto grid size-16 place-items-center rounded-full bg-restaurant-success-soft text-restaurant-success-ink">
        <Check aria-hidden="true" className="size-8" />
      </span>
      <h1
        ref={titleRef}
        tabIndex={-1}
        id="order-confirmation-title"
        className="mt-6 text-center text-title font-bold outline-none"
      >
        Your demo order is ready
      </h1>
      <Description align="center" className="mx-auto mt-2">
        This is a preview. No order was sent to the restaurant and no payment was taken.
      </Description>
      <dl className="mt-8 divide-y divide-border rounded-card border border-border bg-card px-5">
        <div className="flex flex-wrap items-center justify-between gap-3 py-4">
          <dt className="text-body text-muted-foreground">Demo order</dt>
          <dd className="text-label font-semibold tabular-nums">
            #{order.orderNumber} · {tableLabel}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-3 py-4">
          <dt className="text-body text-muted-foreground">Payment choice</dt>
          <dd className="text-label font-semibold">
            {customerPaymentMessages[order.paymentMethod].footer}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-3 py-4">
          <dt className="text-body text-muted-foreground">Order total</dt>
          <dd className="text-heading font-bold">
            <CustomerMoney value={order.total} />
          </dd>
        </div>
      </dl>
      <p className="mt-5 text-body text-muted-foreground">
        {order.paymentMethod === "pay-at-end"
          ? "In the live flow, staff accept your order and add it to your table bill. You settle up at the end."
          : "In the live flow, ask our team to help you settle this order at the counter."}
      </p>
      <div className="mt-8 grid gap-3 min-[430px]:grid-cols-2">
        <Button nativeButton={false} render={<Link href={`/r/${restaurantSlug}`} />} size="lg">
          Order more
          <ArrowRight aria-hidden="true" />
        </Button>
        <Button
          nativeButton={false}
          render={<Link href={`/r/${restaurantSlug}/request-service`} />}
          size="lg"
          variant="outline"
        >
          Request service
        </Button>
      </div>
    </section>
  );
}

export function CustomerPaymentScreen({
  data,
  restaurantSlug,
}: {
  data: CustomerMenuData;
  restaurantSlug: string;
}) {
  const { cart, itemInstructions } = useCustomerCart(restaurantSlug);
  const { details, updateDetails, order, completeDemoOrder } = useCustomerCheckout(restaurantSlug);
  const [isOnline, setIsOnline] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [announcement, setAnnouncement] = useState("");
  const submissionLock = useRef(false);
  const mounted = useRef(true);
  const summary = getCustomerCartSummary(data.items, cart);
  const hasCart = Object.values(cart).some((quantity) => quantity > 0);
  const completedOrder = !hasCart ? order : undefined;
  const message = customerPaymentMessages[details.paymentMethod];
  const canSubmit = isOnline && summary.itemCount > 0 && !summary.hasUnavailableItems;

  useEffect(() => {
    mounted.current = true;
    const updateConnection = () => setIsOnline(navigator.onLine);
    updateConnection();
    window.addEventListener("online", updateConnection);
    window.addEventListener("offline", updateConnection);
    return () => {
      mounted.current = false;
      window.removeEventListener("online", updateConnection);
      window.removeEventListener("offline", updateConnection);
    };
  }, []);

  async function sendOrder() {
    if (submissionLock.current || !canSubmit) return;
    submissionLock.current = true;
    setIsSubmitting(true);
    setError("");
    setAnnouncement("Preparing your demo order.");
    try {
      // Simulate the existing prototype flow; no restaurant or payment API is connected.
      await new Promise((resolve) => window.setTimeout(resolve, 900));
      if (!mounted.current) return;
      if (!navigator.onLine)
        throw new Error(
          "You’re offline. Reconnect, then send your order again. Your choices are saved.",
        );
      completeDemoOrder({
        ...details,
        itemCount: summary.itemCount,
        total: summary.total,
        orderNumber: String(Date.now()).slice(-4),
        items: data.items
          .filter((item) => (cart[item.id] ?? 0) > 0)
          .map((item) => ({
            id: item.id,
            name: item.name,
            quantity: cart[item.id] ?? 0,
            instructions: itemInstructions[item.id],
          })),
      });
      setAnnouncement("Demo order created. No order was sent and no payment was taken.");
      window.scrollTo({ top: 0, behavior: "instant" });
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Couldn’t prepare your order. Please try again. Your choices are saved.",
      );
    } finally {
      submissionLock.current = false;
      if (mounted.current) setIsSubmitting(false);
    }
  }

  return (
    <div className="min-h-dvh bg-muted/45">
      <CustomerAppShell
        header={
          <CustomerBackBar
            pageTitle={completedOrder ? "Order confirmation" : "Payment"}
            destinationLabel="your cart"
            fallbackHref={`/r/${restaurantSlug}/cart`}
            disabled={isSubmitting}
            context={
              <Badge
                variant="ghost"
                className="shrink-0 bg-secondary text-secondary-foreground dark:text-secondary-foreground"
              >
                {data.restaurant.tableLabel}
              </Badge>
            }
          />
        }
      >
        {completedOrder ? (
          <DemoOrderConfirmation
            order={completedOrder}
            restaurantSlug={restaurantSlug}
            tableLabel={data.restaurant.tableLabel}
          />
        ) : !hasCart ? (
          <section className="mx-auto grid max-w-sm justify-items-center px-5 py-16 text-center sm:px-6">
            <ShoppingBag aria-hidden="true" className="size-12 text-primary" />
            <Text as="h1" variant="title" className="mt-6">
              Start with something delicious
            </Text>
            <Description align="center" className="mt-2">
              Add dishes to your cart, then choose how you’d like to pay.
            </Description>
            <Button
              className="mt-8"
              nativeButton={false}
              render={<Link href={`/r/${restaurantSlug}`} />}
              size="lg"
            >
              Explore the menu
              <ArrowRight aria-hidden="true" />
            </Button>
          </section>
        ) : (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void sendOrder();
            }}
          >
            <section
              className="mx-auto max-w-xl px-5 pt-4 pb-6 sm:px-6 sm:pt-6"
              aria-labelledby="payment-title"
            >
              <Surface variant="flat">
                <Text as="h1" variant="title" id="payment-title">
                  Choose how to pay
                </Text>
                <Description className="mt-2" id="payment-description">
                  Select an option, then send your order.
                </Description>

                <fieldset className="mt-6 min-w-0" disabled={isSubmitting}>
                  <legend className="sr-only">Payment method</legend>
                  <RadioGroup
                    className="@container gap-3"
                    aria-label="Payment method"
                    aria-describedby="payment-description"
                    value={details.paymentMethod}
                    onValueChange={(value) => {
                      if (value !== "pay-at-end" && value !== "counter") return;
                      const paymentMethod = value === "counter" ? "counter" : "pay-at-end";
                      updateDetails({ paymentMethod });
                      setAnnouncement(`${customerPaymentMessages[paymentMethod].footer} selected.`);
                      setError("");
                    }}
                  >
                    {customerPaymentOptions.map((option) => {
                      const OptionIcon = paymentOptionIcons[option.icon];
                      const selected = details.paymentMethod === option.id;
                      return (
                        <label
                          key={option.id}
                          htmlFor={`payment-${option.id}`}
                          className={`grid min-h-14 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-inset border bg-card p-4 transition-colors duration-200 ease-out has-focus-visible:ring-2 has-focus-visible:ring-ring has-focus-visible:ring-offset-2 has-focus-visible:ring-offset-background ${selected ? "border-primary" : "border-border"} ${option.available && !isSubmitting ? "cursor-pointer active:border-primary" : "cursor-not-allowed"} ${option.available && !selected && !isSubmitting ? "[@media(hover:hover)_and_(pointer:fine)]:hover:bg-muted" : ""}`}
                        >
                          <span className="col-start-1 row-start-1 grid size-9 place-items-center rounded-full bg-secondary text-primary">
                            <OptionIcon
                              aria-hidden="true"
                              className="size-4.5"
                              strokeWidth={1.75}
                            />
                          </span>
                          <span className="col-start-2 row-start-1 min-w-0 @max-[14rem]:col-span-3 @max-[14rem]:col-start-1 @max-[14rem]:row-start-2">
                            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                              <span
                                id={`payment-${option.id}-title`}
                                className="text-label font-semibold"
                              >
                                {option.title}
                              </span>
                              {option.recommended ? (
                                <Badge
                                  variant="ghost"
                                  className="h-auto min-h-6 max-w-full bg-card wrap-anywhere whitespace-normal text-secondary-foreground dark:text-secondary-foreground"
                                >
                                  Recommended
                                </Badge>
                              ) : null}
                            </span>
                            <span
                              id={`payment-${option.id}-description`}
                              className="mt-1 block text-caption text-muted-foreground"
                            >
                              {option.description}
                            </span>
                          </span>
                          <RadioGroupItem
                            id={`payment-${option.id}`}
                            value={option.id}
                            disabled={!option.available || isSubmitting}
                            aria-labelledby={`payment-${option.id}-title`}
                            aria-describedby={`payment-${option.id}-description`}
                            className="col-start-3 row-start-1 size-5 disabled:opacity-100"
                          />
                        </label>
                      );
                    })}
                  </RadioGroup>
                </fieldset>

                <p
                  className="mt-4 flex items-start gap-2 rounded-inset bg-secondary p-3 text-caption text-secondary-foreground"
                  aria-live="polite"
                  aria-atomic="true"
                >
                  <CircleCheck aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
                  <span>{message.title}</span>
                </p>
              </Surface>

              <Surface className="mt-6" variant="flat">
                <details className="group">
                  <summary className="flex min-h-14 cursor-pointer list-none flex-wrap items-center justify-between gap-3 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 [&::-webkit-details-marker]:hidden">
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary text-primary">
                      <ChefHat aria-hidden="true" className="size-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-heading font-bold">Order summary</span>
                      <span className="mt-1 block text-caption text-muted-foreground">
                        <span className="sr-only">{summary.itemCount}</span>
                        <span aria-hidden="true" className="inline-flex">
                          <SlidingNumber value={summary.itemCount} />
                        </span>{" "}
                        {summary.itemCount === 1 ? "item" : "items"} · View bill details
                      </span>
                    </span>
                    <span className="flex items-center gap-3 text-heading font-bold">
                      <CustomerMoney value={summary.total} />
                      <ChevronDown
                        aria-hidden="true"
                        className="size-4 transition-transform duration-200 ease-out group-open:rotate-180"
                      />
                    </span>
                  </summary>
                  <dl className="mt-6 grid gap-3 text-body">
                    <div className="flex items-center justify-between gap-4">
                      <dt className="text-muted-foreground">Item subtotal</dt>
                      <dd>
                        <CustomerMoney value={summary.subtotal} />
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <dt className="text-muted-foreground">Dine-in service fee</dt>
                      <dd>
                        <CustomerMoney value={summary.serviceFee} />
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <dt className="text-muted-foreground">{customerCartPricing.taxLabel}</dt>
                      <dd>
                        <CustomerMoney value={summary.taxes} />
                      </dd>
                    </div>
                  </dl>
                </details>
              </Surface>
              {summary.hasUnavailableItems ? (
                <Notice
                  className="mt-4"
                  tone="warning"
                  title="A dish is no longer available"
                  role="alert"
                >
                  Return to your cart and remove unavailable dishes before sending this order.
                  <Link
                    href={`/r/${restaurantSlug}/cart`}
                    className="mt-2 flex min-h-11 items-center font-semibold underline underline-offset-4"
                  >
                    Review your cart
                  </Link>
                </Notice>
              ) : null}
              {!isOnline ? (
                <Notice
                  className="mt-4"
                  tone="error"
                  title="You’re offline"
                  icon={<WifiOff className="size-5" />}
                  role="status"
                >
                  Your choices are saved. Reconnect to send your order.
                </Notice>
              ) : null}
              {error ? (
                <Notice className="mt-4" tone="error" title="Order not sent" role="alert">
                  {error}
                </Notice>
              ) : null}
              <p className="mt-4 text-caption text-muted-foreground">
                Preview only. No order or payment is sent.
              </p>
            </section>
            <BottomActionBar aria-label="Place order" role="region">
              <div className="mx-auto max-w-xl sm:px-6">
                <Button
                  className="h-auto min-h-(--height-xl) w-full flex-wrap py-4 whitespace-normal"
                  disabled={!canSubmit}
                  isLoading={isSubmitting}
                  loadingText="Preparing"
                  size="xl"
                  type="submit"
                >
                  Send order · <CustomerMoney value={summary.total} />
                </Button>
              </div>
            </BottomActionBar>
          </form>
        )}
        <p className="sr-only" role="status" aria-live="polite">
          {announcement}
        </p>
      </CustomerAppShell>
    </div>
  );
}

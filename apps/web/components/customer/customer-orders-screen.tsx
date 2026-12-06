"use client";

import { useRef, useState } from "react";
import Link from "next/link";

import { useActivityOpened } from "@workspace/ui/behavior/activity";
import { hapticFeedback } from "@workspace/ui/behavior/haptics";
import { Alert, AlertDescription, AlertTitle } from "@workspace/ui/components/m3e/alert";
import { Badge } from "@workspace/ui/components/m3e/badge";
import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Shape } from "@workspace/ui/components/m3e/shape";
import { Typography } from "@workspace/ui/components/m3e/typography";

import { useCustomerCheckout } from "@/lib/customer-cart";
import { type CustomerOrder, customerOrderPaymentLabel } from "@/lib/customer-checkout";
import { customerCheckoutAdapter } from "@/lib/customer-checkout-adapter";
import { previewReference } from "@/lib/preview-reference";

import { CustomerAppShell } from "@/components/layout/app-shell";
import { BottomActionBar } from "@/components/layout/bottom-action-bar";
import { FullPreviewReference, PreviewReference } from "@/components/preview-reference";

import { customerCartPricing } from "@/data/static/customer-cart";
import {
  customerDesignFeedback,
  customerDesignPreview,
} from "@/data/static/customer-design-preview";
import { customerOrderStages } from "@/data/static/customer-payment";

import { CustomerActivityBadge } from "./customer-activity";
import { CustomerBottomBar } from "./customer-bottom-bar";
import {
  CheckoutFrame,
  CheckoutLoading,
  CheckoutMoney,
  CheckoutPreviewNotice,
  CheckoutSummary,
  MissingCheckout,
} from "./customer-checkout-parts";
import { CustomerStateScreen } from "./customer-state-screen";
import { CustomerTopBar } from "./customer-top-bar";

const statusLabels = {
  "awaiting-staff": "Awaiting acceptance",
  accepted: "Accepted",
  preparing: "Preparing",
  ready: "Ready for table team",
  "picked-up": "On the way",
  served: "Served",
  rejected: "Not accepted",
} as const;

const statusDescriptions: Record<CustomerOrder["status"], string> = {
  "awaiting-staff": "The restaurant will confirm your order before the kitchen starts cooking.",
  accepted: "The kitchen has accepted your order.",
  preparing: `Preparation usually takes about ${customerCartPricing.estimatedPrepTime} after acceptance.`,
  ready: "Your food is ready for your table team to collect.",
  "picked-up": "Your table team is bringing your food over.",
  served: "Your food has arrived. Ask for service if you need anything else.",
  rejected: "The kitchen won’t prepare this order.",
};

const timeFormatter = new Intl.DateTimeFormat("en-IN", {
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

function OrderPaymentBadge({ order }: { order: CustomerOrder }) {
  return (
    <Badge
      variant={
        order.refundStatus ? "tertiary" : order.paymentStatus === "paid" ? "secondary" : "outline"
      }
    >
      {customerOrderPaymentLabel(order)}
    </Badge>
  );
}

function OrderStatusBadge({ order }: { order: CustomerOrder }) {
  return (
    <Badge
      variant={
        order.status === "rejected"
          ? "destructive"
          : order.status === "served"
            ? "secondary"
            : "default"
      }
    >
      {statusLabels[order.status]}
    </Badge>
  );
}

export function CustomerOrdersScreen({ restaurantSlug }: { restaurantSlug: string }) {
  const { ready, orders, checkout } = useCustomerCheckout(restaurantSlug);
  useActivityOpened(
    ready ? orders.map((order) => `order:${order.orderId}`) : [],
    `customer-orders:${restaurantSlug}:${ready ? "loaded" : "loading"}`,
  );
  const base = `/r/${restaurantSlug}`;
  const unfinished =
    checkout &&
    !checkout.orderId &&
    (checkout.paymentStatus === "pending" || checkout.paymentStatus === "paid");

  return (
    <div className="min-h-dvh bg-surface-container">
      <CustomerAppShell
        header={<CustomerTopBar restaurantSlug={restaurantSlug} />}
        bottomNavigation={<CustomerBottomBar restaurantSlug={restaurantSlug} activeItem="orders" />}
      >
        {!ready ? (
          <CheckoutLoading />
        ) : (
          <section
            className="space-y-5 px-4 pt-5 pb-6 min-[375px]:px-5 sm:px-6 sm:pt-6"
            aria-labelledby="orders-heading"
          >
            <Typography as="h1" variant="H1" id="orders-heading">
              Your orders
            </Typography>
            {unfinished ? (
              <section
                aria-label="Unfinished checkout"
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-tertiary-container p-4 text-on-tertiary-container sm:p-5"
              >
                <div className="min-w-0 space-y-1">
                  <Typography as="h2" variant="S1">
                    {checkout.counterToken
                      ? `Counter token ${previewReference(checkout.counterToken)}`
                      : checkout.paymentStatus === "paid"
                        ? "Paid order waiting to be sent"
                        : "Payment awaiting confirmation"}
                  </Typography>
                  <Typography as="div" variant="B2">
                    <CheckoutMoney value={checkout.total} />
                  </Typography>
                </div>
                <Button
                  nativeButton={false}
                  role="link"
                  render={<Link href={`${base}/checkout`} />}
                >
                  Resume checkout
                  <Icon name="arrow_forward" />
                </Button>
              </section>
            ) : null}

            {orders.length ? (
              <ul className="grid gap-3 min-[680px]:grid-cols-2" aria-label="Submitted orders">
                {orders.map((order) => (
                  <li key={order.id} className="min-w-0">
                    <Link
                      href={`${base}/orders/${order.orderId}`}
                      className="grid h-full min-w-0 gap-3 rounded-2xl border border-outline-variant bg-surface-container-low p-4 focus-ring outline-none sm:p-5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
                        <div className="min-w-0">
                          <Typography as="h2" variant="S1" className="wrap-anywhere">
                            Order <PreviewReference id={order.orderId} />
                          </Typography>
                          <Typography
                            as="time"
                            variant="Caption"
                            tone="muted"
                            dateTime={new Date(order.submittedAt).toISOString()}
                          >
                            {timeFormatter.format(order.submittedAt)}
                          </Typography>
                        </div>
                        <OrderStatusBadge order={order} />
                        <CustomerActivityBadge id={`order:${order.orderId}`} />
                      </div>
                      <Typography variant="B2" className="wrap-anywhere">
                        {order.lines.map((line) => `${line.quantity} × ${line.name}`).join(", ")}
                      </Typography>
                      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-outline-variant pt-3">
                        <OrderPaymentBadge order={order} />
                        <Typography
                          as="span"
                          variant="S3"
                          className="inline-flex items-center gap-1"
                        >
                          <CheckoutMoney value={order.total} />
                          <Icon name="chevron_right" size={18} />
                        </Typography>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : !unfinished ? (
              <div className="grid justify-items-start gap-3 rounded-3xl bg-primary-container p-5 text-on-primary-container sm:p-7">
                <Shape
                  name="6-sided-cookie"
                  aria-hidden="true"
                  className="grid size-16 place-items-center bg-surface-container-low text-primary motion-reduce:transition-none"
                >
                  <Icon name="assignment" size={30} />
                </Shape>
                <Typography as="h2" variant="S1">
                  No orders yet
                </Typography>
                <Typography variant="B2">
                  Once you send an order, you can follow it here.
                </Typography>
                <Button nativeButton={false} role="link" render={<Link href={base} />}>
                  Browse menu
                </Button>
              </div>
            ) : null}
            <CheckoutPreviewNotice />
          </section>
        )}
      </CustomerAppShell>
    </div>
  );
}

function OrderTimeline({ status }: { status: CustomerOrder["status"] }) {
  const current = customerOrderStages.findIndex((step) => step.id === status);
  return (
    <section
      aria-labelledby="order-progress"
      className="space-y-4 rounded-2xl bg-surface-container-low p-4 sm:p-5"
    >
      <Typography as="h2" id="order-progress" variant="S1">
        Order progress
      </Typography>
      <ol className="space-y-0">
        {customerOrderStages.map((step, index) => {
          const reached = index < current || status === "served";
          const active = index === current;
          return (
            <li
              key={step.id}
              aria-current={active ? "step" : undefined}
              className="relative flex gap-3 pb-5 last:pb-0"
            >
              {index < customerOrderStages.length - 1 ? (
                <span
                  aria-hidden="true"
                  className={`absolute start-4 top-8 bottom-0 w-px ${reached ? "bg-primary" : "bg-outline-variant"}`}
                />
              ) : null}
              <div
                className={`relative grid size-8 shrink-0 place-items-center rounded-full ${reached || active ? "bg-primary text-on-primary" : "bg-surface-container-high text-on-surface-variant"}`}
              >
                <Icon name={reached ? "check" : active ? "schedule" : "circle"} size={16} />
              </div>
              <div className="min-w-0 space-y-0.5">
                <Typography variant="S3">
                  {step.label}
                  {active && <span className="sr-only">, current step</span>}
                </Typography>
                {active ? (
                  <Typography variant="B2" tone="muted">
                    {step.description}
                  </Typography>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export function CustomerOrderScreen({
  restaurantSlug,
  orderId,
  confirmed = false,
}: {
  restaurantSlug: string;
  orderId: string;
  confirmed?: boolean;
}) {
  const { ready, orders, updateOrder } = useCustomerCheckout(restaurantSlug);
  const [announcement, setAnnouncement] = useState("");
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);
  const lock = useRef(false);
  const base = `/r/${restaurantSlug}`;
  const order = orders.find((candidate) => candidate.orderId === orderId);

  useActivityOpened(
    ready && order ? [`order:${order.orderId}`] : [],
    `customer-order:${orderId}:${ready ? "loaded" : "loading"}`,
  );

  async function checkOrder() {
    if (!order || lock.current) return;
    lock.current = true;
    setChecking(true);
    setError("");
    hapticFeedback("tap");
    try {
      const latest = await customerCheckoutAdapter.checkOrder(order);
      updateOrder(latest);
      setAnnouncement(
        latest.refundStatus === "refunded"
          ? "Your refund is complete."
          : latest.refundStatus === "pending"
            ? "Your refund is processing."
            : `Order status: ${statusLabels[latest.status]}.`,
      );
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "We couldn’t check your order. Please ask your table team.",
      );
      hapticFeedback("error");
    } finally {
      lock.current = false;
      setChecking(false);
    }
  }

  if (!ready || !order) {
    return (
      <CheckoutFrame
        restaurantSlug={restaurantSlug}
        title="Order status"
        backHref={`${base}/orders`}
      >
        {!ready ? (
          <CheckoutLoading />
        ) : (
          <MissingCheckout
            restaurantSlug={restaurantSlug}
            title="Order unavailable"
            description="Open the tab you used to order or ask your table team for an update."
          />
        )}
      </CheckoutFrame>
    );
  }

  if (
    customerDesignPreview &&
    confirmed &&
    order.method === "counter" &&
    order.paymentStatus === "paid" &&
    order.status !== "rejected"
  ) {
    const screen = customerDesignFeedback.find((feedback) => feedback.id === "counter-complete")!;
    return (
      <CustomerStateScreen
        title={screen.title}
        description={screen.description}
        statusLabel={screen.label}
        tone="success"
        icon={<Icon name="check" size={32} />}
        actions={
          <>
            <Button
              nativeButton={false}
              role="link"
              render={<Link href={`${base}/orders/${order.orderId}`} />}
            >
              Track order
            </Button>
            <Button
              nativeButton={false}
              role="link"
              render={<Link href={base} />}
              variant="outline"
            >
              {screen.action}
            </Button>
          </>
        }
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Typography variant="S2">
            Order <PreviewReference id={order.orderId} />
          </Typography>
          <OrderPaymentBadge order={order} />
        </div>
        <Typography as="div" variant="Total">
          <CheckoutMoney value={order.total} />
        </Typography>
        <FullPreviewReference id={order.orderId} />
        <CheckoutPreviewNotice />
      </CustomerStateScreen>
    );
  }

  const rejected = order.status === "rejected";
  const justSent = confirmed && !rejected;
  const heading =
    order.refundStatus === "refunded"
      ? "Refund complete"
      : order.refundStatus === "pending"
        ? "Refund in progress"
        : justSent
          ? "Order sent"
          : statusLabels[order.status];
  const description =
    order.refundStatus === "refunded"
      ? "Your payment was returned to the original account."
      : order.refundStatus === "pending"
        ? "Your order wasn’t accepted. The payment is being returned to your original account."
        : statusDescriptions[order.status];

  return (
    <CheckoutFrame
      restaurantSlug={restaurantSlug}
      title={justSent ? "Order sent" : "Order status"}
      backHref={`${base}/orders`}
    >
      <section
        aria-labelledby="order-heading"
        className="space-y-5 px-4 pt-5 pb-6 min-[375px]:px-5 sm:px-6 sm:pt-6"
      >
        <div
          className={`rounded-3xl p-4 sm:p-6 ${rejected ? "bg-error-container text-on-error-container" : "bg-primary-container text-on-primary-container"}`}
        >
          <div className="flex flex-wrap items-center gap-4">
            <Shape
              name={justSent || order.status === "served" ? "6-sided-cookie" : "4-sided-cookie"}
              aria-hidden="true"
              className="grid size-14 place-items-center bg-surface-container-low text-primary motion-reduce:transition-none"
            >
              <Icon
                name={
                  rejected ? "info" : justSent || order.status === "served" ? "check" : "restaurant"
                }
                size={28}
              />
            </Shape>
            <div className="min-w-0">
              <Typography variant="S3">
                Order <PreviewReference id={order.orderId} />
              </Typography>
              <Typography as="h1" variant="H1" id="order-heading" className="text-pretty">
                {heading}
              </Typography>
            </div>
          </div>
          <Typography variant="B2" className="mt-3">
            {description}
          </Typography>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <OrderPaymentBadge order={order} />
          <CustomerActivityBadge id={`order:${order.orderId}`} interactive />
        </div>

        {rejected ? (
          <Alert variant="destructive">
            <Icon name="info" />
            <AlertTitle>
              {order.rejectionReason ? "Note from the restaurant" : "Need help with this order?"}
            </AlertTitle>
            <AlertDescription>
              {order.rejectionReason ?? "Your table team can give you more details."}
            </AlertDescription>
          </Alert>
        ) : null}

        <div
          className={`grid gap-4 ${rejected ? "" : "min-[700px]:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] min-[700px]:items-start"}`}
        >
          {!rejected ? <OrderTimeline status={order.status} /> : null}
          <CheckoutSummary checkout={order} />
        </div>
        <FullPreviewReference id={order.orderId} />
        <div className="flex flex-wrap gap-2">
          <Button
            nativeButton={false}
            role="link"
            render={<Link href={base} />}
            variant="tonal"
            size="sm"
          >
            Back to menu
          </Button>
          <Button
            nativeButton={false}
            role="link"
            render={<Link href={`${base}/bill`} />}
            variant="outline"
            size="sm"
          >
            View bill
          </Button>
        </div>
        <CheckoutPreviewNotice />
        {error ? (
          <Typography variant="B2" tone="error" role="alert">
            {error}
          </Typography>
        ) : null}
        <Typography
          variant="B2"
          tone="muted"
          role="status"
          className={announcement ? "block" : "sr-only"}
        >
          {announcement}
        </Typography>
      </section>
      <BottomActionBar role="region" aria-label="Order actions">
        {justSent ? (
          <Button
            nativeButton={false}
            role="link"
            render={<Link href={`${base}/orders/${order.orderId}`} />}
          >
            Track order
            <Icon name="arrow_forward" />
          </Button>
        ) : (
          <Button
            onClick={() => void checkOrder()}
            disabled={checking}
            aria-busy={checking}
            variant="tonal"
          >
            <Icon name="refresh" />
            {checking
              ? "Checking…"
              : order.refundStatus
                ? "Check refund status"
                : "Check order status"}
          </Button>
        )}
      </BottomActionBar>
    </CheckoutFrame>
  );
}

"use client";

import { useRef, useState } from "react";
import Link from "next/link";

import { useActivityOpened } from "@workspace/ui/behavior/activity";
import { hapticFeedback } from "@workspace/ui/behavior/haptics";
import { SlidingNumber } from "@workspace/ui/behavior/sliding-number";
import { Alert, AlertDescription } from "@workspace/ui/components/m3e/alert";
import { Badge } from "@workspace/ui/components/m3e/badge";
import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Typography } from "@workspace/ui/components/m3e/typography";

import { useCustomerCheckout, useCustomerVisit } from "@/lib/customer-cart";
import { customerVisitAdapter } from "@/lib/customer-visit-adapter";
import { useRestaurantPreview } from "@/lib/use-restaurant-preview";

import { CustomerAppShell } from "@/components/layout/app-shell";
import { PreviewReference } from "@/components/preview-reference";

import { CustomerActivityBadge } from "./customer-activity";
import { CustomerBottomBar } from "./customer-bottom-bar";
import { CheckoutLoading, CheckoutMoney } from "./customer-checkout-parts";
import { CustomerStateScreen } from "./customer-state-screen";
import { CustomerTopBar } from "./customer-top-bar";

export function CustomerBillScreen({ restaurantSlug }: { restaurantSlug: string }) {
  const { ready: checkoutReady, orders } = useCustomerCheckout(restaurantSlug);
  const { ready: visitReady, visit, updateVisit } = useCustomerVisit(restaurantSlug);
  const [confirming, setConfirming] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const lock = useRef(false);
  const rules = useRestaurantPreview().adminSetupDrafts.rules.value;
  const billRequestsEnabled = restaurantSlug === "checkout-preview" || rules.billRequests;
  const base = `/r/${restaurantSlug}`;
  const navigation = <CustomerBottomBar restaurantSlug={restaurantSlug} activeItem="bill" />;

  useActivityOpened(
    visitReady && visit.visitId ? [`bill:${visit.visitId}`] : [],
    `customer-bill:${restaurantSlug}:${visitReady ? "loaded" : "loading"}`,
  );
  const billOrders = orders.filter(
    (order) => !["awaiting-staff", "rejected"].includes(order.status),
  );
  const totals = billOrders.reduce(
    (sum, order) => ({
      subtotal: sum.subtotal + order.subtotal,
      serviceFee: sum.serviceFee + order.serviceFee,
      taxes: sum.taxes + order.taxes,
      roundOff: sum.roundOff + (order.roundOff ?? 0),
      total: sum.total + order.total,
      paid: sum.paid + (order.paymentStatus === "paid" ? order.total : 0),
    }),
    { subtotal: 0, serviceFee: 0, taxes: 0, roundOff: 0, total: 0, paid: 0 },
  );
  const paid = visit.billStatus === "paid";
  const balance = paid ? 0 : Math.max(0, totals.total - totals.paid);

  async function updateBill(action: "request" | "check") {
    if (lock.current) return;
    if (!billRequestsEnabled && action === "request") {
      setError("Please ask a member of staff for your bill.");
      return;
    }
    lock.current = true;
    setIsSubmitting(true);
    setError("");
    hapticFeedback("tap");
    try {
      const updated =
        action === "request"
          ? await customerVisitAdapter.requestBill(restaurantSlug)
          : await customerVisitAdapter.checkBill(visit, restaurantSlug);
      updateVisit(updated);
      if (action === "request") {
        setConfirming(false);
        hapticFeedback("success");
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "We couldn’t update the bill. Try again.");
      hapticFeedback("error");
    } finally {
      lock.current = false;
      setIsSubmitting(false);
    }
  }

  if (!checkoutReady || !visitReady) {
    return (
      <div className="min-h-dvh bg-surface-container">
        <CustomerAppShell
          header={<CustomerTopBar restaurantSlug={restaurantSlug} />}
          bottomNavigation={navigation}
        >
          <CheckoutLoading />
        </CustomerAppShell>
      </div>
    );
  }

  if (visit.billStatus !== "idle" || confirming) {
    const requested = visit.billStatus === "requested";
    const settling = visit.billStatus === "settling";
    const title = paid
      ? "Your bill is paid"
      : settling
        ? "Staff are settling your bill"
        : requested
          ? "Your bill is on the way"
          : "Request the final bill?";
    const description = paid
      ? "The cashier will close your visit when your table is ready."
      : settling
        ? "New food orders are paused while staff settle the table total."
        : requested
          ? "Your table team is reviewing the total. New food orders are paused."
          : "This locks new food orders while staff review your total. Existing orders and service requests can continue.";
    const confirmingRequest = confirming && visit.billStatus === "idle";
    return (
      <CustomerStateScreen
        title={title}
        description={description}
        statusLabel={
          paid
            ? "Awaiting visit closure"
            : settling
              ? "Bill settlement locked"
              : requested
                ? "Bill requested"
                : undefined
        }
        tone={settling ? "warning" : paid || requested ? "success" : "brand"}
        icon={
          <Icon name={settling ? "lock" : paid || requested ? "check" : "receipt_long"} size={32} />
        }
        actions={
          <>
            <Button
              onClick={() => void updateBill(confirmingRequest ? "request" : "check")}
              disabled={isSubmitting}
              aria-busy={isSubmitting}
            >
              {isSubmitting
                ? "Please wait…"
                : confirmingRequest
                  ? "Yes, request bill"
                  : paid
                    ? "Check visit status"
                    : "Check bill status"}
            </Button>
            {confirmingRequest ? (
              <Button
                variant="outline"
                disabled={isSubmitting}
                onClick={() => {
                  setConfirming(false);
                  setError("");
                }}
              >
                Keep visit open
              </Button>
            ) : (
              <Button
                nativeButton={false}
                role="link"
                variant="outline"
                render={<Link href={`${base}/request-service`} />}
              >
                Ask staff
              </Button>
            )}
          </>
        }
        bottomNavigation={confirmingRequest ? undefined : navigation}
      >
        <dl className="flex flex-wrap items-baseline justify-between gap-3">
          <Typography as="dt" variant="S2">
            Balance due
          </Typography>
          <Typography as="dd" variant="Total">
            <CheckoutMoney value={balance} />
          </Typography>
        </dl>
        <CustomerActivityBadge group="bill" interactive />
        {error ? (
          <Typography role="alert" variant="B2" tone="error">
            {error}
          </Typography>
        ) : null}
      </CustomerStateScreen>
    );
  }

  if (!billOrders.length) {
    return (
      <CustomerStateScreen
        title="No accepted orders yet"
        description="Your bill shows orders that the restaurant has accepted."
        icon={<Icon name="receipt_long" size={32} />}
        statusLabel="Table bill"
        tone="neutral"
        bottomNavigation={navigation}
        actions={
          <Button nativeButton={false} role="link" render={<Link href={`${base}/orders`} />}>
            View orders
          </Button>
        }
      />
    );
  }

  const priceLines: [string, number][] = [
    ["Subtotal", totals.subtotal],
    ["Service charges", totals.serviceFee],
    ["Taxes", totals.taxes],
    ...(totals.roundOff ? [["Round off", totals.roundOff] satisfies [string, number]] : []),
    ["Table total", totals.total],
    ["Already paid", totals.paid],
  ];
  return (
    <div className="min-h-dvh bg-surface-container">
      <CustomerAppShell
        header={<CustomerTopBar restaurantSlug={restaurantSlug} />}
        bottomNavigation={
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-outline-variant bg-surface px-4 py-2 min-[375px]:px-5 sm:px-6">
              <div>
                <Typography variant="Caption" tone="muted">
                  Balance due
                </Typography>
                <Typography as="div" variant="S2">
                  <CheckoutMoney value={balance} />
                </Typography>
              </div>
              <Button
                disabled={!billRequestsEnabled}
                onClick={() => {
                  setConfirming(true);
                  hapticFeedback("tap");
                }}
              >
                Request final bill
              </Button>
            </div>
            {navigation}
          </>
        }
      >
        <section
          aria-labelledby="table-bill-heading"
          className="space-y-5 px-4 pt-5 pb-6 min-[375px]:px-5 sm:px-6 sm:pt-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Typography as="h1" id="table-bill-heading" variant="H1">
              Table bill
            </Typography>
            <CustomerActivityBadge group="bill" interactive />
          </div>
          {!billRequestsEnabled ? (
            <Alert variant="info">
              <Icon name="info" />
              <AlertDescription>Ask a member of staff for the final bill.</AlertDescription>
            </Alert>
          ) : null}
          <div className="grid gap-4 min-[700px]:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)] min-[700px]:items-start">
            <section
              className="min-w-0 space-y-3 rounded-2xl bg-surface-container-low p-4 sm:p-5"
              aria-labelledby="bill-orders-heading"
            >
              <Typography as="h2" id="bill-orders-heading" variant="S1">
                Accepted orders
              </Typography>
              <ul className="divide-y divide-outline-variant">
                {billOrders.map((order) => (
                  <li key={order.orderId} className="grid gap-1 py-3">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                      <Typography
                        as={Link}
                        href={`${base}/orders/${order.orderId}`}
                        tone="link"
                        variant="S2"
                      >
                        Order <PreviewReference id={order.orderId} />
                      </Typography>
                      <Typography as="div" variant="S3">
                        <CheckoutMoney value={order.total} />
                      </Typography>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Typography as="div" variant="Caption" tone="muted">
                        <span className="sr-only">{order.itemCount}</span>
                        <span aria-hidden="true">
                          <SlidingNumber value={order.itemCount} />
                        </span>{" "}
                        {order.itemCount === 1 ? "item" : "items"}
                      </Typography>
                      <Badge variant={order.paymentStatus === "paid" ? "secondary" : "outline"}>
                        {order.paymentStatus === "paid" ? "Paid" : "Pay after meal"}
                      </Badge>
                    </div>
                  </li>
                ))}
              </ul>
            </section>

            <section
              aria-labelledby="bill-summary-heading"
              className="min-w-0 rounded-3xl bg-secondary-container p-4 text-on-secondary-container sm:p-5"
            >
              <Typography as="h2" id="bill-summary-heading" variant="S1" className="mb-4">
                Bill summary
              </Typography>
              <dl className="grid gap-2.5">
                {priceLines.map(([label, value]) => (
                  <div
                    key={label}
                    className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1"
                  >
                    <Typography as="dt" variant="B2">
                      {label}
                    </Typography>
                    <Typography as="dd" variant="S3">
                      <CheckoutMoney value={value} />
                    </Typography>
                  </div>
                ))}
                <div className="mt-1 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1 border-t border-outline-variant pt-3">
                  <Typography as="dt" variant="S2">
                    Balance due
                  </Typography>
                  <Typography as="dd" variant="Total">
                    <CheckoutMoney value={balance} />
                  </Typography>
                </div>
              </dl>
            </section>
          </div>
        </section>
      </CustomerAppShell>
    </div>
  );
}

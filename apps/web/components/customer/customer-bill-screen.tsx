"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

import {
  IconCheck,
  IconClockHour3,
  IconLock,
  IconReceipt,
  IconShieldCheck,
} from "@tabler/icons-react";
import { useActivityOpened } from "@workspace/ui/components/activity";
import { CustomerAppShell } from "@workspace/ui/components/app-shell";
import { BottomActionBar } from "@workspace/ui/components/bottom-action-bar";
import { Button } from "@workspace/ui/components/button";
import { Notice } from "@workspace/ui/components/notice";
import { SlidingNumber } from "@workspace/ui/components/sliding-number";
import { StatusBadge } from "@workspace/ui/components/status-badge";
import { Surface } from "@workspace/ui/components/surface";
import { Description, Text } from "@workspace/ui/components/typography";

import { useCustomerCheckout, useCustomerVisit } from "@/lib/customer-cart";
import { customerVisitAdapter } from "@/lib/customer-visit-adapter";
import { useRestaurantPreview } from "@/lib/use-restaurant-preview";

import { PreviewReference } from "@/components/preview-reference";

import { CustomerActivityBadge } from "./customer-activity";
import { CustomerBackBar } from "./customer-back-bar";
import { CheckoutLoading, CheckoutMoney } from "./customer-checkout-parts";
import { CustomerStateScreen } from "./customer-state-screen";

export function CustomerBillScreen({ restaurantSlug }: { restaurantSlug: string }) {
  const { ready: checkoutReady, orders } = useCustomerCheckout(restaurantSlug);
  const { ready: visitReady, visit, updateVisit } = useCustomerVisit(restaurantSlug);
  const [confirming, setConfirming] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const rules = useRestaurantPreview().adminSetupDrafts.rules.value;
  const billRequestsEnabled = restaurantSlug === "checkout-preview" || rules.billRequests;
  const base = `/r/${restaurantSlug}`;
  useActivityOpened(
    visitReady && visit.visitId ? [`bill:${visit.visitId}`] : [],
    `customer-bill:${restaurantSlug}:${visitReady ? "loaded" : "loading"}`,
  );
  const billOrders = useMemo(
    () => orders.filter((order) => !["awaiting-staff", "rejected"].includes(order.status)),
    [orders],
  );
  const totals = useMemo(
    () =>
      billOrders.reduce(
        (sum, order) => ({
          itemCount: sum.itemCount + order.itemCount,
          subtotal: sum.subtotal + order.subtotal,
          serviceFee: sum.serviceFee + order.serviceFee,
          taxes: sum.taxes + order.taxes,
          roundOff: sum.roundOff + (order.roundOff ?? 0),
          total: sum.total + order.total,
          paid: sum.paid + (order.paymentStatus === "paid" ? order.total : 0),
        }),
        { itemCount: 0, subtotal: 0, serviceFee: 0, taxes: 0, roundOff: 0, total: 0, paid: 0 },
      ),
    [billOrders],
  );
  const balance = Math.max(0, totals.total - totals.paid);

  async function requestBill() {
    if (isSubmitting) return;
    if (!billRequestsEnabled) {
      setError("Please ask Floor Staff for your bill. Guest bill requests are disabled.");
      return;
    }
    setIsSubmitting(true);
    setError("");
    try {
      updateVisit(await customerVisitAdapter.requestBill(restaurantSlug));
      setConfirming(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "We couldn’t request the bill.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function checkBill() {
    if (isSubmitting) return;
    if (!billRequestsEnabled) {
      setError("Please ask Floor Staff for your bill. Guest bill requests are disabled.");
      return;
    }
    setIsSubmitting(true);
    setError("");
    try {
      updateVisit(await customerVisitAdapter.checkBill(visit, restaurantSlug));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "We couldn’t check the bill.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (!checkoutReady || !visitReady) {
    return (
      <div className="min-h-dvh bg-muted/45">
        <CustomerAppShell>
          <CheckoutLoading />
        </CustomerAppShell>
      </div>
    );
  }

  if (!billOrders.length) {
    return (
      <CustomerStateScreen
        actions={
          <Button nativeButton={false} role="link" render={<Link href={base} />}>
            Explore the menu
          </Button>
        }
        description="Accepted dine-in orders will appear here with their fees, taxes, and table total."
        icon={<IconReceipt className="size-8" />}
        statusLabel="Table bill"
        title="No accepted orders yet"
        tone="neutral"
      />
    );
  }

  if (visit.billStatus === "requested") {
    return (
      <CustomerStateScreen
        actions={
          <>
            <Button
              isLoading={isSubmitting}
              loadingText="Checking bill"
              onClick={() => void checkBill()}
            >
              Check bill status
            </Button>
            <Button
              nativeButton={false}
              role="link"
              render={<Link href={`${base}/request-service`} />}
              variant="outline"
            >
              Ask staff for help
            </Button>
          </>
        }
        description="Your table team has been notified. New food orders are locked while they review the total and arrange payment."
        icon={<IconCheck className="size-9" />}
        statusLabel="Bill requested"
        title="Your bill is on the way"
        tone="success"
      >
        <div className="flex items-center justify-between gap-4">
          <Text variant="body" tone="muted">
            Balance due
          </Text>
          <Text variant="heading" numeric>
            <CheckoutMoney value={balance} />
          </Text>
        </div>
        {error ? (
          <p className="mt-3 text-caption text-restaurant-error-ink" role="alert">
            {error}
          </p>
        ) : null}
      </CustomerStateScreen>
    );
  }

  if (visit.billStatus === "paid") {
    return (
      <CustomerStateScreen
        title="Your bill is paid"
        description="No further payment is due. Cashier will close this visit once your table is ready."
        statusLabel="Paid · Awaiting visit closure"
        tone="success"
        icon={<IconCheck className="size-9" />}
        actions={
          <Button
            className="sm:col-span-2"
            isLoading={isSubmitting}
            loadingText="Checking visit"
            onClick={() => void checkBill()}
          >
            Check visit status
          </Button>
        }
      >
        <div className="flex justify-between gap-4">
          <Text variant="body">Balance due</Text>
          <Text variant="heading" numeric>
            <CheckoutMoney value={balance} />
          </Text>
        </div>
        <CustomerActivityBadge group="bill" interactive />
      </CustomerStateScreen>
    );
  }

  if (visit.billStatus === "settling") {
    return (
      <CustomerStateScreen
        actions={
          <>
            <Button
              isLoading={isSubmitting}
              loadingText="Checking settlement"
              onClick={() => void checkBill()}
            >
              Check settlement status
            </Button>
            <Button
              nativeButton={false}
              role="link"
              render={<Link href={`${base}/request-service`} />}
              variant="outline"
            >
              Ask staff for help
            </Button>
          </>
        }
        description="Staff are settling this table’s bill. Ordering is locked so the total cannot change."
        icon={<IconLock className="size-8" />}
        statusLabel="Bill settlement locked"
        title="Payment is being completed"
        tone="warning"
      >
        <div className="flex items-center justify-between gap-4">
          <Text variant="body" tone="muted">
            Balance due
          </Text>
          <Text variant="heading" numeric>
            <CheckoutMoney value={balance} />
          </Text>
        </div>
        {error ? (
          <p className="mt-3 text-caption text-restaurant-error-ink" role="alert">
            {error}
          </p>
        ) : null}
      </CustomerStateScreen>
    );
  }

  if (confirming) {
    return (
      <CustomerStateScreen
        actions={
          <>
            <Button
              isLoading={isSubmitting}
              loadingText="Requesting bill"
              onClick={() => void requestBill()}
            >
              Yes, request the bill
            </Button>
            <Button disabled={isSubmitting} onClick={() => setConfirming(false)} variant="outline">
              Not yet
            </Button>
          </>
        }
        description="Staff will review the table total and help you settle it. Requesting the final bill locks new food orders. Existing orders and guest service continue."
        icon={<IconReceipt className="size-8" />}
        statusLabel="Request bill"
        title="Ready to settle your table?"
        tone="brand"
      >
        <div className="flex items-center justify-between gap-4">
          <Text variant="body" tone="muted">
            Balance to review
          </Text>
          <Text variant="heading" numeric>
            <CheckoutMoney value={balance} />
          </Text>
        </div>
        {error ? (
          <p className="mt-3 text-caption text-restaurant-error-ink" role="alert">
            {error}
          </p>
        ) : null}
      </CustomerStateScreen>
    );
  }

  return (
    <div className="min-h-dvh bg-muted/45">
      <CustomerAppShell
        header={
          <CustomerBackBar
            pageTitle="Table bill"
            destinationLabel="your orders"
            fallbackHref={`${base}/orders`}
            serviceHref={`${base}/request-service`}
          />
        }
      >
        <section className="px-5 pt-4 pb-6 sm:px-6" aria-labelledby="table-bill-heading">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <Text as="h1" id="table-bill-heading" variant="title">
                Your table bill
              </Text>
              <Description className="mt-2">
                <span className="sr-only">{totals.itemCount}</span>
                <span aria-hidden="true" className="inline-flex">
                  <SlidingNumber value={totals.itemCount} />
                </span>{" "}
                {totals.itemCount === 1 ? "item" : "items"} across{" "}
                <span className="sr-only">{billOrders.length}</span>
                <span aria-hidden="true" className="inline-flex">
                  <SlidingNumber value={billOrders.length} />
                </span>{" "}
                {billOrders.length === 1 ? "order" : "orders"}.
              </Description>
            </div>
            <StatusBadge tone="brand" icon={<IconClockHour3 className="size-3.5" />}>
              Open visit
            </StatusBadge>
            {visit.visitId && <CustomerActivityBadge id={`bill:${visit.visitId}`} interactive />}
          </div>

          <Surface variant="flat" className="mt-6">
            <Text as="h2" variant="heading">
              Accepted orders
            </Text>
            <ul className="mt-4 divide-y divide-border" aria-label="Orders on this table bill">
              {billOrders.map((order) => (
                <li
                  key={order.orderId}
                  className="flex items-center justify-between gap-4 py-4 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <Link
                      href={`${base}/orders/${order.orderId}`}
                      className="text-label font-semibold underline-offset-4 hover:underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                      Order #<PreviewReference id={order.orderId} />
                    </Link>
                    <Description size="caption" className="mt-1">
                      <span className="sr-only">{order.itemCount}</span>
                      <span aria-hidden="true" className="inline-flex">
                        <SlidingNumber value={order.itemCount} />
                      </span>{" "}
                      {order.itemCount === 1 ? "item" : "items"}
                    </Description>
                  </div>
                  <Text variant="label" numeric className="shrink-0">
                    <CheckoutMoney value={order.total} />
                  </Text>
                </li>
              ))}
            </ul>
          </Surface>

          <Surface variant="flat" className="mt-5">
            <Text as="h2" variant="heading">
              Bill summary
            </Text>
            <dl className="mt-5 space-y-3">
              {[
                ["Item subtotal", totals.subtotal],
                ["Service charges", totals.serviceFee],
                ...(totals.roundOff ? [["Round off", totals.roundOff]] : []),
                ["Taxes", totals.taxes],
                ["Payments recorded", totals.paid],
              ].map(([label, value]) => (
                <div key={String(label)} className="flex justify-between gap-4">
                  <Text as="dt" variant="body" tone="muted">
                    {label}
                  </Text>
                  <Text as="dd" variant="body" numeric>
                    <CheckoutMoney value={Number(value)} />
                  </Text>
                </div>
              ))}
              <div className="flex justify-between gap-4 border-t border-border pt-4">
                <Text as="dt" variant="heading">
                  Table total
                </Text>
                <Text as="dd" variant="heading" numeric>
                  <CheckoutMoney value={totals.total} />
                </Text>
              </div>
              <div className="flex justify-between gap-4 border-t border-border pt-4">
                <Text as="dt" variant="heading">
                  Balance due
                </Text>
                <Text as="dd" variant="heading" numeric>
                  <CheckoutMoney value={balance} />
                </Text>
              </div>
            </dl>
          </Surface>

          <Notice
            className="mt-5"
            icon={<IconShieldCheck className="size-5" />}
            title="Staff confirms the final bill"
            tone="neutral"
          >
            Only accepted orders are included. Staff will review adjustments and payments before
            closing the visit.
          </Notice>
          {!billRequestsEnabled && (
            <Notice className="mt-5" tone="info">
              Please ask Floor Staff for your bill. Guest bill requests are disabled.
            </Notice>
          )}
          {error ? (
            <Notice className="mt-5" role="alert" title="We couldn’t request the bill" tone="error">
              {error}
            </Notice>
          ) : null}
        </section>
        <BottomActionBar role="region" aria-label="Bill actions">
          <Button
            className="w-full"
            disabled={!billRequestsEnabled}
            onClick={() => setConfirming(true)}
            size="xl"
          >
            {balance === 0 ? (
              "Request final bill · Already paid"
            ) : (
              <>
                Request the bill · <CheckoutMoney value={balance} />
              </>
            )}
          </Button>
        </BottomActionBar>
      </CustomerAppShell>
    </div>
  );
}

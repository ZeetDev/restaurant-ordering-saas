"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

import { useActivityOpened } from "@workspace/ui/behavior/activity";
import { SlidingNumber } from "@workspace/ui/behavior/sliding-number";
import {
  Alert as NativeM3Alert,
  AlertDescription as NativeM3AlertDescription,
  AlertTitle as NativeM3AlertTitle,
} from "@workspace/ui/components/m3e/alert";
import { Badge as NativeM3Badge } from "@workspace/ui/components/m3e/badge";
import { Button } from "@workspace/ui/components/m3e/button";
import {
  Card as NativeM3Card,
  CardContent as NativeM3CardContent,
} from "@workspace/ui/components/m3e/card";
import { Icon } from "@workspace/ui/components/m3e/icon";

import { useCustomerCheckout, useCustomerVisit } from "@/lib/customer-cart";
import { customerVisitAdapter } from "@/lib/customer-visit-adapter";
import { useRestaurantPreview } from "@/lib/use-restaurant-preview";

import { CustomerAppShell } from "@/components/layout/app-shell";
import { BottomActionBar } from "@/components/layout/bottom-action-bar";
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
        icon={<Icon name="receipt_long" className="size-8" />}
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
              onClick={() => void checkBill()}
              disabled={isSubmitting}
              aria-busy={isSubmitting}
            >
              {isSubmitting ? "Checking bill" : <>Check bill status</>}
            </Button>
            <Button
              nativeButton={false}
              role="link"
              render={<Link href={`${base}/request-service`} />}
              variant={"outline"}
            >
              Ask staff for help
            </Button>
          </>
        }
        description="Your table team has been notified. New food orders are locked while they review the total and arrange payment."
        icon={<Icon name="check" className="size-9" />}
        statusLabel="Bill requested"
        title="Your bill is on the way"
        tone="success"
      >
        <div className="flex items-center justify-between gap-4">
          <p className={"text-body-medium"}>Balance due</p>
          <p className={"text-title-large"}>
            <CheckoutMoney value={balance} />
          </p>
        </div>
        {error ? (
          <p className="mt-3 text-body-small text-on-error-container" role="alert">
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
        icon={<Icon name="check" className="size-9" />}
        actions={
          <Button onClick={() => void checkBill()} disabled={isSubmitting} aria-busy={isSubmitting}>
            {isSubmitting ? "Checking visit" : <>Check visit status</>}
          </Button>
        }
      >
        <div className="flex justify-between gap-4">
          <p className={"text-body-medium"}>Balance due</p>
          <p className={"text-title-large"}>
            <CheckoutMoney value={balance} />
          </p>
        </div>
        <CustomerActivityBadge group="bill" interactive></CustomerActivityBadge>
      </CustomerStateScreen>
    );
  }

  if (visit.billStatus === "settling") {
    return (
      <CustomerStateScreen
        actions={
          <>
            <Button
              onClick={() => void checkBill()}
              disabled={isSubmitting}
              aria-busy={isSubmitting}
            >
              {isSubmitting ? "Checking settlement" : <>Check settlement status</>}
            </Button>
            <Button
              nativeButton={false}
              role="link"
              render={<Link href={`${base}/request-service`} />}
              variant={"outline"}
            >
              Ask staff for help
            </Button>
          </>
        }
        description="Staff are settling this table’s bill. Ordering is locked so the total cannot change."
        icon={<Icon name="lock" className="size-8" />}
        statusLabel="Bill settlement locked"
        title="Payment is being completed"
        tone="warning"
      >
        <div className="flex items-center justify-between gap-4">
          <p className={"text-body-medium"}>Balance due</p>
          <p className={"text-title-large"}>
            <CheckoutMoney value={balance} />
          </p>
        </div>
        {error ? (
          <p className="mt-3 text-body-small text-on-error-container" role="alert">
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
              onClick={() => void requestBill()}
              disabled={isSubmitting}
              aria-busy={isSubmitting}
            >
              {isSubmitting ? "Requesting bill" : <>Yes, request the bill</>}
            </Button>
            <Button
              disabled={isSubmitting}
              onClick={() => setConfirming(false)}
              variant={"outline"}
            >
              Not yet
            </Button>
          </>
        }
        description="Staff will review the table total and help you settle it. Requesting the final bill locks new food orders. Existing orders and guest service continue."
        icon={<Icon name="receipt_long" className="size-8" />}
        statusLabel="Request bill"
        title="Ready to settle your table?"
        tone="brand"
      >
        <div className="flex items-center justify-between gap-4">
          <p className={"text-body-medium"}>Balance to review</p>
          <p className={"text-title-large"}>
            <CheckoutMoney value={balance} />
          </p>
        </div>
        {error ? (
          <p className="mt-3 text-body-small text-on-error-container" role="alert">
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
              <h1 id="table-bill-heading" className={"text-headline-small"}>
                Your table bill
              </h1>
              <p className={"text-body-medium"}>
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
              </p>
            </div>
            <NativeM3Badge variant={"default"}>
              {<Icon name="schedule" className="size-3.5" />}Open visit
            </NativeM3Badge>
            {visit.visitId && (
              <CustomerActivityBadge
                id={`bill:${visit.visitId}`}
                interactive
              ></CustomerActivityBadge>
            )}
          </div>

          <NativeM3Card variant={"outlined"}>
            <NativeM3CardContent>
              <h2 className={"text-title-large"}>Accepted orders</h2>
              <ul className="mt-4 divide-y divide-border" aria-label="Orders on this table bill">
                {billOrders.map((order) => (
                  <li
                    key={order.orderId}
                    className="flex items-center justify-between gap-4 py-4 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <Link
                        href={`${base}/orders/${order.orderId}`}
                        className="text-label-large font-semibold underline-offset-4 hover:underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                      >
                        Order #<PreviewReference id={order.orderId} />
                      </Link>
                      <p className={"text-body-small"}>
                        <span className="sr-only">{order.itemCount}</span>
                        <span aria-hidden="true" className="inline-flex">
                          <SlidingNumber value={order.itemCount} />
                        </span>{" "}
                        {order.itemCount === 1 ? "item" : "items"}
                      </p>
                    </div>
                    <p className={"text-label-large"}>
                      <CheckoutMoney value={order.total} />
                    </p>
                  </li>
                ))}
              </ul>
            </NativeM3CardContent>
          </NativeM3Card>

          <NativeM3Card variant={"outlined"}>
            <NativeM3CardContent>
              <h2 className={"text-title-large"}>Bill summary</h2>
              <dl className="mt-5 space-y-3">
                {[
                  ["Item subtotal", totals.subtotal],
                  ["Service charges", totals.serviceFee],
                  ...(totals.roundOff ? [["Round off", totals.roundOff]] : []),
                  ["Taxes", totals.taxes],
                  ["Payments recorded", totals.paid],
                ].map(([label, value]) => (
                  <div key={String(label)} className="flex justify-between gap-4">
                    <dt className={"text-body-medium"}>{label}</dt>
                    <dd className={"text-body-medium"}>
                      <CheckoutMoney value={Number(value)} />
                    </dd>
                  </div>
                ))}
                <div className="flex justify-between gap-4 border-t border-border pt-4">
                  <dt className={"text-title-large"}>Table total</dt>
                  <dd className={"text-title-large"}>
                    <CheckoutMoney value={totals.total} />
                  </dd>
                </div>
                <div className="flex justify-between gap-4 border-t border-border pt-4">
                  <dt className={"text-title-large"}>Balance due</dt>
                  <dd className={"text-title-large"}>
                    <CheckoutMoney value={balance} />
                  </dd>
                </div>
              </dl>
            </NativeM3CardContent>
          </NativeM3Card>

          <NativeM3Alert variant={"default"} role={"status"}>
            {<Icon name="verified_user" className="size-5" />}
            <NativeM3AlertTitle>{"Staff confirms the final bill"}</NativeM3AlertTitle>
            <NativeM3AlertDescription>
              Only accepted orders are included. Staff will review adjustments and payments before
              closing the visit.
            </NativeM3AlertDescription>
          </NativeM3Alert>
          {!billRequestsEnabled && (
            <NativeM3Alert variant={"info"} role={"status"}>
              <NativeM3AlertDescription>
                Please ask Floor Staff for your bill. Guest bill requests are disabled.
              </NativeM3AlertDescription>
            </NativeM3Alert>
          )}
          {error ? (
            <NativeM3Alert variant={"destructive"} role={"alert"}>
              <NativeM3AlertTitle>{"We couldn’t request the bill"}</NativeM3AlertTitle>
              <NativeM3AlertDescription>{error}</NativeM3AlertDescription>
            </NativeM3Alert>
          ) : null}
        </section>
        <BottomActionBar role="region" aria-label="Bill actions">
          <Button disabled={!billRequestsEnabled} onClick={() => setConfirming(true)}>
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

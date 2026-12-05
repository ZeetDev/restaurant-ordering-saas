"use client";

import { useRef, useState } from "react";
import Link from "next/link";

import { useActivityOpened } from "@workspace/ui/behavior/activity";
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
import { CustomerBackBar } from "./customer-back-bar";
import { CustomerBottomBar } from "./customer-bottom-bar";
import {
  CheckoutContext,
  CheckoutFrame,
  CheckoutLoading,
  CheckoutMoney,
  CheckoutPreviewNotice,
  CheckoutSummary,
  MissingCheckout,
} from "./customer-checkout-parts";
import { CustomerStateScreen } from "./customer-state-screen";

const statusLabels = {
  "awaiting-staff": "Awaiting staff",
  accepted: "Accepted",
  preparing: "Preparing",
  ready: "Ready for pickup",
  "picked-up": "On the way to your table",
  served: "Served",
  rejected: "Not accepted",
} as const;

function OrderPaymentBadge({ order }: { order: CustomerOrder }) {
  return (
    <NativeM3Badge
      variant={
        (
          {
            neutral: "outline",
            brand: "default",
            info: "secondary",
            success: "secondary",
            warning: "tertiary",
            error: "destructive",
          } as const
        )[order.refundStatus ? "warning" : order.paymentStatus === "paid" ? "success" : "neutral"]
      }
    >
      {customerOrderPaymentLabel(order)}
    </NativeM3Badge>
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
    <div className="min-h-dvh bg-muted/45">
      <CustomerAppShell
        header={
          <CustomerBackBar
            pageTitle="Your orders"
            destinationLabel="the menu"
            fallbackHref={base}
            serviceHref={`${base}/request-service`}
          />
        }
        bottomNavigation={<CustomerBottomBar restaurantSlug={restaurantSlug} activeItem="orders" />}
      >
        {!ready ? (
          <CheckoutLoading />
        ) : (
          <section className="px-5 pt-4 pb-6 sm:px-6" aria-labelledby="orders-heading">
            <h1 id="orders-heading" className={"text-headline-small"}>
              Your orders
            </h1>
            <p className={"text-body-medium"}>
              Orders for this table visit, with payment and preparation status.
            </p>
            {unfinished ? (
              <NativeM3Card variant={"outlined"}>
                <NativeM3CardContent>
                  <div className="flex items-center gap-3">
                    <span className="grid size-11 place-items-center rounded-full bg-secondary-container text-primary">
                      <Icon name="receipt_long" aria-hidden="true" className="size-5" />
                    </span>
                    <div className="min-w-0">
                      <p className={"text-label-large"}>
                        {checkout.counterToken
                          ? `Counter token ${previewReference(checkout.counterToken)}`
                          : checkout.paymentStatus === "paid"
                            ? "Payment confirmed, order not sent"
                            : "Payment awaiting confirmation"}
                      </p>
                      <p className={"text-body-small"}>
                        <CheckoutMoney value={checkout.total} /> · {checkout.tableLabel}
                      </p>
                    </div>
                  </div>
                  <Button
                    nativeButton={false}
                    role="link"
                    render={<Link href={`${base}/checkout`} />}
                    variant={"outline"}
                  >
                    Resume checkout
                    <Icon name="arrow_forward" aria-hidden="true" className="size-4" />
                  </Button>
                </NativeM3CardContent>
              </NativeM3Card>
            ) : null}
            {orders.length ? (
              <ul className="mt-6 space-y-4" aria-label="Your submitted orders">
                {orders.map((order) => (
                  <li key={order.id}>
                    <Link
                      href={`${base}/orders/${order.orderId}`}
                      className="block rounded-md border border-border bg-card p-5 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 active:bg-muted"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <h2 className={"text-title-large"}>
                          #<PreviewReference id={order.orderId} />
                        </h2>
                        <NativeM3Badge
                          variant={
                            (
                              {
                                neutral: "outline",
                                brand: "default",
                                info: "secondary",
                                success: "secondary",
                                warning: "tertiary",
                                error: "destructive",
                              } as const
                            )[
                              order.status === "rejected"
                                ? "error"
                                : order.status === "served"
                                  ? "success"
                                  : "brand"
                            ]
                          }
                        >
                          {statusLabels[order.status]}
                        </NativeM3Badge>
                        <CustomerActivityBadge
                          id={`order:${order.orderId}`}
                        ></CustomerActivityBadge>
                      </div>
                      <p className={"text-body-small"}>
                        {order.tableLabel} ·{" "}
                        {new Intl.DateTimeFormat("en-IN", {
                          hour: "numeric",
                          minute: "2-digit",
                        }).format(order.submittedAt)}
                      </p>
                      <p className="mt-4 text-body-medium">
                        {order.lines.map((line) => `${line.name} × ${line.quantity}`).join(", ")}
                      </p>
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                        <OrderPaymentBadge order={order} />
                        <span className="inline-flex items-center gap-3 text-label-large font-bold">
                          <CheckoutMoney value={order.total} />
                          <Icon name="chevron_right" aria-hidden="true" className="size-4" />
                        </span>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="py-12 text-center">
                <span className="mx-auto grid size-16 place-items-center rounded-full bg-secondary-container text-primary">
                  <Icon name="chef_hat" aria-hidden="true" className="size-7" />
                </span>
                <h2 className={"text-title-large"}>Your next meal starts here</h2>
                <p className={"text-body-medium"}>
                  Sent orders will appear here, with payment and preparation status.
                </p>
                <Button nativeButton={false} role="link" render={<Link href={base} />}>
                  Explore the menu
                </Button>
              </div>
            )}
            {orders.length ? (
              <NativeM3Card variant={"outlined"}>
                <NativeM3CardContent>
                  <div className="min-w-0">
                    <h2 className={"text-label-large"}>Ready to settle the table?</h2>
                    <p className={"text-body-small"}>
                      Review accepted orders, taxes, fees, and the table total.
                    </p>
                  </div>
                  <Button
                    nativeButton={false}
                    role="link"
                    render={<Link href={`${base}/bill`} />}
                    variant={"outline"}
                  >
                    <Icon name="receipt_long" aria-hidden="true" className="size-4" />
                    View table bill
                    <CustomerActivityBadge group="bill"></CustomerActivityBadge>
                  </Button>
                </NativeM3CardContent>
              </NativeM3Card>
            ) : null}
            <CheckoutPreviewNotice />
          </section>
        )}
      </CustomerAppShell>
    </div>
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
  const [checking, setChecking] = useState(false);
  const checkLock = useRef(false);
  const base = `/r/${restaurantSlug}`;
  const order = orders.find((candidate) => candidate.orderId === orderId);
  useActivityOpened(
    ready && order ? [`order:${order.orderId}`] : [],
    `customer-order:${orderId}:${ready ? "loaded" : "loading"}`,
  );
  async function checkOrder() {
    if (!order || checkLock.current) return;
    checkLock.current = true;
    setChecking(true);
    try {
      const latest = await customerCheckoutAdapter.checkOrder(order);
      updateOrder(latest);
      setAnnouncement(
        "Status checked. " +
          (latest.refundStatus === "refunded"
            ? "Your refund is complete."
            : latest.refundStatus === "pending"
              ? "Your refund is still processing."
              : "Your order is " + statusLabels[latest.status].toLowerCase() + "."),
      );
    } catch (cause) {
      setAnnouncement(
        cause instanceof Error
          ? cause.message
          : "We couldn’t check the status. Please ask your table team.",
      );
    } finally {
      checkLock.current = false;
      setChecking(false);
    }
  }
  if (!ready)
    return (
      <CheckoutFrame
        restaurantSlug={restaurantSlug}
        title="Order status"
        backHref={`${base}/orders`}
      >
        <CheckoutLoading />
      </CheckoutFrame>
    );
  if (!order)
    return (
      <CheckoutFrame
        restaurantSlug={restaurantSlug}
        title="Order status"
        backHref={`${base}/orders`}
      >
        <MissingCheckout
          restaurantSlug={restaurantSlug}
          title="This order isn’t available here"
          description="Open the browser tab you used to order, or ask your table team for an update."
        />
      </CheckoutFrame>
    );

  // Reuse the standalone completion design at the end of the counter walkthrough.
  // The stored order/payment state is required; a URL alone cannot establish success.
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
        icon={<Icon name="check" className="size-8" />}
        actions={
          <>
            <Button nativeButton={false} role="link" render={<Link href={base} />}>
              {screen.action}
            </Button>
            <Button
              nativeButton={false}
              role="link"
              render={<Link href={`${base}/orders/${order.orderId}`} />}
              variant={"outline"}
            >
              View order status
            </Button>
          </>
        }
      >
        <CheckoutContext checkout={order} />
        <FullPreviewReference id={order.orderId} />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className={"text-title-large"}>
            #<PreviewReference id={order.orderId} />
          </p>
          <OrderPaymentBadge order={order} />
        </div>
        <p className={"text-title-large"}>
          <CheckoutMoney value={order.total} />
        </p>
        <p className={"text-body-small"}>Design preview · No real payment or order was created.</p>
      </CustomerStateScreen>
    );
  }

  const rejected = order.status === "rejected";
  const stage = customerOrderStages.findIndex((candidate) => candidate.id === order.status);
  const heading =
    order.refundStatus === "refunded"
      ? "Your refund is complete"
      : order.refundStatus === "pending"
        ? "Your refund is on its way"
        : rejected
          ? "Your order wasn’t accepted"
          : confirmed
            ? order.paymentStatus === "paid"
              ? "Paid and sent to your team"
              : "Your order has been sent"
            : order.status === "awaiting-staff"
              ? "Your team will confirm shortly"
              : order.status === "accepted"
                ? "Your order is accepted"
                : order.status === "ready"
                  ? "Ready for your table team"
                  : order.status === "picked-up"
                    ? "On the way to your table"
                    : order.status === "preparing"
                      ? "Freshly preparing your food"
                      : "Served at your table";
  const description =
    order.refundStatus === "refunded"
      ? "The payment has been returned to the original account. No kitchen order is active."
      : order.refundStatus === "pending"
        ? "Your prepaid order wasn’t accepted. The payment is being returned to your original account."
        : rejected
          ? "Nothing will be prepared from this order."
          : order.status === "awaiting-staff"
            ? "Staff will confirm your order and table before the kitchen starts cooking."
            : order.status === "accepted"
              ? "Kitchen has accepted your order. Preparation will begin shortly."
              : order.status === "ready"
                ? "Your food is prepared and waiting for floor staff to pick it up."
                : order.status === "picked-up"
                  ? "Floor staff have picked up your food and are bringing it to your table."
                  : order.status === "preparing"
                    ? `Your order is with the kitchen. Usually ready in ${customerCartPricing.estimatedPrepTime} after acceptance.`
                    : "Your food has arrived. Let the team know if you need anything else.";

  return (
    <CheckoutFrame
      restaurantSlug={restaurantSlug}
      title={confirmed ? "Order sent" : "Order status"}
      backHref={`${base}/orders`}
    >
      <section className="px-5 pt-4 pb-6 sm:px-6" aria-labelledby="order-heading">
        <CheckoutContext checkout={order} />
        <FullPreviewReference id={order.orderId} />
        <div className="py-3 text-center">
          <span
            className={`mx-auto grid size-20 place-items-center rounded-full ${rejected ? "bg-error-container text-on-error-container" : "bg-secondary-container text-primary"}`}
          >
            {confirmed ? (
              <Icon name="check" aria-hidden="true" className="size-9" />
            ) : (
              <Icon name="chef_hat" aria-hidden="true" className="size-8" />
            )}
          </span>
          <h1 id="order-heading" className={"text-headline-small"}>
            {heading}
          </h1>
          <p className={"text-body-medium"}>{description}</p>
        </div>
        <NativeM3Card variant={"outlined"}>
          <NativeM3CardContent>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className={"text-title-large"}>
                #<PreviewReference id={order.orderId} />
              </p>
              <NativeM3Badge
                variant={
                  (
                    {
                      neutral: "outline",
                      brand: "default",
                      info: "secondary",
                      success: "secondary",
                      warning: "tertiary",
                      error: "destructive",
                    } as const
                  )[rejected ? "error" : order.status === "served" ? "success" : "brand"]
                }
              >
                {statusLabels[order.status]}
              </NativeM3Badge>
              <CustomerActivityBadge
                id={`order:${order.orderId}`}
                interactive
              ></CustomerActivityBadge>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
              <OrderPaymentBadge order={order} />
              <p className={"text-label-large"}>
                <CheckoutMoney value={order.total} />
              </p>
            </div>
          </NativeM3CardContent>
        </NativeM3Card>
        {rejected ? (
          <NativeM3Alert variant={"destructive"} role={"status"}>
            <NativeM3AlertTitle>{"A note from the restaurant"}</NativeM3AlertTitle>
            <NativeM3AlertDescription>
              {order.rejectionReason ?? "Please ask your table team for details."}
            </NativeM3AlertDescription>
          </NativeM3Alert>
        ) : !confirmed ? (
          <ol className="mt-6 space-y-0" aria-label="Order progress">
            {customerOrderStages.map((item, index) => (
              <li
                key={item.id}
                aria-current={index === stage ? "step" : undefined}
                className="relative flex gap-4 pb-7 last:pb-0"
              >
                {index < customerOrderStages.length - 1 ? (
                  <span
                    aria-hidden="true"
                    className="absolute top-10 bottom-0 left-5 w-px bg-border"
                  />
                ) : null}
                <span
                  aria-hidden="true"
                  className={`relative grid size-10 shrink-0 place-items-center rounded-full ${index <= stage ? "bg-secondary-container text-primary" : "bg-muted text-muted-foreground"}`}
                >
                  {index < stage || order.status === "served" ? (
                    <Icon name="check" className="size-4" />
                  ) : index === stage ? (
                    <Icon name="schedule" className="size-4" />
                  ) : (
                    <span className="text-body-small font-semibold">{index + 1}</span>
                  )}
                </span>
                <div className="pt-1">
                  <p className={"text-label-large"}>
                    {item.label}
                    {index === stage ? (
                      <span className="ml-2 text-body-small font-normal text-primary">
                        {order.status === "served" ? "Complete" : "Current"}
                      </span>
                    ) : null}
                  </p>
                  <p className={"text-body-small"}>{item.description}</p>
                </div>
              </li>
            ))}
          </ol>
        ) : null}
        <NativeM3Alert variant={"default"} role={"status"}>
          {<Icon name="verified_user" className="size-5" />}
          <NativeM3AlertTitle>
            {order.refundStatus === "refunded"
              ? "Refund completed"
              : order.refundStatus === "pending"
                ? "Your refund is processing"
                : order.method === "later" && order.paymentStatus !== "paid"
                  ? "Settle once after your meal"
                  : "No second payment needed"}
          </NativeM3AlertTitle>
          <NativeM3AlertDescription>
            {order.refundStatus === "refunded"
              ? "The payment was returned to the original account. Ask staff for the refund reference if you need help."
              : order.refundStatus === "pending"
                ? "Your payment is being returned to the original account. Timing depends on your bank or payment provider."
                : rejected && order.method === "later"
                  ? "This order won’t be added to your table bill."
                  : order.method === "later" && order.paymentStatus !== "paid"
                    ? "Only accepted orders join your table bill. Ask staff for the bill when you’re ready to leave."
                    : "This order is already paid. You can keep ordering from the menu."}
          </NativeM3AlertDescription>
        </NativeM3Alert>
        <CheckoutSummary checkout={order} />
        <div className="mt-5 grid gap-3 min-[430px]:grid-cols-2">
          <Button
            nativeButton={false}
            role="link"
            render={<Link href={base} />}
            variant={"outline"}
          >
            Order more
          </Button>
          <Button
            nativeButton={false}
            role="link"
            render={<Link href={`${base}/request-service`} />}
            variant={"outline"}
          >
            <Icon name="notifications" aria-hidden="true" className="size-4" />
            Request service
          </Button>
        </div>
        <CheckoutPreviewNotice />
        <p
          role="status"
          aria-live="polite"
          className={announcement ? "mt-4 text-body-small text-muted-foreground" : "sr-only"}
        >
          {announcement}
        </p>
      </section>
      <BottomActionBar role="region" aria-label="Order actions">
        {confirmed ? (
          <Button
            nativeButton={false}
            role="link"
            render={<Link href={`${base}/orders/${order.orderId}`} />}
          >
            View order status
            <Icon name="arrow_forward" aria-hidden="true" className="size-5" />
          </Button>
        ) : (
          <Button
            onClick={() => void checkOrder()}
            variant={"outline"}
            disabled={checking}
            aria-busy={checking}
          >
            {checking ? (
              "Checking status"
            ) : (
              <>
                <Icon name="refresh" aria-hidden="true" className="size-5" />
                {order.refundStatus ? "Check refund status" : "Check order status"}
              </>
            )}
          </Button>
        )}
      </BottomActionBar>
    </CheckoutFrame>
  );
}

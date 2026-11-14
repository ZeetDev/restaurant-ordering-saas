"use client";

import { useRef, useState } from "react";
import Link from "next/link";

import {
  IconArrowRight,
  IconBell,
  IconCheck,
  IconChefHat,
  IconChevronRight,
  IconClockHour3,
  IconReceipt,
  IconRefresh,
  IconShieldCheck,
} from "@tabler/icons-react";
import { useActivityOpened } from "@workspace/ui/components/activity";
import { CustomerAppShell } from "@workspace/ui/components/app-shell";
import { BottomActionBar } from "@workspace/ui/components/bottom-action-bar";
import { Button } from "@workspace/ui/components/button";
import { Notice } from "@workspace/ui/components/notice";
import { StatusBadge } from "@workspace/ui/components/status-badge";
import { Surface } from "@workspace/ui/components/surface";
import { Description, Text } from "@workspace/ui/components/typography";

import { useCustomerCheckout } from "@/lib/customer-cart";
import { type CustomerOrder, customerOrderPaymentLabel } from "@/lib/customer-checkout";
import { customerCheckoutAdapter } from "@/lib/customer-checkout-adapter";
import { previewReference } from "@/lib/preview-reference";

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
    <StatusBadge
      tone={order.refundStatus ? "warning" : order.paymentStatus === "paid" ? "success" : "neutral"}
    >
      {customerOrderPaymentLabel(order)}
    </StatusBadge>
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
            <Text as="h1" variant="title" id="orders-heading">
              Your orders
            </Text>
            <Description className="mt-2">
              Orders for this table visit, with payment and preparation status.
            </Description>
            {unfinished ? (
              <Surface variant="flat" className="mt-6">
                <div className="flex items-center gap-3">
                  <span className="grid size-11 place-items-center rounded-full bg-secondary-container text-primary">
                    <IconReceipt aria-hidden="true" className="size-5" />
                  </span>
                  <div className="min-w-0">
                    <Text variant="label">
                      {checkout.counterToken
                        ? `Counter token ${previewReference(checkout.counterToken)}`
                        : checkout.paymentStatus === "paid"
                          ? "Payment confirmed, order not sent"
                          : "Payment awaiting confirmation"}
                    </Text>
                    <Description size="caption" className="mt-1">
                      <CheckoutMoney value={checkout.total} /> · {checkout.tableLabel}
                    </Description>
                  </div>
                </div>
                <Button
                  className="mt-4 w-full"
                  variant="outline"
                  nativeButton={false}
                  role="link"
                  render={<Link href={`${base}/payment`} />}
                >
                  Resume checkout
                  <IconArrowRight aria-hidden="true" className="size-4" />
                </Button>
              </Surface>
            ) : null}
            {orders.length ? (
              <ul className="mt-6 space-y-4" aria-label="Your submitted orders">
                {orders.map((order) => (
                  <li key={order.id}>
                    <Link
                      href={`${base}/orders/${order.orderId}`}
                      className="block rounded-card border border-border bg-card p-5 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 active:bg-muted"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <Text as="h2" variant="heading" numeric>
                          #<PreviewReference id={order.orderId} />
                        </Text>
                        <StatusBadge
                          tone={
                            order.status === "rejected"
                              ? "error"
                              : order.status === "served"
                                ? "success"
                                : "brand"
                          }
                        >
                          {statusLabels[order.status]}
                        </StatusBadge>
                        <CustomerActivityBadge id={`order:${order.orderId}`} />
                      </div>
                      <Description size="caption" className="mt-2">
                        {order.tableLabel} ·{" "}
                        {new Intl.DateTimeFormat("en-IN", {
                          hour: "numeric",
                          minute: "2-digit",
                        }).format(order.submittedAt)}
                      </Description>
                      <p className="mt-4 text-body">
                        {order.lines.map((line) => `${line.name} × ${line.quantity}`).join(", ")}
                      </p>
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                        <OrderPaymentBadge order={order} />
                        <span className="inline-flex items-center gap-3 text-label font-bold">
                          <CheckoutMoney value={order.total} />
                          <IconChevronRight aria-hidden="true" className="size-4" />
                        </span>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="py-12 text-center">
                <span className="mx-auto grid size-16 place-items-center rounded-full bg-secondary-container text-primary">
                  <IconChefHat aria-hidden="true" className="size-7" />
                </span>
                <Text as="h2" variant="heading" align="center" className="mt-5">
                  Your next meal starts here
                </Text>
                <Description align="center" className="mx-auto mt-2 max-w-[34ch]">
                  Sent orders will appear here, with payment and preparation status.
                </Description>
                <Button
                  className="mt-6"
                  nativeButton={false}
                  role="link"
                  render={<Link href={base} />}
                >
                  Explore the menu
                </Button>
              </div>
            )}
            {orders.length ? (
              <Surface
                variant="flat"
                className="mt-6 flex flex-wrap items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <Text as="h2" variant="label">
                    Ready to settle the table?
                  </Text>
                  <Description size="caption" className="mt-1">
                    Review accepted orders, taxes, fees, and the table total.
                  </Description>
                </div>
                <Button
                  nativeButton={false}
                  role="link"
                  render={<Link href={`${base}/bill`} />}
                  variant="outline"
                >
                  <IconReceipt aria-hidden="true" className="size-4" />
                  View table bill
                  <CustomerActivityBadge group="bill" />
                </Button>
              </Surface>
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
        icon={<IconCheck className="size-8" />}
        actions={
          <>
            <Button nativeButton={false} role="link" render={<Link href={base} />}>
              {screen.action}
            </Button>
            <Button
              nativeButton={false}
              role="link"
              variant="outline"
              render={<Link href={`${base}/orders/${order.orderId}`} />}
            >
              View order status
            </Button>
          </>
        }
      >
        <CheckoutContext checkout={order} />
        <FullPreviewReference id={order.orderId} />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Text variant="heading" numeric>
            #<PreviewReference id={order.orderId} />
          </Text>
          <OrderPaymentBadge order={order} />
        </div>
        <Text variant="heading" numeric className="mt-4">
          <CheckoutMoney value={order.total} />
        </Text>
        <Description size="caption" className="mt-3">
          Design preview · No real payment or order was created.
        </Description>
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
            className={`mx-auto grid size-20 place-items-center rounded-full ${rejected ? "bg-restaurant-error-soft text-restaurant-error-ink" : "bg-secondary-container text-primary"}`}
          >
            {confirmed ? (
              <IconCheck aria-hidden="true" className="size-9" />
            ) : (
              <IconChefHat aria-hidden="true" className="size-8" />
            )}
          </span>
          <Text as="h1" id="order-heading" variant="title" align="center" balance className="mt-6">
            {heading}
          </Text>
          <Description align="center" className="mx-auto mt-2 max-w-[42ch]">
            {description}
          </Description>
        </div>
        <Surface variant="flat" className="mt-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Text variant="heading" numeric>
              #<PreviewReference id={order.orderId} />
            </Text>
            <StatusBadge
              tone={rejected ? "error" : order.status === "served" ? "success" : "brand"}
            >
              {statusLabels[order.status]}
            </StatusBadge>
            <CustomerActivityBadge id={`order:${order.orderId}`} interactive />
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <OrderPaymentBadge order={order} />
            <Text variant="label" numeric>
              <CheckoutMoney value={order.total} />
            </Text>
          </div>
        </Surface>
        {rejected ? (
          <Notice className="mt-6" tone="error" title="A note from the restaurant">
            {order.rejectionReason ?? "Please ask your table team for details."}
          </Notice>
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
                    <IconCheck className="size-4" />
                  ) : index === stage ? (
                    <IconClockHour3 className="size-4" />
                  ) : (
                    <span className="text-caption font-semibold">{index + 1}</span>
                  )}
                </span>
                <div className="pt-1">
                  <Text variant="label">
                    {item.label}
                    {index === stage ? (
                      <span className="ml-2 text-caption font-normal text-primary">
                        {order.status === "served" ? "Complete" : "Current"}
                      </span>
                    ) : null}
                  </Text>
                  <Description size="caption" className="mt-1">
                    {item.description}
                  </Description>
                </div>
              </li>
            ))}
          </ol>
        ) : null}
        <Notice
          className="mt-6"
          title={
            order.refundStatus === "refunded"
              ? "Refund completed"
              : order.refundStatus === "pending"
                ? "Your refund is processing"
                : order.method === "later" && order.paymentStatus !== "paid"
                  ? "Settle once after your meal"
                  : "No second payment needed"
          }
          icon={<IconShieldCheck className="size-5" />}
          tone={order.refundStatus === "pending" ? "warning" : "neutral"}
        >
          {order.refundStatus === "refunded"
            ? "The payment was returned to the original account. Ask staff for the refund reference if you need help."
            : order.refundStatus === "pending"
              ? "Your payment is being returned to the original account. Timing depends on your bank or payment provider."
              : rejected && order.method === "later"
                ? "This order won’t be added to your table bill."
                : order.method === "later" && order.paymentStatus !== "paid"
                  ? "Only accepted orders join your table bill. Ask staff for the bill when you’re ready to leave."
                  : "This order is already paid. You can keep ordering from the menu."}
        </Notice>
        <CheckoutSummary checkout={order} />
        <div className="mt-5 grid gap-3 min-[430px]:grid-cols-2">
          <Button variant="outline" nativeButton={false} role="link" render={<Link href={base} />}>
            Order more
          </Button>
          <Button
            variant="outline"
            nativeButton={false}
            role="link"
            render={<Link href={`${base}/request-service`} />}
          >
            <IconBell aria-hidden="true" className="size-4" />
            Request service
          </Button>
        </div>
        <CheckoutPreviewNotice />
        <p
          role="status"
          aria-live="polite"
          className={announcement ? "mt-4 text-caption text-muted-foreground" : "sr-only"}
        >
          {announcement}
        </p>
      </section>
      <BottomActionBar role="region" aria-label="Order actions">
        {confirmed ? (
          <Button
            size="xl"
            className="w-full"
            nativeButton={false}
            role="link"
            render={<Link href={`${base}/orders/${order.orderId}`} />}
          >
            View order status
            <IconArrowRight aria-hidden="true" className="size-5" />
          </Button>
        ) : (
          <Button
            size="xl"
            className="w-full"
            variant="outline"
            onClick={() => void checkOrder()}
            isLoading={checking}
            loadingText="Checking status"
          >
            <IconRefresh aria-hidden="true" className="size-5" />
            {order.refundStatus ? "Check refund status" : "Check order status"}
          </Button>
        )}
      </BottomActionBar>
    </CheckoutFrame>
  );
}

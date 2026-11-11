"use client";

import { type ReactNode, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  IconDoor,
  IconLock,
  IconPlayerPause,
  IconRefresh,
  IconRosetteDiscountCheck,
  IconWifiOff,
} from "@tabler/icons-react";
import { Button } from "@workspace/ui/components/button";
import { Text } from "@workspace/ui/components/typography";

import {
  finishCustomerPreview,
  initializeCustomerDesignPreview,
  isConnectedCustomerPreview,
  useCustomerCheckout,
  useCustomerVisit,
} from "@/lib/customer-cart";
import { customerVisitAdapter } from "@/lib/customer-visit-adapter";

import { customerDesignPreview } from "@/data/static/customer-design-preview";

import { CustomerStateScreen } from "./customer-state-screen";

function ActionLink({
  href,
  children,
  variant = "default",
}: {
  href: string;
  children: ReactNode;
  variant?: "default" | "outline";
}) {
  return (
    <Button nativeButton={false} role="link" render={<Link href={href} />} variant={variant}>
      {children}
    </Button>
  );
}

export function CustomerVisitGate({
  children,
  restaurantSlug,
}: {
  children: ReactNode;
  restaurantSlug: string;
}) {
  const pathname = usePathname();
  const { ready, visit, updateVisit } = useCustomerVisit(restaurantSlug);
  const { checkout } = useCustomerCheckout(restaurantSlug);
  const [isOnline, setIsOnline] = useState(true);
  const [isChecking, setIsChecking] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const base = `/r/${restaurantSlug}`;

  useEffect(() => {
    if (ready) initializeCustomerDesignPreview(restaurantSlug);
  }, [ready, restaurantSlug]);

  useEffect(() => {
    const update = () => setIsOnline(customerDesignPreview || navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  async function checkConnection() {
    const connected = navigator.onLine;
    setIsOnline(connected);
    setAnnouncement(connected ? "Connection restored." : "Still offline. Your progress is safe.");
  }

  async function checkVisit() {
    if (isChecking) return;
    setIsChecking(true);
    setAnnouncement("");
    try {
      updateVisit(await customerVisitAdapter.checkVisit(visit, restaurantSlug));
      setAnnouncement("Table status checked.");
    } catch (cause) {
      setAnnouncement(cause instanceof Error ? cause.message : "We couldn’t check the table.");
    } finally {
      setIsChecking(false);
    }
  }

  if (!ready) return children;

  // Shared preview state drives linked visits. The gallery keeps its isolated
  // feedback fixtures; no live restaurant guard or command is connected here.
  if (
    customerDesignPreview &&
    !isConnectedCustomerPreview(restaurantSlug) &&
    restaurantSlug !== "checkout-preview" &&
    !(pathname === `${base}/bill` && visit.status === "complete")
  )
    return children;

  if (!isOnline) {
    return (
      <CustomerStateScreen
        actions={
          <Button className="sm:col-span-2" onClick={() => void checkConnection()}>
            Try again
          </Button>
        }
        description="Your cart and order details are saved on this device. Reconnect before sending a request, order, or payment."
        icon={<IconWifiOff className="size-8" />}
        statusLabel="Connection lost"
        title="You’re offline"
        tone="error"
      >
        <Text variant="body">Nothing has been sent twice. It is safe to try again.</Text>
        <p className="sr-only" role="status" aria-live="polite">
          {announcement}
        </p>
      </CustomerStateScreen>
    );
  }

  const isOrderRoute = pathname.includes(`${base}/orders`);
  const isBillRoute = pathname === `${base}/bill`;
  const isServiceRoute = pathname === `${base}/request-service`;
  const supportingRoute = isOrderRoute || isBillRoute || isServiceRoute;

  if (visit.status === "resetting") {
    return (
      <CustomerStateScreen
        actions={
          <>
            <Button
              isLoading={isChecking}
              loadingText="Checking table"
              onClick={() => void checkVisit()}
            >
              Check again
            </Button>
            <Button
              variant="outline"
              onClick={() =>
                setAnnouncement(
                  "Please speak to a nearby team member and ask them to reset this table. No service request has been sent. The previous visit’s details stay private.",
                )
              }
            >
              How to get staff help
            </Button>
          </>
        }
        description="Staff are clearing the previous visit before this QR code can accept another order."
        icon={<IconRefresh className="size-8" />}
        statusLabel="Table reset in progress"
        title="This table will be ready shortly"
        tone="info"
      >
        <Text variant="body">
          If you have just arrived, ask staff to prepare this table for a new visit. Previous orders
          and bills stay private.
        </Text>
        <p className="mt-2 text-caption text-muted-foreground" role="status" aria-live="polite">
          {announcement}
        </p>
      </CustomerStateScreen>
    );
  }

  if (visit.status === "complete" && !isOrderRoute) {
    return (
      <CustomerStateScreen
        actions={
          <>
            <ActionLink href={`${base}/orders`}>View your orders</ActionLink>
            {customerDesignPreview && (
              <Button
                nativeButton={false}
                role="link"
                render={<Link href={base} />}
                variant="outline"
                onClick={() =>
                  isConnectedCustomerPreview(restaurantSlug)
                    ? finishCustomerPreview(restaurantSlug)
                    : updateVisit({
                        status: "active",
                        billStatus: "idle",
                        lastServiceRequest: undefined,
                      })
                }
              >
                Finish visit
              </Button>
            )}
          </>
        }
        description="Your table bill is settled and this visit is closed. Thank you for dining with us."
        icon={<IconRosetteDiscountCheck className="size-9" />}
        statusLabel="Visit complete"
        title="You’re all settled"
        tone="success"
      >
        <Text variant="body">
          Open your orders to show an order or payment reference to staff before finishing your
          visit.
        </Text>
      </CustomerStateScreen>
    );
  }

  if (visit.status === "ended" && !isOrderRoute) {
    return (
      <CustomerStateScreen
        actions={<ActionLink href={`${base}/orders`}>View past orders</ActionLink>}
        description="New orders and table requests are closed for this QR visit."
        icon={<IconDoor className="size-8" />}
        statusLabel="Table visit ended"
        title="This visit is no longer active"
        tone="neutral"
      >
        <Text variant="body">
          Still at the table? Ask a member of staff to reopen the visit before ordering again.
        </Text>
      </CustomerStateScreen>
    );
  }

  const recoveringPayment =
    pathname === `${base}/payment` &&
    !!checkout &&
    ["pending", "paid"].includes(checkout.paymentStatus);
  if (visit.status === "ordering-paused" && !supportingRoute && !recoveringPayment) {
    return (
      <CustomerStateScreen
        actions={
          <>
            <ActionLink href={`${base}/orders`}>View order status</ActionLink>
            <ActionLink href={`${base}/request-service`} variant="outline">
              Ask staff for help
            </ActionLink>
          </>
        }
        description="The kitchen isn’t accepting new orders right now. Your cart and submitted orders are unchanged."
        icon={<IconPlayerPause className="size-8" />}
        statusLabel="Ordering paused"
        title="Ordering will resume soon"
        tone="warning"
      >
        <Text variant="body">You can still check an existing order or contact the table team.</Text>
      </CustomerStateScreen>
    );
  }

  if (["requested", "settling", "paid"].includes(visit.billStatus) && !supportingRoute) {
    return (
      <CustomerStateScreen
        actions={
          <>
            <ActionLink href={`${base}/bill`}>View bill status</ActionLink>
            <ActionLink href={`${base}/orders`} variant="outline">
              View your orders
            </ActionLink>
            <ActionLink href={`${base}/request-service`} variant="outline">
              Ask staff for help
            </ActionLink>
          </>
        }
        description={
          visit.billStatus === "paid"
            ? "Your bill is paid. New orders stay locked while cashier closes this visit."
            : "Your final bill has been requested. New food orders are locked while the table team reviews and settles it."
        }
        icon={<IconLock className="size-8" />}
        statusLabel="Bill settlement locked"
        title={
          visit.billStatus === "paid"
            ? "Your visit is being completed"
            : "Your total is being settled"
        }
        tone="warning"
      />
    );
  }

  return children;
}

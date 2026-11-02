"use client";

import Link from "next/link";

import {
  IconArrowRight,
  IconBell,
  IconClipboardList,
  IconShoppingBag,
  IconToolsKitchen2,
} from "@tabler/icons-react";
import { BottomNavigation } from "@workspace/ui/components/bottom-navigation";
import { Button } from "@workspace/ui/components/button";
import { SlidingNumber } from "@workspace/ui/components/sliding-number";
import type { ReactNode } from "react";

type CustomerBottomBarProps = {
  restaurantSlug: string;
  activeItem?: "menu" | "orders" | "service" | "cart";
  action?: ReactNode;
  cartItemCount?: number;
  cartTotal?: number;
};

export function CustomerBottomBar({
  restaurantSlug,
  activeItem = "menu",
  action,
  cartItemCount = 0,
  cartTotal,
}: CustomerBottomBarProps) {
  const base = `/r/${restaurantSlug}`;
  return (
    <BottomNavigation
      activeItem={activeItem}
      action={
        action !== undefined ? (
          action
        ) : cartItemCount > 0 && cartTotal ? (
          <div className="flex items-center justify-between gap-3 rounded-card bg-primary p-2 pl-4 text-primary-foreground shadow-[0_1px_2px_color-mix(in_srgb,var(--foreground)_14%,transparent)]">
            <div className="flex min-w-0 items-center gap-2.5">
              <IconShoppingBag aria-hidden="true" className="size-5 shrink-0" />
              <div className="min-w-0">
                <p className="text-caption font-semibold" aria-live="polite">
                  <span className="sr-only">
                    {cartItemCount} {cartItemCount === 1 ? "item" : "items"} in cart
                  </span>
                  <span aria-hidden="true" className="inline-flex">
                    <SlidingNumber value={cartItemCount} />
                  </span>{" "}
                  {cartItemCount === 1 ? "item" : "items"} in cart
                </p>
                <p className="text-label font-bold tabular-nums" aria-live="polite">
                  <span className="sr-only">₹{cartTotal.toLocaleString("en-IN")}</span>
                  <span aria-hidden="true" className="inline-flex items-center">
                    ₹<SlidingNumber value={cartTotal} locale="en-IN" useGrouping />
                  </span>
                </p>
              </div>
            </div>
            <Button
              render={<Link href={`${base}/cart?from=home`} />}
              nativeButton={false}
              role="link"
              variant="link"
              className="shrink-0 px-3 text-primary-foreground hover:text-primary-foreground"
            >
              View cart
              <IconArrowRight aria-hidden="true" className="size-4" />
            </Button>
          </div>
        ) : null
      }
      items={[
        {
          id: "menu",
          label: "Menu",
          href: activeItem === "menu" ? "#menu" : base,
          icon: <IconToolsKitchen2 className="size-5" />,
        },
        {
          id: "orders",
          label: "Orders",
          href: `${base}/orders`,
          icon: <IconClipboardList className="size-5" />,
        },
        {
          id: "service",
          label: "Service",
          href: `${base}/request-service`,
          icon: <IconBell className="size-5" />,
        },
      ]}
      renderLink={(props) => <Link {...props} />}
    />
  );
}

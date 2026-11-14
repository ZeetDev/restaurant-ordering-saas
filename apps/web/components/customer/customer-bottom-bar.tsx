"use client";

import { type ReactNode } from "react";
import Link from "next/link";

import {
  IconArrowRight,
  IconBell,
  IconClipboardList,
  IconShoppingBag,
  IconToolsKitchen2,
} from "@tabler/icons-react";
import { useActivity } from "@workspace/ui/behavior/activity";
import { SlidingNumber } from "@workspace/ui/behavior/sliding-number";
import { Button } from "@workspace/ui/components/m3e/button";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@workspace/ui/components/m3e/item";

import { BottomNavigation } from "@/components/layout/bottom-navigation";

import { CustomerActivityBadge } from "./customer-activity";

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
  const { unseen, acknowledge } = useActivity();
  return (
    <BottomNavigation
      activeItem={activeItem}
      action={
        action !== undefined ? (
          action
        ) : cartItemCount > 0 && cartTotal ? (
          <Item variant="muted">
            <ItemMedia>
              <IconShoppingBag aria-hidden="true" className="size-5 shrink-0" />
            </ItemMedia>
            <ItemContent>
              <ItemTitle aria-live="polite">
                <span className="sr-only">
                  {cartItemCount} {cartItemCount === 1 ? "item" : "items"} in cart
                </span>
                <span aria-hidden="true" className="inline-flex">
                  <SlidingNumber value={cartItemCount} />
                </span>{" "}
                {cartItemCount === 1 ? "item" : "items"} in cart
              </ItemTitle>
              <ItemDescription aria-live="polite">
                <span className="sr-only">₹{cartTotal.toLocaleString("en-IN")}</span>
                <span aria-hidden="true" className="inline-flex items-center">
                  ₹<SlidingNumber value={cartTotal} locale="en-IN" useGrouping />
                </span>
              </ItemDescription>
            </ItemContent>
            <ItemActions>
              <Button
                render={<Link href={`${base}/cart?from=home`} />}
                nativeButton={false}
                role="link"
              >
                View cart
                <IconArrowRight aria-hidden="true" className="size-4" />
              </Button>
            </ItemActions>
          </Item>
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
          icon: (
            <span className="relative">
              <IconClipboardList className="size-5" />
              <span className="absolute -top-1 -right-2">
                <CustomerActivityBadge group="orders" compact></CustomerActivityBadge>
              </span>
            </span>
          ),
        },
        {
          id: "service",
          label: "Service",
          href: `${base}/request-service`,
          icon: (
            <span className="relative">
              <IconBell className="size-5" />
              <span className="absolute -top-1 -right-2">
                <CustomerActivityBadge group="service" compact></CustomerActivityBadge>
              </span>
            </span>
          ),
        },
      ]}
      renderLink={(props) => {
        const group = props.href.endsWith("/orders")
          ? "orders"
          : props.href.endsWith("/request-service")
            ? "service"
            : undefined;
        const matching = group ? unseen.filter((event) => event.groups.includes(group)) : [];
        return (
          <Link
            {...props}
            aria-label={
              matching.length
                ? `${group === "orders" ? "Orders" : "Service"}, new updates`
                : props["aria-label"]
            }
            onClick={() => {
              if (group) acknowledge(matching.map((event) => event.id));
            }}
          />
        );
      }}
    />
  );
}

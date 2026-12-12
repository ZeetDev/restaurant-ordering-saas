"use client";

// @icons home menu_book assignment notifications receipt_long shopping_bag arrow_forward

import Link from "next/link";

import { useActivity } from "@workspace/ui/behavior/activity";
import { hapticFeedback } from "@workspace/ui/behavior/haptics";
import { SlidingNumber } from "@workspace/ui/behavior/sliding-number";
import {
  Avatar,
  AvatarFallback,
  AvatarGroup,
  AvatarGroupCount,
  AvatarImage,
} from "@workspace/ui/components/m3e/avatar";
import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { NavigationBar, NavigationBarItem } from "@workspace/ui/components/m3e/navigation";
import { Typography } from "@workspace/ui/components/m3e/typography";

import type { CustomerCartPreview } from "@/lib/customer-cart-summary";

import { CustomerActivityBadge } from "./customer-activity";
import styles from "./customer-cart-dock.module.css";
import { CustomerMoney } from "./customer-money";

export function CustomerBottomBar({
  restaurantSlug,
  activeItem = "home",
  cartItemCount = 0,
  cartTotal = 0,
  cartPreviews = [],
  cartOverflow = 0,
}: {
  restaurantSlug: string;
  activeItem?: "home" | "menu" | "orders" | "service" | "bill";
  cartItemCount?: number;
  cartTotal?: number;
  cartPreviews?: readonly CustomerCartPreview[];
  cartOverflow?: number;
}) {
  const base = `/r/${restaurantSlug}`;
  const { unseen, acknowledge } = useActivity();
  const destinations = [
    { id: "home", label: "Home", href: base, icon: "home" },
    {
      id: "menu",
      label: "Menu",
      href: activeItem === "menu" ? "#menu" : `${base}/menu`,
      icon: "menu_book",
    },
    { id: "orders", label: "Orders", href: `${base}/orders`, icon: "assignment" },
    { id: "service", label: "Service", href: `${base}/request-service`, icon: "notifications" },
    { id: "bill", label: "Bill", href: `${base}/bill`, icon: "receipt_long" },
  ] as const;
  const showDock = cartItemCount > 0;
  const cartHref = `${base}/cart?from=${activeItem}`;

  return (
    <div className="relative">
      {showDock ? (
        <div className="pointer-events-none absolute inset-x-0 bottom-full z-40 mb-4 px-3 min-[375px]:px-4">
          <div
            className={`${styles.dock} pointer-events-auto flex items-center gap-3.5 rounded-3xl bg-primary-container p-2.5 pl-3.5 text-on-primary-container shadow-elevation-5`}
            role="region"
            aria-label="Cart summary"
          >
            {cartPreviews.length > 0 ? (
              <AvatarGroup
                className="-space-x-2.5 *:data-[slot=avatar]:ring-2 *:data-[slot=avatar]:ring-primary-container *:data-[slot=avatar-group-count]:ring-primary-container"
                aria-hidden="true"
              >
                {cartPreviews.map((item) => (
                  <Avatar key={item.id} size="sm">
                    <AvatarImage src={item.image} alt="" />
                    <AvatarFallback>{item.name.slice(0, 1)}</AvatarFallback>
                  </Avatar>
                ))}
                {cartOverflow > 0 ? (
                  <AvatarGroupCount className="size-8 bg-primary font-(family-name:--font-dm-sans,system-ui) text-label-medium text-on-primary tabular-nums ring-primary-container">
                    +{cartOverflow}
                  </AvatarGroupCount>
                ) : null}
              </AvatarGroup>
            ) : (
              <span
                className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-on-primary"
                aria-hidden="true"
              >
                <Icon name="shopping_bag" className="size-4" />
              </span>
            )}
            <div className="min-w-0 flex-1">
              <Typography as="div" variant="S2" className="text-on-primary-container">
                <CustomerMoney value={cartTotal} />
              </Typography>
              <Typography as="div" variant="Caption" className="text-on-primary-container/70">
                <span className="sr-only">{cartItemCount}</span>
                <span aria-hidden="true">
                  <SlidingNumber value={cartItemCount} />
                </span>{" "}
                {cartItemCount === 1 ? "item" : "items"}
              </Typography>
            </div>
            <Button
              nativeButton={false}
              role="link"
              variant="filled"
              size="sm"
              render={<Link href={cartHref} />}
              onClick={() => hapticFeedback("selection")}
            >
              View cart
            </Button>
          </div>
        </div>
      ) : null}
      <NavigationBar aria-label="Table navigation" data-active-item={activeItem}>
        {destinations.map(({ id, label, href, icon }) => {
          const matching = unseen.filter((event) => event.groups.includes(id));
          return (
            <NavigationBarItem
              key={id}
              active={id === activeItem}
              label={label}
              icon={
                <span className="relative flex">
                  <Icon name={icon} />
                  {matching.length ? (
                    <span aria-hidden="true" className="absolute -top-1 -right-2">
                      <CustomerActivityBadge group={id} compact />
                    </span>
                  ) : null}
                </span>
              }
              render={
                <Link
                  href={href}
                  aria-label={matching.length ? `${label}, new updates` : label}
                  onClick={() => {
                    if (matching.length) acknowledge(matching.map((event) => event.id));
                  }}
                />
              }
            />
          );
        })}
      </NavigationBar>
    </div>
  );
}

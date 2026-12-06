"use client";

import Link from "next/link";

import { useActivity } from "@workspace/ui/behavior/activity";
import { SlidingNumber } from "@workspace/ui/behavior/sliding-number";
import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { NavigationBar, NavigationBarItem } from "@workspace/ui/components/m3e/navigation";
import { Typography } from "@workspace/ui/components/m3e/typography";

import { CustomerActivityBadge } from "./customer-activity";
import { CustomerMoney } from "./customer-money";

export function CustomerBottomBar({
  restaurantSlug,
  activeItem = "menu",
  cartItemCount = 0,
  cartTotal = 0,
}: {
  restaurantSlug: string;
  activeItem?: "menu" | "orders" | "service" | "bill";
  cartItemCount?: number;
  cartTotal?: number;
}) {
  const base = `/r/${restaurantSlug}`;
  const { unseen, acknowledge } = useActivity();
  const destinations = [
    { id: "menu", label: "Menu", href: activeItem === "menu" ? "#menu" : base, icon: "menu_book" },
    { id: "orders", label: "Orders", href: `${base}/orders`, icon: "assignment" },
    { id: "service", label: "Service", href: `${base}/request-service`, icon: "notifications" },
    { id: "bill", label: "Bill", href: `${base}/bill`, icon: "receipt_long" },
  ];

  return (
    <>
      {cartItemCount > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-outline-variant bg-surface px-4 py-2 min-[375px]:px-5 sm:px-6">
          <div className="min-w-0">
            <Typography as="div" variant="S2">
              <CustomerMoney value={cartTotal} />
            </Typography>
            <Typography as="div" variant="Caption" tone="muted">
              <span className="sr-only">{cartItemCount}</span>
              <span aria-hidden="true">
                <SlidingNumber value={cartItemCount} />
              </span>{" "}
              {cartItemCount === 1 ? "item in cart" : "items in cart"}
            </Typography>
          </div>
          <Button
            nativeButton={false}
            role="link"
            render={<Link href={`${base}/cart?from=home`} />}
          >
            View cart
            <Icon name="arrow_forward" />
          </Button>
        </div>
      ) : null}
      <NavigationBar aria-label="Table navigation">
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
    </>
  );
}

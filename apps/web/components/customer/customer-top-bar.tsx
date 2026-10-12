"use client";

import Link from "next/link";

import { Button } from "@workspace/ui/components/button";
import { MapPin, ShoppingBag, UtensilsCrossed } from "lucide-react";

import { useCustomerCart } from "@/lib/customer-cart";

type CustomerTopBarProps = {
  restaurantName: string;
  restaurantSlug: string;
  tableLabel: string;
  subtitle?: string;
};

export function CustomerTopBar({
  restaurantName,
  restaurantSlug,
  tableLabel,
  subtitle = "Dine-in menu",
}: CustomerTopBarProps) {
  const { cart } = useCustomerCart(restaurantSlug);
  const count = Object.values(cart).reduce((sum, quantity) => sum + quantity, 0);
  return (
    <div className="flex items-center justify-between gap-3 px-5 py-4 sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <Link
          href={`/r/${restaurantSlug}/home`}
          aria-label={`${restaurantName} home`}
          className="grid size-12 shrink-0 place-items-center rounded-control bg-secondary text-primary outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          <UtensilsCrossed aria-hidden="true" className="size-6" strokeWidth={1.75} />
        </Link>
        <div className="min-w-0">
          <p className="text-heading/tight font-bold wrap-anywhere">{restaurantName}</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-caption">
            <span className="inline-flex items-center gap-1 font-semibold text-secondary-foreground">
              <MapPin aria-hidden="true" className="size-3.5 text-primary" />
              {tableLabel}
            </span>
            <span className="text-muted-foreground">{subtitle}</span>
          </div>
        </div>
      </div>
      <Button
        render={<Link href={`/r/${restaurantSlug}/cart`} />}
        nativeButton={false}
        variant="outline"
        className="relative shrink-0 gap-2 bg-card px-4"
        aria-label={`View cart, ${count} ${count === 1 ? "item" : "items"}`}
      >
        <ShoppingBag aria-hidden="true" className="size-5" />
        Cart
        {count > 0 ? (
          <span
            aria-hidden="true"
            className="grid min-h-5 min-w-5 shrink-0 place-items-center rounded-control bg-primary px-1 text-caption font-bold text-primary-foreground tabular-nums"
          >
            {count > 99 ? "99+" : count}
          </span>
        ) : null}
      </Button>
    </div>
  );
}

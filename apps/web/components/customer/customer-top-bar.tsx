"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";

import { IconMapPin, IconShoppingBag, IconToolsKitchen } from "@tabler/icons-react";
import { Button } from "@workspace/ui/components/button";
import { SlidingNumber } from "@workspace/ui/components/sliding-number";

import { useCustomerCart } from "@/lib/customer-cart";
import { useRestaurantPreview } from "@/lib/use-restaurant-preview";

type CustomerTopBarProps = {
  cartSource?: "home" | "service";
  restaurantName: string;
  restaurantSlug: string;
  tableLabel: string;
  subtitle?: string;
};

export function CustomerTopBar({
  cartSource = "home",
  restaurantName,
  restaurantSlug,
  tableLabel,
  subtitle = "Dine-in menu",
}: CustomerTopBarProps) {
  const { cart } = useCustomerCart(restaurantSlug);
  const profile = useRestaurantPreview().adminSetupDrafts.profile.value;
  restaurantName = restaurantSlug === "checkout-preview" ? restaurantName : profile.name;
  const [hasScrolled, setHasScrolled] = useState(false);
  const count = Object.values(cart).reduce((sum, quantity) => sum + quantity, 0);

  useEffect(() => {
    const updateScrolledState = () => setHasScrolled(window.scrollY > 0);
    updateScrolledState();
    window.addEventListener("scroll", updateScrolledState, { passive: true });
    return () => window.removeEventListener("scroll", updateScrolledState);
  }, []);

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4 transition-colors duration-200 ease-out sm:px-6 ${
        hasScrolled ? "border-border" : "border-transparent"
      }`}
    >
      <div className="flex min-w-0 flex-[1_1_12rem] items-center gap-3">
        <Link
          href={`/r/${restaurantSlug}`}
          aria-label={`Open ${restaurantName} menu`}
          className="grid size-12 shrink-0 place-items-center rounded-control bg-secondary-container text-primary outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          {profile.logo && restaurantSlug !== "checkout-preview" ? (
            <Image
              width={48}
              height={48}
              unoptimized
              src={profile.logo}
              alt=""
              className="size-12 rounded-full object-contain"
            />
          ) : (
            <IconToolsKitchen aria-hidden="true" className="size-6" stroke={1.75} />
          )}
        </Link>
        <div className="min-w-0">
          <p className="text-heading/tight font-bold wrap-anywhere">{restaurantName}</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-caption">
            <span className="inline-flex items-center gap-1 font-semibold text-on-secondary-container">
              <IconMapPin aria-hidden="true" className="size-3.5 text-primary" />
              {tableLabel}
            </span>
            <span className="text-muted-foreground">{subtitle}</span>
          </div>
        </div>
      </div>
      <Button
        render={<Link href={`/r/${restaurantSlug}/cart?from=${cartSource}`} />}
        nativeButton={false}
        role="link"
        variant="outline"
        className="relative shrink-0 gap-2 bg-card px-4"
        aria-label={`View cart, ${count} ${count === 1 ? "item" : "items"}`}
      >
        <IconShoppingBag aria-hidden="true" className="size-5" />
        Cart
        {count > 0 ? (
          <span
            aria-hidden="true"
            className="grid min-h-5 min-w-5 shrink-0 place-items-center rounded-control bg-primary px-1 text-caption font-bold text-primary-foreground tabular-nums"
          >
            <SlidingNumber value={Math.min(count, 99)} />
            {count > 99 ? "+" : null}
          </span>
        ) : null}
      </Button>
    </div>
  );
}

"use client";

import Image from "next/image";
import Link from "next/link";

import { SlidingNumber } from "@workspace/ui/behavior/sliding-number";
import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Typography } from "@workspace/ui/components/m3e/typography";

import { useCustomerCart } from "@/lib/customer-cart";

import { useCustomerIdentity } from "./customer-activity";

export function CustomerTopBar({
  restaurantSlug,
  cartSource = "home",
}: {
  restaurantSlug: string;
  cartSource?: "home" | "service";
}) {
  const { name, tableLabel, logo } = useCustomerIdentity();
  const { cart } = useCustomerCart(restaurantSlug);
  const count = Object.values(cart).reduce((sum, quantity) => sum + quantity, 0);

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 min-[375px]:px-5 sm:px-6">
      <div className="flex min-w-0 flex-1 basis-40 items-center gap-2.5">
        <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-xl bg-primary-container text-on-primary-container">
          {logo ? (
            <Image
              width={40}
              height={40}
              unoptimized
              src={logo}
              alt=""
              className="object-contain"
            />
          ) : (
            <Icon name="skillet" />
          )}
        </span>
        <div className="min-w-0">
          <Typography
            as={Link}
            href={`/r/${restaurantSlug}`}
            variant="S1"
            tone="link"
            className="block wrap-anywhere text-on-surface no-underline"
          >
            {name}
          </Typography>
          <Typography variant="Caption" tone="muted" className="flex items-center gap-1">
            <Icon name="location_on" size={14} />
            {tableLabel}
          </Typography>
        </div>
      </div>
      <div className="shrink-0">
        <Button
          nativeButton={false}
          role="link"
          render={<Link href={`/r/${restaurantSlug}/cart?from=${cartSource}`} />}
          aria-label={`View cart, ${count} ${count === 1 ? "item" : "items"}`}
          variant={count ? "tonal" : "outline"}
          size="sm"
        >
          <Icon name="shopping_bag" />
          Cart
          {count > 0 && (
            <span aria-hidden="true">
              <SlidingNumber value={count} />
            </span>
          )}
        </Button>
      </div>
    </div>
  );
}

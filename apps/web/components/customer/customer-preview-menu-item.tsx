"use client";

import Link from "next/link";

import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Skeleton } from "@workspace/ui/components/m3e/skeleton";

import { useCustomerMenu, useCustomerSessionReady } from "@/lib/customer-cart";
import { resolveMenuItem } from "@/lib/menu-options";
import { useRestaurantPreviewReady } from "@/lib/use-restaurant-preview";

import { customerMenu } from "@/data/static/customer-menu";

import { CustomerMenuItemScreen } from "./customer-menu-item-screen";
import { CustomerStateScreen } from "./customer-state-screen";

/** Browser-created menu items exist only in the shared design journal. */
export function CustomerPreviewMenuItem({
  itemId,
  restaurantSlug,
  from,
}: {
  itemId: string;
  restaurantSlug: string;
  from?: string;
}) {
  const menu = useCustomerMenu(customerMenu, restaurantSlug);
  const hydrated = useRestaurantPreviewReady();
  const cartReady = useCustomerSessionReady();
  const item = resolveMenuItem(menu, itemId);
  const backHref =
    from === "cart"
      ? `/r/${restaurantSlug}/cart?from=home`
      : from === "home"
        ? `/r/${restaurantSlug}`
        : `/r/${restaurantSlug}/menu`;
  if (!hydrated || !cartReady)
    return (
      <div className="grid gap-5 p-5" aria-busy="true" aria-label="Loading dish details">
        <Skeleton></Skeleton>
        <Skeleton></Skeleton>
        <Skeleton></Skeleton>
      </div>
    );
  if (!item)
    return (
      <CustomerStateScreen
        title="This dish is no longer on the menu"
        description="Your cart is preserved. Return to the menu to choose another dish."
        icon={<Icon name="restaurant" className="size-8" />}
        tone="neutral"
        actions={
          <Button
            nativeButton={false}
            role="link"
            render={<Link href={`/r/${restaurantSlug}/menu`} />}
          >
            Back to menu
          </Button>
        }
      />
    );
  return (
    <CustomerMenuItemScreen
      key={item.id}
      item={item}
      restaurantSlug={restaurantSlug}
      backDestinationLabel={from === "cart" ? "Cart" : "Menu"}
      backHref={backHref}
    />
  );
}

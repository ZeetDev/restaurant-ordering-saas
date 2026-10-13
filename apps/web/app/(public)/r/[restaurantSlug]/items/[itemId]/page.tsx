import { notFound } from "next/navigation";

import { CustomerMenuItemScreen } from "@/components/customer/customer-menu-item-screen";

import { customerMenu } from "@/data/static/customer-menu";

export default async function CustomerMenuItemPage({
  params,
  searchParams,
}: {
  params: Promise<{ restaurantSlug: string; itemId: string }>;
  searchParams: Promise<{ from?: string }>;
}) {
  const [{ itemId, restaurantSlug }, { from }] = await Promise.all([params, searchParams]);
  const item = customerMenu.items.find((menuItem) => menuItem.id === itemId);

  if (!item) notFound();

  const backDestination =
    from === "cart"
      ? { href: `/r/${restaurantSlug}/cart?from=home`, label: "Cart" }
      : { href: `/r/${restaurantSlug}`, label: "Menu" };

  return (
    <CustomerMenuItemScreen
      backDestinationLabel={backDestination.label}
      backHref={backDestination.href}
      item={item}
      restaurantSlug={restaurantSlug}
      returnToPrevious={from === "menu" || from === "cart"}
    />
  );
}

import { notFound } from "next/navigation";

import { pageMetadata } from "@/lib/page-metadata";

import { CustomerMenuItemScreen } from "@/components/customer/customer-menu-item-screen";
import { CustomerPreviewMenuItem } from "@/components/customer/customer-preview-menu-item";

import { customerDesignPreview } from "@/data/static/customer-design-preview";
import { customerMenu } from "@/data/static/customer-menu";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ restaurantSlug: string; itemId: string }>;
}) {
  const { itemId } = await params;
  return pageMetadata(`Dish details: ${itemId.replaceAll("-", " ")}`, "Customer ordering");
}

export default async function CustomerMenuItemPage({
  params,
  searchParams,
}: {
  params: Promise<{ restaurantSlug: string; itemId: string }>;
  searchParams: Promise<{ from?: string }>;
}) {
  const [{ itemId, restaurantSlug }, { from }] = await Promise.all([params, searchParams]);
  const item = customerMenu.items.find((menuItem) => menuItem.id === itemId);

  if (!item) {
    if (customerDesignPreview)
      return (
        <CustomerPreviewMenuItem itemId={itemId} restaurantSlug={restaurantSlug} from={from} />
      );
    notFound();
  }

  const backDestination =
    from === "cart"
      ? { href: `/r/${restaurantSlug}/cart?from=home`, label: "Cart" }
      : from === "home"
        ? { href: `/r/${restaurantSlug}`, label: "Home" }
        : { href: `/r/${restaurantSlug}/menu`, label: "Menu" };

  return (
    <CustomerMenuItemScreen
      backDestinationLabel={backDestination.label}
      backHref={backDestination.href}
      item={item}
      restaurantSlug={restaurantSlug}
    />
  );
}

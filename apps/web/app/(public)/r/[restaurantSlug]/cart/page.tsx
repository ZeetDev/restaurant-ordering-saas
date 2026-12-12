import { pageMetadata } from "@/lib/page-metadata";

import { CustomerCartScreen } from "@/components/customer/customer-cart-screen";

import { customerMenu } from "@/data/static/customer-menu";

export const metadata = pageMetadata("Your cart", "Customer ordering");

export default async function CustomerCartPage({
  params,
  searchParams,
}: {
  params: Promise<{ restaurantSlug: string }>;
  searchParams: Promise<{ from?: string | string[] }>;
}) {
  const [{ restaurantSlug }, query] = await Promise.all([params, searchParams]);
  const source = Array.isArray(query.from) ? query.from[0] : query.from;
  const backDestination =
    source === "service"
      ? { href: `/r/${restaurantSlug}/request-service`, label: "Service" }
      : { href: `/r/${restaurantSlug}/menu`, label: "Menu" };

  return (
    <CustomerCartScreen
      backDestinationLabel={backDestination.label}
      backHref={backDestination.href}
      data={customerMenu}
      restaurantSlug={restaurantSlug}
    />
  );
}

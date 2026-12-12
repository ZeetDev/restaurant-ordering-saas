import { redirect } from "next/navigation";

import { pageMetadata } from "@/lib/page-metadata";

export const metadata = pageMetadata("Home", "Customer ordering");

export default async function CustomerHomeAliasPage({
  params,
}: {
  params: Promise<{ restaurantSlug: string }>;
}) {
  const { restaurantSlug } = await params;
  redirect(`/r/${restaurantSlug}`);
}

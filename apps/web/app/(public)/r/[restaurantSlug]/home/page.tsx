import { redirect } from "next/navigation";

import { pageMetadata } from "@/lib/page-metadata";

export const metadata = pageMetadata("Menu", "Customer ordering");

export default async function CustomerHomePage({
  params,
}: {
  params: Promise<{ restaurantSlug: string }>;
}) {
  const { restaurantSlug } = await params;
  redirect(`/r/${restaurantSlug}`);
}

import { redirect } from "next/navigation";

export default async function CustomerHomePage({
  params,
}: {
  params: Promise<{ restaurantSlug: string }>;
}) {
  const { restaurantSlug } = await params;
  redirect(`/r/${restaurantSlug}`);
}

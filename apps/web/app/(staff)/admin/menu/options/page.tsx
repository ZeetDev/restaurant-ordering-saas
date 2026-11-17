import { pageMetadata } from "@/lib/page-metadata";

import { AdminOptions } from "@/components/admin/admin-options";
export const metadata = pageMetadata("Options & add-ons", "Admin");

export default async function OptionsPage({
  searchParams,
}: {
  searchParams: Promise<{ item?: string }>;
}) {
  const { item } = await searchParams;
  return <AdminOptions initialItem={item} />;
}

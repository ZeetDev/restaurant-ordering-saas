import { pageMetadata } from "@/lib/page-metadata";

import { AdminMenuEditor } from "@/components/admin/admin-menu-editor";

export const metadata = pageMetadata("New menu item", "Admin");

export default async function CreateMenuItemPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const { category } = await searchParams;
  return <AdminMenuEditor initialCategory={category} />;
}

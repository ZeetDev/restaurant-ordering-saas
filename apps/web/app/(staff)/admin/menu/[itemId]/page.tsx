import { pageMetadata } from "@/lib/page-metadata";

import { AdminMenuEditor } from "@/components/admin/admin-menu-editor";

export const metadata = pageMetadata("Edit menu item", "Admin");

export default async function EditMenuItemPage({
  params,
}: {
  params: Promise<{ itemId: string }>;
}) {
  const { itemId } = await params;
  return <AdminMenuEditor key={itemId} itemId={itemId} />;
}

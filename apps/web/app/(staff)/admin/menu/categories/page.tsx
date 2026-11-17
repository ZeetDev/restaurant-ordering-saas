import { pageMetadata } from "@/lib/page-metadata";

import { AdminCategories } from "@/components/admin/admin-categories";
export const metadata = pageMetadata("Menu categories", "Admin");

export default function AdminCategoriesPage() {
  return <AdminCategories />;
}

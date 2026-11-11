import { pageMetadata } from "@/lib/page-metadata";

import { AdminRestaurantProfile } from "@/components/admin/admin-setup-editors";
export const metadata = pageMetadata("Restaurant profile", "Admin");

export default function AdminProfilePage() {
  return <AdminRestaurantProfile />;
}

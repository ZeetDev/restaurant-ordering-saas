import { pageMetadata } from "@/lib/page-metadata";

import { AdminStaffAccess } from "@/components/admin/admin-staff-access";

export const metadata = pageMetadata("Staff access", "Admin");

export default async function StaffAccessPage({
  params,
}: {
  params: Promise<{ staffId: string }>;
}) {
  const { staffId } = await params;
  return <AdminStaffAccess key={staffId} id={staffId} />;
}

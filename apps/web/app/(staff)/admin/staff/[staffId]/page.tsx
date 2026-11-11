import { pageMetadata } from "@/lib/page-metadata";

import { AdminStaffEditor } from "@/components/admin/admin-staff-editor";
export async function generateMetadata({ params }: { params: Promise<{ staffId: string }> }) {
  const { staffId } = await params;
  return pageMetadata(`Staff profile: ${staffId}`, "Admin");
}

export default async function StaffEditPage({ params }: { params: Promise<{ staffId: string }> }) {
  const { staffId } = await params;
  return <AdminStaffEditor id={staffId} />;
}

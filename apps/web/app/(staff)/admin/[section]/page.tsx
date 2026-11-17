import { notFound } from "next/navigation";

import { pageMetadata } from "@/lib/page-metadata";

import { AdminSectionPreview } from "@/components/admin/admin-section-preview";

import { getAdminPage } from "@/data/static/admin";

export async function generateMetadata({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  return pageMetadata(section.replaceAll("-", " "), "Admin");
}

export default async function AdminSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  const page = getAdminPage(`/admin/${section}`);
  if (!page) notFound();
  return <AdminSectionPreview page={page} />;
}

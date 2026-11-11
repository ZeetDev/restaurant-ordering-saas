import { notFound } from "next/navigation";

import { pageMetadata } from "@/lib/page-metadata";

import { AdminQrLanding } from "@/components/admin/admin-qr-landing";

import { customerDesignPreview } from "@/data/static/customer-design-preview";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ restaurantSlug: string; table: string }>;
}) {
  const { table } = await params;
  return pageMetadata(`Table ${table} QR preview`);
}

export default async function TableQrPreviewPage({
  params,
}: {
  params: Promise<{ restaurantSlug: string; table: string }>;
}) {
  const { restaurantSlug, table } = await params;
  if (
    !customerDesignPreview ||
    restaurantSlug !== "spice-garden" ||
    !/^\d{1,3}$/.test(table) ||
    Number(table) < 1
  )
    notFound();
  return <AdminQrLanding number={Number(table)} />;
}

import { notFound } from "next/navigation";

import { pageMetadata } from "@/lib/page-metadata";

export async function generateMetadata({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  return pageMetadata(section.replaceAll("-", " "), "Cashier");
}

export default function CashierSectionPage() {
  notFound();
}

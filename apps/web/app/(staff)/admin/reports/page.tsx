import { redirect } from "next/navigation";

import { pageMetadata } from "@/lib/page-metadata";

export const metadata = pageMetadata("Payments & daily totals", "Admin");

export default function ReportsPage() {
  redirect("/admin/payments");
}

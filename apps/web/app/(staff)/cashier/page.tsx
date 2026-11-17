import { pageMetadata } from "@/lib/page-metadata";

import { CashierDashboard } from "@/components/cashier/cashier-dashboard";

export const metadata = pageMetadata("Dashboard", "Cashier");

export default function CashierPage() {
  return <CashierDashboard />;
}

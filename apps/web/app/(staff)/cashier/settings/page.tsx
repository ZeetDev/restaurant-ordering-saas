import { pageMetadata } from "@/lib/page-metadata";

import { CashierSettings } from "@/components/cashier/cashier-settings";

export const metadata = pageMetadata("Cashier settings", "Cashier");

export default function CashierSettingsPage() {
  return <CashierSettings />;
}

import { pageMetadata } from "@/lib/page-metadata";

import { KitchenSettings } from "@/components/kitchen/kitchen-settings";

export const metadata = pageMetadata("Kitchen settings", "Kitchen");

export default function KitchenSettingsPage() {
  return <KitchenSettings />;
}

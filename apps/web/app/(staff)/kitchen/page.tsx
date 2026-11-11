import { pageMetadata } from "@/lib/page-metadata";

import { KitchenQueue } from "@/components/kitchen/kitchen-queue";

export const metadata = pageMetadata("Order queue", "Kitchen");

export default function KitchenPage() {
  return <KitchenQueue />;
}

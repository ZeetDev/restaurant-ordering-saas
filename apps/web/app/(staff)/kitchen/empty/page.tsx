import { pageMetadata } from "@/lib/page-metadata";

import { KitchenEmptyQueue } from "@/components/kitchen/kitchen-empty-queue";

export const metadata = pageMetadata("Empty queue", "Kitchen");

export default function KitchenEmptyPage() {
  return <KitchenEmptyQueue />;
}

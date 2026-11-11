import { pageMetadata } from "@/lib/page-metadata";

import { KitchenAvailability } from "@/components/kitchen/kitchen-availability";

export const metadata = pageMetadata("Menu availability", "Kitchen");

export default function MenuAvailabilityPage() {
  return <KitchenAvailability />;
}

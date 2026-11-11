import { pageMetadata } from "@/lib/page-metadata";

import { KitchenErrorScreen } from "@/components/kitchen/kitchen-feedback";

export const metadata = pageMetadata("Error preview", "Kitchen");

export default function KitchenErrorPreviewPage() {
  return <KitchenErrorScreen preview />;
}

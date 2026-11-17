import { pageMetadata } from "@/lib/page-metadata";

import { KitchenLoadingScreen } from "@/components/kitchen/kitchen-feedback";

export const metadata = pageMetadata("Loading preview", "Kitchen");

export default function KitchenLoadingPreviewPage() {
  return <KitchenLoadingScreen preview />;
}

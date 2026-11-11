import { pageMetadata } from "@/lib/page-metadata";

import { KitchenDesignStates } from "@/components/kitchen/kitchen-design-states";

export const metadata = pageMetadata("State previews", "Kitchen");

export default function KitchenDesignStatesPage() {
  return <KitchenDesignStates />;
}

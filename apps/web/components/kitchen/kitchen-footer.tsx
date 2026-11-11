import { AppFooter } from "@workspace/ui/components/app-footer";

import { kitchenStationPreview } from "@/data/static/kitchen";

export function KitchenFooter() {
  return (
    <AppFooter secondary="Design preview · No live orders">
      © 2026 {kitchenStationPreview.restaurantName} · {kitchenStationPreview.stationName}
    </AppFooter>
  );
}

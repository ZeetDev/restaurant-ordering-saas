import { AppFooter } from "@workspace/ui/components/app-footer";

import { cashierStationPreview } from "@/data/static/cashier";

export function CashierFooter() {
  return (
    <AppFooter secondary="Design preview · No live payments">
      © 2026 {cashierStationPreview.restaurantName} · {cashierStationPreview.counterName}
    </AppFooter>
  );
}

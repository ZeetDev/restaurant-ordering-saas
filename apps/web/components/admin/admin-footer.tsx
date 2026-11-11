"use client";
import { AppFooter } from "@workspace/ui/components/app-footer";

import { useRestaurantPreview } from "@/lib/use-restaurant-preview";

export function AdminFooter() {
  const profile = useRestaurantPreview().adminSetupDrafts.profile.value;
  return (
    <AppFooter secondary="Design preview · No live operations">
      © 2026 {profile.name} · {profile.outlet}
    </AppFooter>
  );
}

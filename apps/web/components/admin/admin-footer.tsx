"use client";

import { useRestaurantPreview } from "@/lib/use-restaurant-preview";

import { AppFooter } from "@/components/layout/app-footer";

export function AdminFooter() {
  const profile = useRestaurantPreview().adminSetupDrafts.profile.value;
  return (
    <AppFooter secondary="Design preview · No live operations">
      © 2026 {profile.name} · {profile.outlet}
    </AppFooter>
  );
}

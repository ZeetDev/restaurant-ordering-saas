"use client";

// @icons view_kanban assignment checklist tune

import { StaffSidebar } from "@/components/layout/staff-sidebar";

import { getKitchenPage, kitchenNavigation, kitchenStationPreview } from "@/data/static/kitchen";

import { KitchenActivityBadge } from "./kitchen-activity";
import { useKitchenPreview } from "./kitchen-preview-provider";

const icons = {
  queue: "view_kanban",
  order: "assignment",
  availability: "checklist",
  settings: "tune",
};
export function KitchenSidebar({
  pathname,
  soundEnabled,
  onLock,
}: {
  pathname: string;
  soundEnabled: boolean;
  onLock: () => void;
}) {
  const { disconnected, orderingPaused } = useKitchenPreview();
  const page = getKitchenPage(pathname);
  const entries = kitchenNavigation.map((item) => {
    const group = item.icon === "queue" ? "queue" : item.icon;
    return {
      href: item.href,
      label: item.label,
      icon: icons[item.icon],
      active: item.href === page.href,
      activity: <KitchenActivityBadge group={group} />,
      compactActivity: <KitchenActivityBadge group={group} compact />,
    };
  });
  return (
    <StaffSidebar
      panel="kitchen"
      memberId="kiran-kitchen"
      context={`${kitchenStationPreview.stationName} \u00b7 ${disconnected ? "Offline" : `Sound ${soundEnabled ? "on" : "off"}`}${orderingPaused ? " \u00b7 Ordering paused" : ""}`}
      items={entries.filter((item) => item.href !== "/kitchen/settings")}
      utilities={[
        ...entries.filter((item) => item.href === "/kitchen/settings"),
        {
          href: "/kitchen/design-states",
          label: "Preview screens",
          icon: "grid_view",
          active: pathname.startsWith("/kitchen/design-states"),
        },
      ]}
      onLock={onLock}
    />
  );
}

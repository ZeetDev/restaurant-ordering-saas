"use client";

// @icons dashboard room_service notifications_active receipt_long add history

import { StaffSidebar } from "@/components/layout/staff-sidebar";

import { floorStaffHeaderPreview, floorStaffNavigation } from "@/data/static/floor-staff";

import { FloorActivityBadge } from "./floor-staff-activity";
import { useFloorStaffPreview } from "./floor-staff-preview-provider";

const icons = {
  dashboard: "dashboard",
  ready: "room_service",
  requests: "notifications_active",
  bills: "receipt_long",
  order: "add",
  history: "history",
};
export function FloorStaffSidebar({ pathname }: { pathname: string }) {
  const counts = useFloorStaffPreview();
  const items = floorStaffNavigation.map((item) => {
    const href = `/floor-staff${item.segment ? `/${item.segment}` : ""}`;
    return {
      href,
      label: item.label,
      icon: icons[item.icon],
      active:
        pathname === href ||
        (!!item.segment && pathname.startsWith(`${href}/`)) ||
        (!item.segment && pathname.startsWith("/floor-staff/tables/")),
      activity: <FloorActivityBadge group={item.segment || "dashboard"} />,
      compactActivity: <FloorActivityBadge group={item.segment || "dashboard"} compact />,
      count: "count" in item ? counts[item.count] : undefined,
      countLabel:
        item.icon === "ready"
          ? "orders ready"
          : item.icon === "requests"
            ? "open requests"
            : "bills waiting",
    };
  });
  return (
    <StaffSidebar
      panel="floor"
      memberId="riya-floor"
      context={floorStaffHeaderPreview.floorName}
      items={items}
    />
  );
}

"use client";

// @icons dashboard restaurant qr_code_2 group assignment payments storefront tune

import { ActivityBadge, useActivity } from "@workspace/ui/behavior/activity";

import { StaffSidebar } from "@/components/layout/staff-sidebar";

import { adminNavigation, getAdminPage } from "@/data/static/admin";

import { AdminActivityBadge } from "./admin-activity";
import { AdminStorageWidget } from "./admin-storage-widget";

const icons = {
  dashboard: "dashboard",
  menu: "restaurant",
  tables: "qr_code_2",
  staff: "group",
  orders: "assignment",
  payments: "payments",
  setup: "storefront",
  settings: "tune",
};
export function AdminSidebar({ pathname }: { pathname: string }) {
  const current = getAdminPage(pathname);
  const { unseen } = useActivity();
  const entries = adminNavigation.map((page) => ({
    href: page.href,
    label: page.label,
    icon: icons[page.icon],
    active: page === current,
    activity: <AdminActivityBadge group={page.icon} />,
    compactActivity: (
      <ActivityBadge
        compact
        count={unseen.filter((event) => event.groups.includes(page.icon)).length}
        label={`unseen ${page.label} updates`}
      />
    ),
  }));
  return (
    <StaffSidebar
      panel="manage"
      memberId="aarav-owner"
      context="Restaurant administration"
      footerWidget={<AdminStorageWidget />}
      items={entries.filter((entry) => entry.href !== "/admin/settings")}
      utilities={entries.filter((entry) => entry.href === "/admin/settings")}
    />
  );
}

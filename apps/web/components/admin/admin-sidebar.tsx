"use client";

import {
  IconAdjustments,
  IconBuildingStore,
  IconCashBanknote,
  IconCheck,
  IconChevronRight,
  IconClipboardList,
  IconLayoutDashboard,
  IconMapPin,
  IconQrcode,
  IconToolsKitchen2,
  IconUsers,
} from "@tabler/icons-react";

import { useRestaurantPreview } from "@/lib/use-restaurant-preview";

import { DedicatedWorkspaceLink as Link } from "@/components/service/dedicated-workspace-link";
import { CombinedWorkspaceLink } from "@/components/service/workspace-preference";

import { adminNavigation, adminWorkspacePreview, getAdminPage } from "@/data/static/admin";

import { AdminActivityBadge } from "./admin-activity";

const icons = {
  dashboard: IconLayoutDashboard,
  menu: IconToolsKitchen2,
  tables: IconQrcode,
  staff: IconUsers,
  orders: IconClipboardList,
  payments: IconCashBanknote,
  setup: IconBuildingStore,
  settings: IconAdjustments,
};

export function AdminSidebar({
  pathname,
  mobile = false,
  onNavigate,
}: {
  pathname: string;
  mobile?: boolean;
  onNavigate?: () => void;
}) {
  const profile = useRestaurantPreview().adminSetupDrafts.profile.value;
  const workspace = {
    ...adminWorkspacePreview,
    restaurantName: profile.name,
    outletName: profile.outlet,
    restaurantInitials: profile.initials,
  };
  const current = getAdminPage(pathname);
  return (
    <div className="flex min-h-full flex-col gap-6 p-4 pt-[calc(1.5rem+env(safe-area-inset-top))] pb-[calc(1rem+env(safe-area-inset-bottom))]">
      <Link
        href="/admin"
        onClick={onNavigate}
        className={`flex min-h-12 items-center gap-3 rounded-control p-1 text-sidebar-foreground outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring ${mobile ? "pr-11" : ""}`}
      >
        <span
          aria-hidden="true"
          className="grid size-11 shrink-0 place-items-center rounded-full bg-primary text-sm font-bold text-primary-foreground"
        >
          {workspace.restaurantInitials}
        </span>
        <span className="min-w-0">
          <span className="block text-base font-bold wrap-anywhere">
            {workspace.restaurantName}
          </span>
          <span className="mt-1 block text-caption text-sidebar-foreground/75">
            Admin workspace
          </span>
        </span>
      </Link>

      <section
        aria-label="Current restaurant outlet"
        className="rounded-card border border-sidebar-border bg-sidebar-accent/50 p-4"
      >
        <p className="flex items-center gap-2 text-sm font-semibold text-sidebar-foreground">
          <IconMapPin aria-hidden="true" className="size-4 shrink-0" />
          {workspace.outletName}
        </p>
        <p className="mt-2 text-caption text-sidebar-foreground/75">Restaurant administration</p>
      </section>

      <nav aria-label="Restaurant admin navigation" className="flex-1">
        <p className="mb-3 px-3 text-caption font-medium text-sidebar-foreground/70">
          Manage restaurant
        </p>
        <ul className="grid gap-1.5">
          {adminNavigation.map((page) => {
            const active = page === current;
            const Icon = icons[page.icon];
            return (
              <li key={page.href}>
                <Link
                  href={page.href}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-(--height-md) items-center gap-3 rounded-control p-3 text-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring active:bg-sidebar-accent ${active ? "bg-sidebar-accent font-semibold text-sidebar-accent-foreground" : "text-sidebar-foreground/80 hover:bg-sidebar-accent/70 hover:text-sidebar-foreground"}`}
                >
                  <Icon aria-hidden="true" className="size-5 shrink-0" stroke={1.75} />
                  <span className="min-w-0 flex-1 wrap-anywhere">{page.label}</span>
                  {[
                    "dashboard",
                    "menu",
                    "orders",
                    "payments",
                    "tables",
                    "staff",
                    "settings",
                    "setup",
                  ].includes(page.icon) && <AdminActivityBadge group={page.icon} />}
                  {active && <IconCheck aria-hidden="true" className="size-4 shrink-0" />}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <CombinedWorkspaceLink memberId="aarav-owner" onNavigate={onNavigate} />

      <div className="border-t border-sidebar-border pt-4">
        <Link
          href="/admin/settings"
          onClick={onNavigate}
          aria-label={`Admin settings for ${workspace.ownerName}`}
          className="flex min-h-(--height-md) items-center gap-3 rounded-control p-2 text-sidebar-foreground outline-none hover:bg-sidebar-accent/70 focus-visible:ring-2 focus-visible:ring-sidebar-ring active:bg-sidebar-accent"
        >
          <span
            aria-hidden="true"
            className="grid size-11 shrink-0 place-items-center rounded-full bg-sidebar-accent text-sm font-semibold"
          >
            {workspace.ownerInitials}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold wrap-anywhere">{workspace.ownerName}</span>
            <span className="mt-1 block text-caption text-sidebar-foreground/75">
              {workspace.role} · {workspace.outletName}
            </span>
          </span>
          <IconChevronRight aria-hidden="true" className="size-4 shrink-0" />
        </Link>
      </div>
    </div>
  );
}

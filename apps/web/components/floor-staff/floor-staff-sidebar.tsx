"use client";

import { type CSSProperties } from "react";

import {
  IconBellRinging,
  IconHistory,
  IconHotelService,
  IconLayoutDashboard,
  IconMapPin,
  IconPlus,
  IconReceipt,
  IconToolsKitchen,
} from "@tabler/icons-react";
import { SlidingNumber } from "@workspace/ui/behavior/sliding-number";
import { Badge } from "@workspace/ui/components/m3e/badge";
import { Tabs, TabsList, TabsTrigger } from "@workspace/ui/components/m3e/tabs";

import { useFloorStaffPreview } from "@/components/floor-staff/floor-staff-preview-provider";
import { DedicatedWorkspaceLink as Link } from "@/components/service/dedicated-workspace-link";
import { RolePanelLinks } from "@/components/service/role-panel-links";

import { floorStaffHeaderPreview, floorStaffNavigation } from "@/data/static/floor-staff";

import { FloorActivityBadge } from "./floor-staff-activity";

const navigationIcons = {
  dashboard: IconLayoutDashboard,
  ready: IconHotelService,
  requests: IconBellRinging,
  bills: IconReceipt,
  order: IconPlus,
  history: IconHistory,
};

export function FloorStaffSidebar({
  pathname,
  onNavigate,
  mobile = false,
}: {
  pathname: string;
  onNavigate?: () => void;
  mobile?: boolean;
}) {
  const counts = useFloorStaffPreview();
  const activeItem = floorStaffNavigation.find((item) => {
    const href = `/floor-staff${item.segment ? `/${item.segment}` : ""}`;
    return pathname === href || (item.segment && pathname.startsWith(`${href}/`));
  });
  const activeHref = `/floor-staff${activeItem?.segment ? `/${activeItem.segment}` : ""}`;

  return (
    <div
      className="flex min-h-full flex-col gap-6 p-4 pt-[calc(1.5rem+env(safe-area-inset-top))] pb-[calc(1rem+env(safe-area-inset-bottom))]"
      style={
        !mobile
          ? ({
              "--sidebar-foreground": "var(--foreground)",
              "--sidebar-accent-foreground": "var(--foreground)",
              "--sidebar-accent": "var(--muted)",
              "--sidebar-border": "var(--border)",
              color: "var(--foreground)",
            } as CSSProperties)
          : undefined
      }
    >
      <Link
        href="/floor-staff"
        onClick={onNavigate}
        aria-label={`${floorStaffHeaderPreview.restaurantName} floor service`}
        className={`flex flex-wrap items-center gap-3 rounded-full p-1 outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring ${mobile ? "pr-12" : ""}`}
      >
        <span
          aria-hidden="true"
          className="grid size-11 shrink-0 place-items-center rounded-full bg-sidebar-accent text-sidebar-accent-foreground"
        >
          <IconToolsKitchen className="size-5" stroke={1.75} />
        </span>
        <div className="min-w-0 flex-[1_1_8rem]">
          <p className="text-base font-bold wrap-anywhere">
            {floorStaffHeaderPreview.restaurantName}
          </p>
          <p className="mt-1 text-body-small text-sidebar-foreground/70">Floor service</p>
        </div>
      </Link>

      <div
        className="rounded-md border border-border px-4 py-3"
        style={{
          backgroundColor: "color-mix(in oklch, var(--md-sys-color-primary) 10%, var(--card))",
        }}
      >
        <p className="flex items-center gap-2 text-sm font-semibold">
          <IconMapPin aria-hidden="true" className="size-4" />
          {floorStaffHeaderPreview.floorName}
        </p>
        <p className="mt-1 text-body-small text-sidebar-foreground/70">
          Design preview · sample data
        </p>
      </div>

      <nav aria-label="Floor service" className="flex-1">
        <Tabs orientation="vertical" value={activeHref}>
          <TabsList role="presentation" aria-orientation={undefined} activateOnFocus={false}>
            {floorStaffNavigation.map((item) => {
              const href = `/floor-staff${item.segment ? `/${item.segment}` : ""}`;
              const active = item.segment
                ? pathname === href || pathname.startsWith(`${href}/`)
                : pathname === href;
              const Icon = navigationIcons[item.icon];
              const countKey = "count" in item ? item.count : undefined;
              const count = countKey ? counts[countKey] : undefined;
              return (
                <TabsTrigger
                  key={href}
                  value={href}
                  render={<Link href={href} />}
                  nativeButton={false}
                  role="link"
                  aria-selected={undefined}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                >
                  <Icon aria-hidden="true" className="size-5 shrink-0" stroke={1.75} />
                  <span className="min-w-0 flex-1 wrap-anywhere">{item.label}</span>
                  <FloorActivityBadge group={item.segment || "dashboard"}></FloorActivityBadge>
                  {count !== undefined ? (
                    <>
                      <Badge
                        aria-hidden="true"
                        variant={((value: string) =>
                          value === "success" ||
                          value === "info" ||
                          value === "vegetarian" ||
                          value === "mild"
                            ? "secondary"
                            : value === "warning" || value === "medium"
                              ? "tertiary"
                              : value === "hot" || value === "nonVegetarian"
                                ? "destructive"
                                : value === "neutral"
                                  ? "outline"
                                  : "default")(
                          countKey === "readyCount"
                            ? "success"
                            : countKey === "requestCount"
                              ? "warning"
                              : "info",
                        )}
                      >
                        <SlidingNumber value={count} />
                      </Badge>
                      <span className="sr-only">
                        {count}{" "}
                        {countKey === "readyCount"
                          ? "orders ready"
                          : countKey === "requestCount"
                            ? "open requests"
                            : "bills waiting"}
                      </span>
                    </>
                  ) : null}
                </TabsTrigger>
              );
            })}
          </TabsList>
        </Tabs>
      </nav>

      <RolePanelLinks memberId="riya-floor" current="floor" onNavigate={onNavigate} />

      <div className="flex items-center gap-3 border-t border-sidebar-border px-1 pt-4">
        <span
          aria-hidden="true"
          className="grid size-11 shrink-0 place-items-center rounded-full bg-sidebar-accent text-sm font-semibold"
        >
          FA
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold">Floor staff</p>
          <p className="mt-1 text-body-small text-sidebar-foreground/70">
            {floorStaffHeaderPreview.floorName} · Service team
          </p>
        </div>
      </div>
    </div>
  );
}

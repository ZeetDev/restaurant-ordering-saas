"use client";

import {
  IconAdjustments,
  IconChefHat,
  IconChevronRight,
  IconClipboardList,
  IconLayoutGrid,
  IconLayoutKanban,
  IconListCheck,
  IconLock,
} from "@tabler/icons-react";
import { Button } from "@workspace/ui/components/button";
import { Tabs, TabsList, TabsTrigger } from "@workspace/ui/components/tabs";
import type { CSSProperties } from "react";

import { DedicatedWorkspaceLink as Link } from "@/components/service/dedicated-workspace-link";
import { RolePanelLinks } from "@/components/service/role-panel-links";

import { getKitchenPage, kitchenNavigation, kitchenStationPreview } from "@/data/static/kitchen";

import { KitchenActivityBadge } from "./kitchen-activity";
import { useKitchenPreview } from "./kitchen-preview-provider";

const icons = {
  queue: IconLayoutKanban,
  order: IconClipboardList,
  availability: IconListCheck,
  settings: IconAdjustments,
};

export function KitchenSidebar({
  pathname,
  soundEnabled,
  onLock,
  mobile = false,
  onNavigate,
}: {
  pathname: string;
  soundEnabled: boolean;
  onLock: () => void;
  mobile?: boolean;
  onNavigate?: () => void;
}) {
  const page = getKitchenPage(pathname);
  const station = kitchenStationPreview;
  const { disconnected, orderingPaused } = useKitchenPreview();

  return (
    <div className="flex min-h-full flex-col gap-6 p-4 pt-[calc(1.5rem+env(safe-area-inset-top))] pb-[calc(1rem+env(safe-area-inset-bottom))]">
      <Link
        href="/kitchen"
        onClick={onNavigate}
        aria-label={`${station.restaurantName} kitchen workspace`}
        className={`flex min-h-12 items-center gap-3 rounded-control p-1 outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring ${mobile ? "pr-11" : ""}`}
      >
        <span
          aria-hidden="true"
          className="grid size-11 shrink-0 place-items-center rounded-full bg-sidebar-primary text-sidebar-primary-foreground"
        >
          <IconChefHat className="size-6" stroke={1.75} />
        </span>
        <span className="min-w-0">
          <span className="block text-base font-bold wrap-anywhere">{station.restaurantName}</span>
          <span className="mt-1 block text-caption text-sidebar-foreground/75">
            Kitchen workspace
          </span>
        </span>
      </Link>

      <div className="rounded-card border border-sidebar-border bg-sidebar-accent/50 px-4 py-3">
        <p className="text-sm font-semibold">{station.stationName}</p>
        <p className="mt-1 text-caption text-sidebar-foreground/75">{station.outletName}</p>
        <p className="mt-2 text-caption text-sidebar-foreground/75">
          {disconnected ? "Offline preview" : "Preview station"} · Sound{" "}
          {soundEnabled ? "on" : "off"}
        </p>
        {orderingPaused && (
          <p className="mt-2 text-caption font-semibold text-sidebar-foreground">
            New food ordering paused
          </p>
        )}
      </div>

      <nav aria-label="Kitchen navigation" className="flex-1">
        <Tabs orientation="vertical" value={page.href} className="w-full">
          <TabsList
            role="presentation"
            aria-orientation={undefined}
            activateOnFocus={false}
            className="w-full"
            style={
              {
                width: "100%",
                gap: "0.5rem",
                padding: 0,
                borderRadius: 0,
                overflow: "visible",
                "--tabs-bar-bg": "transparent",
                "--tabs-pill-bg": "var(--sidebar-accent)",
                "--tabs-text-muted":
                  "color-mix(in srgb, var(--sidebar-foreground) 80%, transparent)",
                "--tabs-text-active": "var(--sidebar-accent-foreground)",
                "--foreground": "var(--sidebar-foreground)",
              } as CSSProperties
            }
          >
            {kitchenNavigation.map((item) => {
              const active = page === item;
              const Icon = icons[item.icon];

              return (
                <TabsTrigger
                  key={item.href}
                  value={item.href}
                  render={<Link href={item.href} />}
                  nativeButton={false}
                  role="link"
                  aria-selected={undefined}
                  aria-current={active ? "page" : undefined}
                  onClick={onNavigate}
                  className="w-full focus-visible:ring-sidebar-ring"
                  style={{
                    justifyContent: "flex-start",
                    gap: "0.75rem",
                    padding: "0.75rem",
                    whiteSpace: "normal",
                    color: active ? "var(--sidebar-accent-foreground)" : undefined,
                    backgroundColor: active ? "var(--sidebar-accent)" : undefined,
                    fontWeight: active ? 600 : 400,
                  }}
                >
                  <Icon aria-hidden="true" className="size-5 shrink-0" stroke={1.75} />
                  <span className="min-w-0 flex-1 wrap-anywhere">{item.label}</span>
                  {item.icon === "queue" && <KitchenActivityBadge />}
                  {item.icon === "availability" && (
                    <KitchenActivityBadge group="availability" resource="menu" />
                  )}
                  {item.icon === "settings" && <KitchenActivityBadge group="settings" />}
                </TabsTrigger>
              );
            })}
          </TabsList>
        </Tabs>
      </nav>

      <RolePanelLinks memberId="kiran-kitchen" current="kitchen" onNavigate={onNavigate} />

      <div className="space-y-3 border-t border-sidebar-border pt-4">
        <Link
          href="/kitchen/design-states"
          onClick={onNavigate}
          aria-current={pathname.startsWith("/kitchen/design-states") ? "page" : undefined}
          className="flex min-h-(--height-md) items-center gap-3 rounded-control px-4 text-sm outline-none hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-sidebar-ring"
        >
          <IconLayoutGrid aria-hidden="true" className="size-5" />
          Preview screens
        </Link>
        <Button
          variant="ghost"
          className="w-full justify-start text-sidebar-foreground hover:bg-sidebar-accent"
          onClick={onLock}
        >
          <IconLock aria-hidden="true" className="size-5" stroke={1.75} />
          Lock station
        </Button>
        <Link
          href="/kitchen/settings"
          onClick={onNavigate}
          aria-label={`Kitchen settings for ${station.stationName}`}
          className="flex min-h-(--height-md) items-center gap-3 rounded-control p-2 outline-none hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-sidebar-ring"
        >
          <span
            aria-hidden="true"
            className="grid size-11 shrink-0 place-items-center rounded-full bg-sidebar-accent text-sm font-semibold"
          >
            {station.initials}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold">{station.stationName}</span>
            <span className="mt-1 block text-caption text-sidebar-foreground/75">
              Orders-only role
            </span>
          </span>
          <IconChevronRight aria-hidden="true" className="size-4 shrink-0" />
        </Link>
      </div>
    </div>
  );
}

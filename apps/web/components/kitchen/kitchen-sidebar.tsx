"use client";

// @icons assignment checklist tune view_kanban
import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Tabs, TabsList, TabsTrigger } from "@workspace/ui/components/m3e/tabs";

import { DedicatedWorkspaceLink as Link } from "@/components/service/dedicated-workspace-link";
import { RolePanelLinks } from "@/components/service/role-panel-links";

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
        className={`flex min-h-12 items-center gap-3 rounded-full p-1 outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring ${mobile ? "pr-11" : ""}`}
      >
        <span
          aria-hidden="true"
          className="grid size-11 shrink-0 place-items-center rounded-full bg-sidebar-primary text-sidebar-primary-foreground"
        >
          <Icon name="chef_hat" className="size-6" />
        </span>
        <span className="min-w-0">
          <span className="block text-base font-bold wrap-anywhere">{station.restaurantName}</span>
          <span className="mt-1 block text-body-small text-sidebar-foreground/75">
            Kitchen workspace
          </span>
        </span>
      </Link>

      <RolePanelLinks memberId="kiran-kitchen" current="kitchen" onNavigate={onNavigate} />

      <div className="rounded-md border border-sidebar-border bg-sidebar-accent/50 px-4 py-3">
        <p className="text-sm font-semibold">{station.stationName}</p>
        <p className="mt-1 text-body-small text-sidebar-foreground/75">{station.outletName}</p>
        <p className="mt-2 text-body-small text-sidebar-foreground/75">
          {disconnected ? "Offline preview" : "Preview station"} · Sound{" "}
          {soundEnabled ? "on" : "off"}
        </p>
        {orderingPaused && (
          <p className="mt-2 text-body-small font-semibold text-sidebar-foreground">
            New food ordering paused
          </p>
        )}
      </div>

      <nav aria-label="Kitchen navigation" className="flex-1">
        <Tabs orientation="vertical" value={page.href}>
          <TabsList role="presentation" aria-orientation={undefined} activateOnFocus={false}>
            {kitchenNavigation.map((item) => {
              const active = page === item;
              const iconName = icons[item.icon];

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
                >
                  <Icon name={iconName} aria-hidden="true" className="size-5 shrink-0" />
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

      <div className="space-y-3 border-t border-sidebar-border pt-4">
        <Link
          href="/kitchen/design-states"
          onClick={onNavigate}
          aria-current={pathname.startsWith("/kitchen/design-states") ? "page" : undefined}
          className="flex min-h-10 items-center gap-3 rounded-full px-4 text-sm outline-none hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-sidebar-ring"
        >
          <Icon name="grid_view" aria-hidden="true" className="size-5" />
          Preview screens
        </Link>
        <Button onClick={onLock} variant={"ghost"}>
          <Icon name="lock" aria-hidden="true" className="size-5" />
          Lock station
        </Button>
        <Link
          href="/kitchen/settings"
          onClick={onNavigate}
          aria-label={`Kitchen settings for ${station.stationName}`}
          className="flex min-h-10 items-center gap-3 rounded-full p-2 outline-none hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-sidebar-ring"
        >
          <span
            aria-hidden="true"
            className="grid size-11 shrink-0 place-items-center rounded-full bg-sidebar-accent text-sm font-semibold"
          >
            {station.initials}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold">{station.stationName}</span>
            <span className="mt-1 block text-body-small text-sidebar-foreground/75">
              Orders-only role
            </span>
          </span>
          <Icon name="chevron_right" aria-hidden="true" className="size-4 shrink-0" />
        </Link>
      </div>
    </div>
  );
}

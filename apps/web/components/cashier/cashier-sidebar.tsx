"use client";

import {
  IconAdjustments,
  IconCashBanknote,
  IconChevronRight,
  IconHistory,
  IconLayoutDashboard,
  IconMapPin,
  IconReceipt,
  IconTicket,
  IconToolsKitchen,
} from "@tabler/icons-react";
import { Badge } from "@workspace/ui/components/badge";
import { SlidingNumber } from "@workspace/ui/components/sliding-number";
import { Tabs, TabsList, TabsTrigger } from "@workspace/ui/components/tabs";
import type { CSSProperties } from "react";

import { DedicatedWorkspaceLink as Link } from "@/components/service/dedicated-workspace-link";
import { RolePanelLinks } from "@/components/service/role-panel-links";

import {
  cashierHref,
  cashierNavigation,
  cashierStationPreview,
  getCashierPage,
} from "@/data/static/cashier";

import { CashierActivityBadge } from "./cashier-activity";
import { useCashierPreview } from "./cashier-preview-provider";

const icons = {
  dashboard: IconLayoutDashboard,
  bills: IconReceipt,
  tokens: IconTicket,
  unpaid: IconCashBanknote,
  history: IconHistory,
  settings: IconAdjustments,
};

export function CashierSidebar({
  pathname,
  mobile = false,
  onNavigate,
}: {
  pathname: string;
  mobile?: boolean;
  onNavigate?: () => void;
}) {
  const activePage = getCashierPage(pathname);
  const station = cashierStationPreview;
  const { billCount, tokenCount } = useCashierPreview();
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
        href="/cashier"
        onClick={onNavigate}
        className={`flex min-h-12 items-center gap-3 rounded-control p-1 outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring ${mobile ? "pr-11" : ""}`}
      >
        <span
          aria-hidden="true"
          className="grid size-11 shrink-0 place-items-center rounded-full bg-sidebar-accent text-sidebar-accent-foreground"
        >
          <IconToolsKitchen className="size-5" stroke={1.75} />
        </span>
        <span className="min-w-0">
          <span className="block text-base font-bold wrap-anywhere">{station.restaurantName}</span>
          <span className="mt-1 block text-caption text-sidebar-foreground/70">
            Cashier & payments
          </span>
        </span>
      </Link>

      <div
        className="rounded-card border border-border px-4 py-3"
        style={{
          backgroundColor: "color-mix(in oklch, var(--restaurant-color-primary) 10%, var(--card))",
        }}
      >
        <p className="flex items-center gap-2 text-sm font-semibold">
          <IconMapPin aria-hidden="true" className="size-4" />
          {station.counterName}
        </p>
        <p className="mt-1 text-caption text-sidebar-foreground/70">
          {station.outletName} · Design preview
        </p>
      </div>

      <nav aria-label="Cashier navigation" className="flex-1">
        <Tabs
          orientation="vertical"
          value={cashierHref(activePage?.segment ?? "")}
          className="w-full"
        >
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
            {cashierNavigation.map((item) => {
              const active = item === activePage;
              const Icon = icons[item.icon];
              const count =
                "count" in item
                  ? item.count === "billRequests"
                    ? billCount
                    : tokenCount
                  : undefined;
              return (
                <TabsTrigger
                  key={item.segment}
                  value={cashierHref(item.segment)}
                  render={<Link href={cashierHref(item.segment)} />}
                  nativeButton={false}
                  role="link"
                  aria-selected={undefined}
                  aria-current={active ? "page" : undefined}
                  onClick={onNavigate}
                  className="w-full gap-3 focus-visible:ring-sidebar-ring"
                  style={{
                    justifyContent: "flex-start",
                    gap: "0.75rem",
                    padding: "0.625rem 0.75rem",
                    whiteSpace: "normal",
                    color: active ? "var(--sidebar-accent-foreground)" : undefined,
                    backgroundColor: active ? "var(--sidebar-accent)" : undefined,
                    fontWeight: active ? 600 : 400,
                  }}
                >
                  <Icon aria-hidden="true" className="size-5 shrink-0" stroke={1.75} />
                  <span className="min-w-0 flex-1 wrap-anywhere">{item.label}</span>
                  <CashierActivityBadge group={item.segment || "dashboard"} />
                  {count !== undefined && (
                    <>
                      <Badge
                        variant={item.icon === "bills" ? "info" : "warning"}
                        aria-hidden="true"
                        className="min-w-6 px-1.5"
                      >
                        <SlidingNumber value={count} />
                      </Badge>
                      <span className="sr-only">
                        {count} {item.icon === "bills" ? "bills waiting" : "tokens waiting"}
                      </span>
                    </>
                  )}
                </TabsTrigger>
              );
            })}
          </TabsList>
        </Tabs>
      </nav>

      <RolePanelLinks memberId="nikhil-cashier" current="cashier" onNavigate={onNavigate} />

      <div className="border-t border-sidebar-border pt-4">
        <Link
          href="/cashier/settings"
          onClick={onNavigate}
          aria-label={`Cashier settings for ${station.cashierName}`}
          className="flex min-h-(--height-md) items-center gap-3 rounded-control p-2 outline-none hover:bg-sidebar-accent/60 focus-visible:ring-2 focus-visible:ring-sidebar-ring"
        >
          <span
            aria-hidden="true"
            className="grid size-11 shrink-0 place-items-center rounded-full bg-sidebar-accent text-sm font-semibold"
          >
            {station.initials}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold wrap-anywhere">{station.cashierName}</span>
            <span className="mt-1 block text-caption text-sidebar-foreground/70">
              Cashier · {station.counterName}
            </span>
          </span>
          <IconChevronRight aria-hidden="true" className="size-4 shrink-0" />
        </Link>
        <p className="mt-3 px-2 text-caption text-sidebar-foreground/70">
          Sample shift · Started {station.shiftStarted}
        </p>
      </div>
    </div>
  );
}

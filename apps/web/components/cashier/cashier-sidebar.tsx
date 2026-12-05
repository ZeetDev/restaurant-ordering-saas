"use client";

// @icons dashboard receipt_long confirmation_number payments history tune

import { StaffSidebar } from "@/components/layout/staff-sidebar";

import {
  cashierHref,
  cashierNavigation,
  cashierStationPreview,
  getCashierPage,
} from "@/data/static/cashier";

import { CashierActivityBadge } from "./cashier-activity";
import { useCashierPreview } from "./cashier-preview-provider";

const icons = {
  dashboard: "dashboard",
  bills: "receipt_long",
  tokens: "confirmation_number",
  unpaid: "payments",
  history: "history",
  settings: "tune",
};
export function CashierSidebar({ pathname }: { pathname: string }) {
  const { billCount, tokenCount } = useCashierPreview();
  const current = getCashierPage(pathname);
  const entries = cashierNavigation.map((item) => ({
    href: cashierHref(item.segment),
    label: item.label,
    icon: icons[item.icon],
    active: item === current,
    activity: <CashierActivityBadge group={item.segment || "dashboard"} />,
    compactActivity: <CashierActivityBadge group={item.segment || "dashboard"} compact />,
    count: "count" in item ? (item.count === "billRequests" ? billCount : tokenCount) : undefined,
    countLabel: item.icon === "bills" ? "bills waiting" : "tokens waiting",
  }));
  return (
    <StaffSidebar
      panel="cashier"
      memberId="nikhil-cashier"
      context={cashierStationPreview.counterName}
      items={entries.filter((item) => item.href !== "/cashier/settings")}
      utilities={entries.filter((item) => item.href === "/cashier/settings")}
    />
  );
}

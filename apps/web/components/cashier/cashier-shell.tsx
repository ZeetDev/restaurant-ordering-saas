"use client";

import { type ReactNode } from "react";
import { usePathname } from "next/navigation";

import {
  CashierActivityBadge,
  CashierActivityProvider,
} from "@/components/cashier/cashier-activity";
import { CashierFooter } from "@/components/cashier/cashier-footer";
import {
  CashierPreviewProvider,
  useCashierPreview,
} from "@/components/cashier/cashier-preview-provider";
import { CashierSessionScreen } from "@/components/cashier/cashier-settings";
import { CashierSidebar } from "@/components/cashier/cashier-sidebar";
import { StaffAppShell } from "@/components/layout/app-shell";
import { RestaurantRoleAlerts } from "@/components/restaurant-role-alerts";
import { useDedicatedActor } from "@/components/service/dedicated-workspace-boundary";

import { cashierHref, cashierNavigation, getCashierPage } from "@/data/static/cashier";

export function CashierShell({ children }: { children: ReactNode }) {
  const actorId = useDedicatedActor();
  return (
    <CashierPreviewProvider actorId={actorId}>
      <CashierActivityProvider>
        <CashierShellContent>{children}</CashierShellContent>
      </CashierActivityProvider>
    </CashierPreviewProvider>
  );
}

function CashierShellContent({ children }: { children: ReactNode }) {
  const { session, preferences, billCount, tokenCount } = useCashierPreview();
  const pathname = usePathname();
  const page = getCashierPage(pathname) ?? cashierNavigation[0];

  return (
    <>
      <div hidden={session !== "active"} inert={session !== "active"} className="min-w-0 flex-1">
        <>
          <a
            href="#cashier-content"
            className="sr-only fixed top-3 left-3 z-50 rounded-full bg-primary px-5 py-3 text-primary-foreground focus:not-sr-only"
          >
            Skip to content
          </a>
          <StaffAppShell
            active={session === "active"}
            sidebar={<CashierSidebar pathname={pathname} />}
            header={{
              title: page.label,
              navigationActivity: <CashierActivityBadge compact />,
              shortcuts: [
                {
                  href: cashierHref("bill-requests"),
                  icon: "receipt_long",
                  count: billCount,
                  label: billCount === 1 ? "bill request" : "bill requests",
                  activity: <CashierActivityBadge group="bill-requests" />,
                  current: page.segment === "bill-requests",
                },
                {
                  href: cashierHref("counter-tokens"),
                  icon: "confirmation_number",
                  count: tokenCount,
                  label: tokenCount === 1 ? "token" : "tokens",
                  activity: <CashierActivityBadge group="counter-tokens" />,
                  current: page.segment === "counter-tokens",
                },
              ],
            }}
            footer={<CashierFooter />}
          >
            <div id="cashier-content" tabIndex={-1} className="outline-none">
              <RestaurantRoleAlerts
                role="cashier"
                active={session === "active"}
                soundEnabled={preferences.soundAlerts}
                bannersEnabled={preferences.desktopAlerts}
              />
              {children}
            </div>
          </StaffAppShell>
        </>
      </div>
      {session !== "active" && <CashierSessionScreen />}
    </>
  );
}

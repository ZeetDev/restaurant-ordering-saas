import type { PreviewAuthLink } from "../../lib/auth-preview";
import type { CashierBillSettlement, CashierPaymentDraft } from "../../lib/cashier-bills";
import type { TokenDraft, TokenResult } from "../../lib/cashier-counter-tokens";
import type { Checkout } from "../../lib/customer-checkout";
import type { ManualOrderDraft } from "../../lib/floor-manual-order";
import type { ManualSetup } from "../../lib/manual-setup-preview";
import type { OnboardingBusinessDetails } from "../../lib/onboarding-business-details";
// @ts-expect-error Native Node tests load TypeScript source directly.
import { initialRestaurantMenu } from "../../lib/restaurant-kitchen.ts";

// @ts-expect-error Native Node tests load TypeScript source directly.
import { adminConfigurationSeed } from "./admin-configuration.ts";
import type { AdminMenuDraftRecord } from "./admin-menu";
// @ts-expect-error Native Node tests load TypeScript source directly.
import { adminBillingSeed } from "./admin-records.ts";
// @ts-expect-error Native Node tests load TypeScript source directly.
import { adminOptionSeed } from "./admin-setup.ts";
// @ts-expect-error Native Node tests load TypeScript source directly.
import { adminStaffSeed } from "./admin-staff.ts";
// @ts-expect-error Native Node tests load TypeScript source directly.
import { cashierTokenFixtures } from "./cashier-counter-tokens.ts";
// @ts-expect-error Native Node tests load TypeScript source directly.
import { cashierDefaultPreferences } from "./cashier-settings.ts";
import type { FloorOrder, FloorRequest, FloorTable } from "./floor-staff-dashboard";
// @ts-expect-error Native Node tests load TypeScript source directly.
import * as floor from "./floor-staff-dashboard.ts";
// @ts-expect-error Native Node tests load TypeScript source directly.
import { floorHistoryRecords } from "./floor-staff-history.ts";
import type { FloorRequestDraft } from "./floor-staff-requests";

export const previewRestaurant = { id: "spice-garden", name: "Spice Garden", table: 7 } as const;
export const previewTimestamp = Date.parse("2026-10-18T12:24:00+05:30");

/** One canonical snapshot for all four roles. No live restaurant data. */
export function restaurantPreviewSeed() {
  const tables = structuredClone(floor.floorDashboardTables);
  // The sample Table 4 has already been handed off; Table 8 still awaits floor review.
  tables.find((table) => table.number === 4)!.bill = "settling";
  const tokens = structuredClone(cashierTokenFixtures).map((token) => {
    let table = tables.find((entry) => entry.number === token.table);
    if (!table) {
      table = {
        number: token.table,
        seats: 4,
        guests: 2,
        minutes: 0,
        visitId: `V-DEMO-${token.table}`,
        bill: "open",
        note: "",
      };
      tables.push(table);
    }
    if (!table.visitId) Object.assign(table, { visitId: `V-DEMO-${token.table}`, guests: 2 });
    return { ...token, visit: table.visitId! };
  });
  return {
    epoch: 0,
    localOnboarding: {} as { details?: OnboardingBusinessDetails; setup?: ManualSetup },
    menu: initialRestaurantMenu(),
    menuDrafts: {} as Record<string, AdminMenuDraftRecord>,
    optionGroups: structuredClone(adminOptionSeed),
    staff: structuredClone(adminStaffSeed),
    authLinks: {} as Record<string, PreviewAuthLink>,
    billingDraft: { revision: 0, settings: structuredClone(adminBillingSeed) },
    visitPaymentMethods: Object.fromEntries(
      tables
        .filter((table) => table.visitId)
        .map((table) => [table.visitId!, structuredClone(adminBillingSeed.guestMethods)]),
    ),
    devices: {} as Record<
      string,
      {
        id: string;
        label: string;
        role: "kitchen" | "floor" | "cashier";
        browser: string;
        permission: string;
        soundConfirmed: boolean;
        reconnectAt: string;
        checkedAt: string;
        revision: number;
      }
    >,
    qrEvidence: {} as Record<
      number,
      { setupRevision: number; downloaded: boolean; printed: boolean }
    >,
    adminSetupDrafts: adminConfigurationSeed(),
    adminSetupReviews: {} as Record<string, string>,
    adminPreviewReview: "",
    adminPreviewReviewRevision: 0,
    removedTables: {} as Record<number, FloorTable>,
    orderingPaused: false,
    orderingRevision: 0,
    tables,
    orders: structuredClone(floor.floorDashboardOrders).map((order) => ({
      ...order,
      visitId: tables.find((table) => table.number === order.table)!.visitId!,
    })) as FloorOrder[],
    requests: structuredClone(floor.floorDashboardRequests).map((request) => ({
      ...request,
      visitId: tables.find((table) => table.number === request.table)!.visitId!,
    })) as FloorRequest[],
    history: structuredClone(floorHistoryRecords),
    closedVisits: {} as Record<string, FloorTable>,
    pendingCheckouts: {} as Record<string, string>,
    pendingCheckoutDetails: {} as Record<string, Checkout>,
    canceledCheckouts: {} as Record<string, string>,
    tokens,
    floorDrafts: {
      requestDrafts: {} as Record<string, FloorRequestDraft>,
      noteDrafts: {} as Record<number, string>,
      manualOrderTable: null as number | null,
      manualOrderDrafts: {} as Record<string, ManualOrderDraft>,
    },
    cashier: {
      startedVisits: [] as string[],
      preferences: { ...cashierDefaultPreferences },
      session: "active" as "active" | "locked" | "ended",
      lastPaymentMethod: "Cash" as CashierPaymentDraft["method"],
      receiptPrints: {} as Record<string, { copies: string; paperWidth: string }>,
      settlements: {} as Record<string, CashierBillSettlement>,
      drafts: {} as Record<string, CashierPaymentDraft>,
      revisions: {} as Record<string, number>,
      tokenDrafts: {} as Record<string, TokenDraft>,
      tokenResults: {} as Record<string, TokenResult>,
      tokenCancellations: {} as Record<string, { reason: string }>,
    },
  };
}

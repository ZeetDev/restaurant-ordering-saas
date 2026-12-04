import type { AdminSetupCommand } from "../data/static/admin-configuration";
import type { AdminMenuDraft } from "../data/static/admin-menu";
import type { AdminBillingSettings } from "../data/static/admin-records";
import type { AdminOptionGroup } from "../data/static/admin-setup";
import type { AdminStaffDraft } from "../data/static/admin-staff";
import type { CashierRequestedBill } from "../data/static/cashier-bill-requests";
import type { FloorOrder, FloorRequest, FloorTable } from "../data/static/floor-staff-dashboard";
import type { FloorHistoryRecord } from "../data/static/floor-staff-history";
import type { KitchenStatus } from "../data/static/kitchen-queue";
// @ts-expect-error Native Node tests load TypeScript source directly.
import * as fixture from "../data/static/restaurant-preview.ts";

// @ts-expect-error Native Node tests load TypeScript source directly.
import * as access from "./admin-access.ts";
// @ts-expect-error Native Node tests load TypeScript source directly.
import * as configuration from "./admin-configuration.ts";
// @ts-expect-error Native Node tests load TypeScript source directly.
import { publishAdminMenuItem } from "./admin-menu.ts";
// @ts-expect-error Native Node tests load TypeScript source directly.
import { validateBillingSettings } from "./admin-records.ts";
// @ts-expect-error Native Node tests load TypeScript source directly.
import { validateOptionGroups, validateTableSetup } from "./admin-setup.ts";
import type { PreviewAuthLink } from "./auth-preview";
// @ts-expect-error Native Node tests load TypeScript source directly.
import { completeAuthLink, generateAuthLink, revokeAuthLink } from "./auth-preview.ts";
import type { CashierBillSettlement } from "./cashier-bills";
// @ts-expect-error Native Node tests load TypeScript source directly.
import { tokenBill, validateToken } from "./cashier-counter-tokens.ts";
// @ts-expect-error Native Node tests load TypeScript source directly.
import { cashierPreparationNotes } from "./cashier-receipts.ts";
import type { Checkout, CustomerOrder } from "./customer-checkout";
import type { CustomerServiceRequest } from "./customer-visit";
// @ts-expect-error Native Node tests load TypeScript source directly.
import { billHandoffIssue } from "./floor-bill-handoff.ts";
// @ts-expect-error Native Node tests load TypeScript source directly.
import { changeKitchenAvailability } from "./kitchen-menu.ts";
// @ts-expect-error Native Node tests load TypeScript source directly.
import { transitionKitchenTicket } from "./kitchen-queue.ts";
// @ts-expect-error Native Node tests load TypeScript source directly.
import { resolveMenuItem } from "./menu-options.ts";
// @ts-expect-error Native Node tests load TypeScript source directly.
import { orderPricing } from "./order-pricing.ts";
// @ts-expect-error Native Node tests load TypeScript source directly.
import * as kitchen from "./restaurant-kitchen.ts";
// @ts-expect-error Native Node tests load TypeScript source directly.
import { restaurantPhoneNumber } from "./restaurant-phone.ts";

const { restaurantPreviewSeed, previewTimestamp } = fixture;
const {
  effectiveStaffPanels,
  effectiveStaffResponsibilities,
  saveStaffMember,
  tableRemovalIssue,
  validateTableDetails,
} = access;
const { validateAdminConfiguration, adminReviewSteps, adminReviewSignature } = configuration;
const { initialRestaurantMenu, previewCounterTokens, previewKitchenTickets } = kitchen;
export type RestaurantPreviewState = ReturnType<typeof restaurantPreviewSeed>;
export type CashierPreviewState = RestaurantPreviewState["cashier"];

export function previewCustomerRequest(
  state: RestaurantPreviewState,
  request: CustomerServiceRequest | undefined,
) {
  if (!request) return undefined;
  const current = state.requests.find((entry) => entry.id === request.id);
  return { ...request, completed: current?.completed ?? false, revision: current?.revision ?? 0 };
}

export function previewPendingCheckout(state: RestaurantPreviewState, visitId: string) {
  return Object.values(state.pendingCheckoutDetails).find((entry) => entry.visitId === visitId);
}
type Rows = {
  tables: FloorTable;
  orders: FloorOrder;
  requests: FloorRequest;
  history: FloorHistoryRecord;
};
export type PreviewCommand =
  | {
      type: "localOnboardingDetails";
      details: NonNullable<RestaurantPreviewState["localOnboarding"]["details"]>;
    }
  | {
      type: "localOnboardingSetup";
      setup: NonNullable<RestaurantPreviewState["localOnboarding"]["setup"]>;
      publishTeam?: boolean;
    }
  | { type: "visitNote"; visitId: string; expectedRevision: number; note: string }
  | {
      type: "adminDevice";
      device: RestaurantPreviewState["devices"][string];
      expectedRevision: number;
    }
  | { type: "adminDeviceRemove"; id: string; expectedRevision: number }
  | {
      type: "adminQrEvidence";
      number: number;
      setupRevision: number;
      downloaded?: boolean;
      printed?: boolean;
    }
  | AdminSetupCommand
  | { type: "adminSetupReview"; id: string; expectedRevision: string; checked: boolean }
  | { type: "adminPreviewReview"; expectedSignature: string }
  | { type: "rows"; field: keyof Rows; rows: { key: string | number; changes: object }[] }
  | {
      type: "cashier";
      patch: Partial<CashierPreviewState>;
      expectedSettlements?: Record<string, CashierBillSettlement | null>;
    }
  | { type: "floorDrafts"; patch: Partial<RestaurantPreviewState["floorDrafts"]> }
  | { type: "order"; order: CustomerOrder }
  | { type: "token"; checkout: Checkout; tokenId: string }
  | { type: "cancelToken"; tokenId: string; reason: string }
  | { type: "request"; request: FloorRequest }
  | { type: "requestBill"; visitId: string }
  | {
      type: "cancelBill";
      visitId: string;
      expectedStatus: "requested" | "settling";
      expectedRevision: number;
    }
  | { type: "closeEmptyVisit"; visitId: string }
  | { type: "checkoutPending"; checkoutId: string; visitId: string; checkout?: Checkout }
  | { type: "checkoutPayment"; checkoutId: string; visitId: string; paymentStatus: "paid" }
  | {
      type: "resolveAbandonedCheckout";
      checkoutId: string;
      visitId: string;
      noPaymentReceived: boolean;
    }
  | { type: "kitchenTicket"; id: string; status: KitchenStatus; reason?: string }
  | { type: "delivery"; id: string; from: "Ready" | "Picked up"; at: number }
  | { type: "availability"; ids: readonly string[]; available: boolean }
  | {
      type: "adminMenuSave";
      draft: AdminMenuDraft;
      publish: boolean;
      expectedRevision: number;
      expectedDraftRevision: number;
    }
  | { type: "adminAvailability"; id: string; available: boolean; expectedRevision: number }
  | { type: "reorderMenu"; ids: readonly string[]; category: string }
  | { type: "adminMenuDiscardDraft"; id: string; expectedDraftRevision: number }
  | { type: "resetMenu" }
  | {
      type: "adminOptions";
      itemId: string;
      groups: AdminOptionGroup[];
      expectedRevision: number;
      requiresSelection?: boolean;
    }
  | {
      type: "adminImport";
      rows: { draft: AdminMenuDraft; expectedRevision: number; expectedDraftRevision: number }[];
    }
  | {
      type: "adminTable";
      number: number;
      seats: number;
      area: string;
      name?: string;
      internalLabel?: string;
      enabled?: boolean;
      create: boolean;
      expectedRevision: number;
    }
  | { type: "adminTableRemove"; number: number; expectedRevision: number }
  | { type: "adminTableRestore"; number: number; expectedRevision: number }
  | { type: "adminStaffSave"; draft: AdminStaffDraft; expectedRevision: number }
  | { type: "adminStaffSetup"; id: string; expectedRevision: number }
  | {
      type: "authLinkGenerate";
      id: string;
      token: string;
      kind: PreviewAuthLink["kind"];
      expectedRevision: number;
      at: number;
    }
  | { type: "authLinkRevoke"; id: string; token: string; expectedRevision: number }
  | { type: "authLinkComplete"; token: string; kind: PreviewAuthLink["kind"]; at: number }
  | { type: "adminBillingDraft"; settings: AdminBillingSettings; expectedRevision: number }
  | { type: "ordering"; paused: boolean }
  | { type: "handoff"; visitId: string; at?: number }
  | { type: "startVisit"; table: number; guests: number; visitId: string }
  | { type: "reset" };

function previewRevision(value: unknown) {
  let hash = 2166136261;
  for (const character of JSON.stringify(value))
    hash = Math.imul(hash ^ character.charCodeAt(0), 16777619);
  return (hash >>> 0).toString(16);
}

export function emptyVisitClosureIssue(state: RestaurantPreviewState, visitId: string) {
  if (!state.tables.some((table) => table.visitId === visitId))
    return "This visit is no longer active.";
  if (state.orders.some((order) => order.visitId === visitId))
    return "This visit has food orders. Use the normal bill settlement and closure flow.";
  if (state.requests.some((request) => request.visitId === visitId && !request.completed))
    return "Complete the outstanding service requests before closing this visit.";
  if (Object.values(state.pendingCheckouts).includes(visitId))
    return "Resolve the unfinished customer checkout before closing this visit.";
  if (
    state.tokens.some(
      (token) => token.visit === visitId && !state.cashier.tokenCancellations[token.id],
    )
  )
    return "Resolve the counter token before closing this visit.";
  const settlement = state.cashier.settlements[`bill:${visitId}`];
  if (settlement?.payment || (settlement && settlement.status !== "unpaid"))
    return "Review the existing payment outcome before closing this visit.";
  return null;
}

export function previewBill(
  state: RestaurantPreviewState,
  table: FloorTable,
): CashierRequestedBill {
  const orders = state.orders.filter(
    (order) => order.visitId === table.visitId && !["New", "Rejected"].includes(order.status),
  );
  const items = orders.flatMap((order) =>
    order.customerOrder
      ? order.customerOrder.lines.map((line) => ({
          lineId: `${order.id}:${line.id}`,
          selectedOptions: line.selectedOptions,
          name: line.name,
          quantity: line.quantity,
          amount: line.price * line.quantity,
          instructions: line.instructions,
        }))
      : [{ name: order.items, quantity: 1, amount: order.total }],
  );
  const charges = orders.reduce(
    (sum, order) =>
      sum +
      (order.customerOrder
        ? order.customerOrder.serviceFee +
          order.customerOrder.taxes +
          (order.customerOrder.roundOff ?? 0)
        : 0),
    0,
  );
  const previousPaid = orders.reduce(
    (sum, order) => sum + (order.customerOrder?.paymentStatus === "paid" ? order.total : 0),
    0,
  );
  const preparationNotes = cashierPreparationNotes(orders);
  return {
    id: `bill:${table.visitId}`,
    revision: previewRevision([
      table.visitId,
      table.bill,
      table.note,
      items,
      charges,
      previousPaid,
      preparationNotes,
    ]),
    kind: "bill",
    billRequested: table.bill !== "open",
    table: table.number,
    visit: table.visitId!,
    orders: orders.length,
    minutes: table.billRequestedMinutes ?? 0,
    visitMinutes: table.minutes,
    note: table.note,
    items,
    charges,
    previousPaid,
    preparationNotes,
    source: "Floor staff",
    requestedAt: "12:24 PM",
    requestedBy: "Table team · Preview",
    orderIds: orders.flatMap((order) =>
      order.customerOrder ? order.customerOrder.lines.map(() => order.id) : [order.id],
    ),
  };
}

export function previewBills(state: RestaurantPreviewState) {
  return [
    ...state.tables.filter((table) => table.visitId && table.bill === "settling"),
    ...Object.values(state.closedVisits),
  ].map((table) => previewBill(state, table));
}

function requireOpenVisit(state: RestaurantPreviewState, visitId: string | undefined) {
  const table = state.tables.find((entry) => entry.visitId && entry.visitId === visitId);
  if (!table)
    throw new Error("This table visit has ended. Start a new preview visit before ordering.");
  if (table.bill === "settling")
    throw new Error("This bill is being settled. New food orders are locked.");
  return table;
}

function requireFoodSubmission(state: RestaurantPreviewState, checkout: Checkout) {
  const table = requireOpenVisit(state, checkout.visitId);
  if (table.bill !== "open")
    throw new Error(
      "The final bill was requested. New food orders are locked; your cart is preserved.",
    );
  if (state.orderingPaused)
    throw new Error("New food ordering is paused. Your selections are saved.");
  const rules = state.adminSetupDrafts.rules.value;
  if (
    checkout.billingSettings &&
    (checkout as CustomerOrder).source !== "Floor staff" &&
    !(state.visitPaymentMethods[checkout.visitId!] ?? state.billingDraft.settings.guestMethods)[
      checkout.method
    ]
  )
    throw new Error(
      "This payment choice is unavailable for this visit. Review the payment options.",
    );
  if (!rules.customerOrdering && !((checkout as CustomerOrder).source === "Floor staff"))
    throw new Error("Customer ordering is disabled. Ask your table team for help.");
  if ((checkout as CustomerOrder).source === "Floor staff" && !rules.assistedOrders)
    throw new Error("Staff-assisted ordering is disabled. Your draft is preserved.");
  const menu = kitchen.previewCustomerMenu(state);
  for (const line of checkout.lines) {
    const item = resolveMenuItem(menu, line.id);
    if (!item?.available || item.price !== line.price)
      throw new Error("A dish is sold out or its price changed. Review your cart before sending.");
  }
  if (checkout.billingSettings) {
    const current = state.billingDraft.settings;
    if (
      (["serviceFee", "taxPercent", "chargeMode", "roundOff"] as const).some(
        (key) => checkout.billingSettings![key] !== current[key],
      )
    )
      throw new Error("Bill charges changed. Review the cart to refresh your checkout.");
    const pricing = orderPricing(
      checkout.lines.reduce((sum, line) => sum + line.price * line.quantity, 0),
      current,
    );
    if (
      (["subtotal", "serviceFee", "taxes", "total"] as const).some(
        (key) => checkout[key] !== pricing[key],
      )
    )
      throw new Error("The checkout total changed. Review your cart before sending.");
  }
}

function addOrder(state: RestaurantPreviewState, order: CustomerOrder): RestaurantPreviewState {
  if (state.orders.some((entry) => entry.id === order.id || entry.id === order.orderId))
    return state;
  if (state.canceledCheckouts[order.id])
    throw new Error(
      "This checkout was canceled after staff verified no payment. Create a new checkout.",
    );
  const table = requireOpenVisit(state, order.visitId);
  // Finish already-started payments against their saved checkout, even if the
  // kitchen pauses or marks an item sold out while the payment is in progress.
  if (!state.pendingCheckouts[order.id] && !order.counterToken) requireFoodSubmission(state, order);
  const staffAccepted =
    order.source === "Floor staff" ||
    order.method === "counter" ||
    !state.adminSetupDrafts.rules.value.requireAcceptance;
  const row: FloorOrder = {
    id: order.orderId,
    visitId: order.visitId,
    table: table.number,
    total: order.total,
    items: order.lines.map((line) => `${line.quantity} × ${line.name}`).join(" · "),
    note: [
      order.instructions,
      ...order.lines
        .filter((line) => line.instructions)
        .map((line) => `${line.name}: ${line.instructions}`),
    ]
      .filter(Boolean)
      .join(" · "),
    status: staffAccepted ? "Accepted" : "New",
    source: order.source ?? (order.method === "counter" ? "Cashier" : "Customer QR"),
    revision: 1,
    readyMinutes: 0,
    customerOrder: { ...order, status: "preparing" },
  };
  const pendingCheckouts = { ...state.pendingCheckouts };
  delete pendingCheckouts[order.id];
  const pendingCheckoutDetails = { ...state.pendingCheckoutDetails };
  delete pendingCheckoutDetails[order.id];
  return {
    ...state,
    pendingCheckouts,
    pendingCheckoutDetails,
    orders: [...state.orders, row] as RestaurantPreviewState["orders"],
  };
}

/** Pure, replayable preview transitions. These commands never contact a server. */
export function applyPreviewCommand(
  state: RestaurantPreviewState,
  command: PreviewCommand,
): RestaurantPreviewState {
  if (command.type === "reset") return { ...restaurantPreviewSeed(), epoch: state.epoch + 1 };
  if (command.type === "localOnboardingDetails")
    return { ...state, localOnboarding: { ...state.localOnboarding, details: command.details } };
  if (command.type === "localOnboardingSetup")
    return { ...state, localOnboarding: { ...state.localOnboarding, setup: command.setup } };
  if (command.type === "visitNote") {
    const table = state.tables.find((entry) => entry.visitId === command.visitId);
    if (!table || (table.noteRevision ?? 0) !== command.expectedRevision)
      throw new Error(
        "This visit or note changed. Review the current table before saving your note.",
      );
    if (command.note.length > 500) throw new Error("Keep the visit note to 500 characters.");
    if (table.note === command.note) return state;
    return {
      ...state,
      tables: state.tables.map((entry) =>
        entry.visitId === command.visitId
          ? { ...entry, note: command.note, noteRevision: (entry.noteRevision ?? 0) + 1 }
          : entry,
      ),
    };
  }
  if (command.type === "adminDeviceRemove") {
    if (state.devices[command.id]?.revision !== command.expectedRevision)
      throw new Error("This device changed. Review it before removing.");
    const devices = { ...state.devices };
    delete devices[command.id];
    return { ...state, devices };
  }
  if (command.type === "adminDevice") {
    const device = command.device;
    if ((state.devices[device.id]?.revision ?? 0) !== command.expectedRevision)
      throw new Error("Device checks changed. Review the current device before saving.");
    if (
      !device.id ||
      !device.label.trim() ||
      device.label.length > 60 ||
      !["kitchen", "floor", "cashier"].includes(device.role) ||
      !["granted", "denied", "default", "unsupported"].includes(device.permission) ||
      !Number.isFinite(Date.parse(device.checkedAt)) ||
      (device.reconnectAt && !Number.isFinite(Date.parse(device.reconnectAt)))
    )
      throw new Error("Review the device label, role and browser check results.");
    if (!state.devices[device.id] && Object.keys(state.devices).length >= 30)
      throw new Error("Remove an unused device before registering another.");
    return {
      ...state,
      devices: {
        ...state.devices,
        [device.id]: { ...device, revision: command.expectedRevision + 1 },
      },
    };
  }
  if (command.type === "adminQrEvidence") {
    const table = state.tables.find((row) => row.number === command.number);
    if (!table || (table.setupRevision ?? 0) !== command.setupRevision)
      throw new Error("Table setup changed. Generate its QR again.");
    const previous = state.qrEvidence[command.number];
    return {
      ...state,
      qrEvidence: {
        ...state.qrEvidence,
        [command.number]: {
          setupRevision: command.setupRevision,
          downloaded:
            command.downloaded ??
            (previous?.setupRevision === command.setupRevision && previous.downloaded) ??
            false,
          printed:
            command.printed ??
            (previous?.setupRevision === command.setupRevision && previous.printed) ??
            false,
        },
      },
    };
  }
  if (command.type === "adminSetupDraft") {
    if (state.adminSetupDrafts[command.kind].revision !== command.expectedRevision)
      throw new Error("This setup draft changed. Review the latest saved version before saving.");
    // Older browser journals predate the added profile and policy fields.
    const savedValue =
      command.kind === "categories"
        ? command.value
        : {
            ...state.adminSetupDrafts[command.kind].value,
            ...command.value,
            ...(command.kind === "rules" && (command.value.visitStart as string) === "scan-confirm"
              ? { visitStart: "staff" }
              : {}),
          };
    const country = state.localOnboarding?.details?.country || "IN";
    const errors = validateAdminConfiguration(
      command.kind,
      savedValue as typeof command.value,
      country,
    );
    if (Object.keys(errors).length) throw new Error(Object.values(errors)[0]);
    if (command.kind === "categories") {
      const existing = state.adminSetupDrafts.categories.value;
      if (
        existing.some(
          (row) =>
            !command.value.some((candidate) => candidate.id === row.id) &&
            state.menu.items.some((item) => item.category === row.id),
        )
      )
        throw new Error(
          "A category containing published items cannot be removed from the layout draft. Hide it instead.",
        );
    }
    return {
      ...state,
      adminSetupDrafts: {
        ...state.adminSetupDrafts,
        [command.kind]: {
          revision: command.expectedRevision + 1,
          value: structuredClone(
            command.kind === "profile" && "phone" in savedValue
              ? {
                  ...savedValue,
                  phone: restaurantPhoneNumber(savedValue.phone, country) ?? savedValue.phone,
                }
              : savedValue,
          ),
        },
      },
    };
  }
  if (command.type === "adminSetupReview") {
    const step = adminReviewSteps(state).find((row) => row.id === command.id);
    if (
      !step ||
      step.revision !== command.expectedRevision ||
      !step.available ||
      typeof command.checked !== "boolean"
    )
      throw new Error("This review step changed or needs setup. Reopen it before checking it.");
    const reviews = { ...state.adminSetupReviews };
    if (command.checked) reviews[step.id] = step.revision;
    else delete reviews[step.id];
    return { ...state, adminSetupReviews: reviews, adminPreviewReview: "" };
  }
  if (command.type === "adminPreviewReview") {
    if (
      adminReviewSignature(state) !== command.expectedSignature ||
      adminReviewSteps(state).some((step) => !step.reviewed)
    )
      throw new Error("Review every current step before completing the preview review.");
    if (state.adminPreviewReview === command.expectedSignature) return state;
    return {
      ...state,
      adminPreviewReview: command.expectedSignature,
      adminPreviewReviewRevision: state.adminPreviewReviewRevision + 1,
    };
  }
  if (command.type === "adminBillingDraft") {
    if (state.billingDraft.revision !== command.expectedRevision)
      throw new Error("This settings draft changed. Review the latest saved draft before saving.");
    const legacy = !("chargeMode" in command.settings);
    const settings = {
      ...state.billingDraft.settings,
      ...command.settings,
      ...(legacy ? { guestMethods: { ...command.settings.guestMethods, upi: false } } : {}),
    };
    const errors = validateBillingSettings(settings);
    if (Object.keys(errors).length) throw new Error(Object.values(errors)[0]);
    return {
      ...state,
      cashier: {
        ...state.cashier,
        preferences: {
          ...state.cashier.preferences,
          receiptFooter: settings.receiptFooter,
          showItemNotes: settings.showItemNotes,
        },
      },
      billingDraft: {
        revision: command.expectedRevision + 1,
        settings: structuredClone(settings),
      },
    };
  }
  if (command.type === "adminStaffSave") {
    const staff = saveStaffMember(
      state.staff,
      command.draft,
      command.expectedRevision,
      state.localOnboarding?.details?.country || "IN",
    );
    const previous = state.staff.find((entry) => entry.id === command.draft.id);
    const link = state.authLinks[command.draft.id];
    const invalidate =
      previous &&
      link &&
      (previous.active !== command.draft.active ||
        previous.contact !== command.draft.contact.trim() ||
        previous.role !== command.draft.role ||
        previous.outlet !== command.draft.outlet ||
        JSON.stringify(effectiveStaffPanels(previous)) !==
          JSON.stringify(effectiveStaffPanels(command.draft)) ||
        JSON.stringify(effectiveStaffResponsibilities(previous)) !==
          JSON.stringify(effectiveStaffResponsibilities(command.draft)));
    return {
      ...state,
      staff,
      authLinks: invalidate
        ? { ...state.authLinks, [command.draft.id]: { ...link, status: "revoked" } }
        : state.authLinks,
    };
  }
  if (command.type === "authLinkGenerate") return generateAuthLink(state, command);
  if (command.type === "authLinkRevoke")
    return revokeAuthLink(state, command.id, command.token, command.expectedRevision);
  if (command.type === "authLinkComplete")
    return completeAuthLink(state, command.token, command.kind, command.at);
  if (command.type === "adminStaffSetup") {
    const member = state.staff.find((entry) => entry.id === command.id);
    if (!member || member.revision !== command.expectedRevision)
      throw new Error("This account changed. Review it before previewing a setup request.");
    if (!member.active) throw new Error("Activate the account before previewing a setup request.");
    return {
      ...state,
      staff: state.staff.map((entry) =>
        entry === member
          ? {
              ...entry,
              revision: entry.revision + 1,
              setupRequests: entry.setupRequests + 1,
            }
          : entry,
      ),
    };
  }
  if (command.type === "adminTableRemove") {
    const table = state.tables.find((entry) => entry.number === command.number);
    if (!table || (table.setupRevision ?? 0) !== command.expectedRevision)
      throw new Error("This table changed. Review the latest setup before deleting it.");
    const issue = tableRemovalIssue(state, table);
    if (issue) throw new Error(issue);
    return {
      ...state,
      tables: state.tables.filter((entry) => entry !== table),
      removedTables: {
        ...state.removedTables,
        [table.number]: { ...table, setupRevision: command.expectedRevision + 1 },
      },
    };
  }
  if (command.type === "adminTableRestore") {
    if (state.tables.length >= 100)
      throw new Error(
        "This preview supports up to 100 tables. Remove an unused table before restoring this one.",
      );
    const table = state.removedTables[command.number];
    if (
      !table ||
      table.setupRevision !== command.expectedRevision ||
      state.tables.some((entry) => entry.number === command.number)
    )
      throw new Error("This removed table changed. Reopen its setup before restoring it.");
    const removedTables = { ...state.removedTables };
    delete removedTables[command.number];
    return {
      ...state,
      removedTables,
      tables: [
        ...state.tables,
        { ...table, enabled: false, setupRevision: command.expectedRevision + 1 },
      ],
    };
  }
  if (command.type === "adminOptions") {
    if (!state.menu.items.some((item) => item.id === command.itemId))
      throw new Error("Choose a published menu item.");
    if ((state.optionGroups[command.itemId]?.revision ?? 0) !== command.expectedRevision)
      throw new Error("These groups changed. Load the latest groups before saving.");
    validateOptionGroups(command.groups);
    return {
      ...state,
      optionGroups: {
        ...state.optionGroups,
        [command.itemId]: {
          revision: command.expectedRevision + 1,
          groups: structuredClone(command.groups),
          requiresSelection:
            command.groups.some((group) => group.min > 0) ||
            (command.requiresSelection ??
              state.optionGroups[command.itemId]?.requiresSelection ??
              state.optionGroups[command.itemId]?.groups.some((group) => group.min > 0) ??
              false),
        },
      },
    };
  }
  if (command.type === "adminImport") {
    if (!command.rows.length || command.rows.length > 200)
      throw new Error("Select 1–200 reviewed rows to publish.");
    const ids = new Set<string>();
    let next = state;
    for (const row of command.rows) {
      if (ids.has(row.draft.id) || state.menuDrafts[row.draft.id])
        throw new Error(
          "Duplicate targets or saved drafts need individual review before importing.",
        );
      ids.add(row.draft.id);
      next = applyPreviewCommand(next, { type: "adminMenuSave", ...row, publish: true });
    }
    return next;
  }
  if (command.type === "adminTable") {
    if (state.removedTables[command.number])
      throw new Error(
        "This table identity was removed. Restore its original setup instead of reusing its QR.",
      );
    const table = validateTableSetup(
      state.tables,
      command.number,
      command.seats,
      command.area,
      command.expectedRevision,
    );
    if (command.create === !!table)
      throw new Error(
        table ? "This table number is already in use." : "This table no longer exists.",
      );
    if (
      command.name !== undefined ||
      command.internalLabel !== undefined ||
      command.enabled !== undefined
    )
      validateTableDetails(
        command.name ?? table?.name ?? `Table ${command.number}`,
        command.internalLabel ?? table?.internalLabel ?? "",
        command.enabled ?? table?.enabled ?? true,
      );
    const fields = {
      seats: command.seats,
      area: command.area.trim(),
      setupRevision: command.expectedRevision + 1,
      ...(command.name !== undefined ? { name: command.name.trim() } : {}),
      ...(command.internalLabel !== undefined
        ? { internalLabel: command.internalLabel.trim() }
        : {}),
      ...(command.enabled !== undefined ? { enabled: command.enabled } : {}),
    };
    return {
      ...state,
      tables: table
        ? state.tables.map((entry) => (entry === table ? { ...table, ...fields } : entry))
        : [
            ...state.tables,
            {
              ...fields,
              number: command.number,
              guests: 0,
              minutes: 0,
              visitId: null,
              bill: "open",
              note: "",
            },
          ],
    };
  }
  if (command.type === "adminAvailability") {
    const item = state.menu.items.find((entry) => entry.id === command.id);
    if (!item || item.revision !== command.expectedRevision)
      throw new Error("This item changed. Check its current availability and try again.");
    return { ...state, menu: changeKitchenAvailability(state.menu, [item.id], command.available) };
  }
  if (command.type === "reorderMenu") {
    const current = state.menu.items.filter((item) => item.category === command.category);
    if (
      command.ids.length !== current.length ||
      new Set(command.ids).size !== current.length ||
      current.some((item) => !command.ids.includes(item.id))
    )
      throw new Error("The category changed. Review its items before reordering.");
    let position = 0;
    return {
      ...state,
      menu: {
        ...state.menu,
        items: state.menu.items.map((item) => {
          if (item.category !== command.category) return item;
          const id = command.ids[position++];
          return current.find((entry) => entry.id === id)!;
        }),
      },
    };
  }
  if (command.type === "adminMenuSave") {
    const item = state.menu.items.find((entry) => entry.id === command.draft.id);
    const saved = state.menuDrafts[command.draft.id];
    if (
      (item?.revision ?? 0) !== command.expectedRevision ||
      (saved?.revision ?? 0) !== command.expectedDraftRevision ||
      (saved && saved.baseRevision !== (item?.revision ?? 0))
    )
      throw new Error(
        "This item changed in another screen. Your edits are preserved. Load the latest item before saving.",
      );
    if (
      !command.draft.id ||
      command.draft.name.length > 80 ||
      command.draft.shortDescription.length > 90 ||
      command.draft.fullDescription.length > 240
    )
      throw new Error("Shorten this item’s text before saving the draft.");
    const menuDrafts = { ...state.menuDrafts };
    if (!command.publish) {
      menuDrafts[command.draft.id] = {
        draft: structuredClone(command.draft),
        revision: (saved?.revision ?? 0) + 1,
        baseRevision: item?.revision ?? 0,
      };
      return { ...state, menuDrafts };
    }
    const menu = publishAdminMenuItem(
      state.menu,
      command.draft,
      state.adminSetupDrafts.categories.value.map((row) => ({
        id: row.id,
        label: row.name,
        heading: row.name,
        description: row.description,
      })),
    );
    delete menuDrafts[command.draft.id];
    return { ...state, menu, menuDrafts };
  }
  if (command.type === "adminMenuDiscardDraft") {
    const saved = state.menuDrafts[command.id];
    if (!saved || saved.revision !== command.expectedDraftRevision)
      throw new Error("This draft changed in another screen. Review it before discarding.");
    const menuDrafts = { ...state.menuDrafts };
    delete menuDrafts[command.id];
    return { ...state, menuDrafts };
  }
  if (command.type === "ordering")
    return command.paused === state.orderingPaused
      ? state
      : { ...state, orderingPaused: command.paused, orderingRevision: state.orderingRevision + 1 };
  if (command.type === "delivery") {
    const order = state.orders.find((entry) => entry.id === command.id);
    if (
      !order ||
      !state.tables.some((table) => table.visitId && table.visitId === order.visitId) ||
      order.status !== command.from
    )
      throw new Error("This delivery changed. Review the order before continuing.");
    const status = command.from === "Ready" ? "Picked up" : "Served";
    return {
      ...state,
      orders: state.orders.map((entry) =>
        entry.id === order.id
          ? {
              ...entry,
              status,
              revision: (entry.revision ?? 1) + 1,
              ...(status === "Picked up" ? { pickedUpAt: command.at } : { servedAt: command.at }),
            }
          : entry,
      ),
    };
  }
  if (command.type === "availability")
    return {
      ...state,
      menu: changeKitchenAvailability(state.menu, command.ids, command.available),
    };
  if (command.type === "resetMenu") {
    const sample = initialRestaurantMenu();
    return {
      ...state,
      menu: {
        ...state.menu,
        sequence: state.menu.sequence,
        items: state.menu.items.map((current) => {
          const item = sample.items.find((entry) => entry.id === current.id);
          if (!item) return current;
          return {
            ...current,
            available: item.available,
            revision: current.revision + (current.available !== item.available ? 1 : 0),
          };
        }),
      },
    };
  }
  if (command.type === "kitchenTicket") {
    const current = previewKitchenTickets(state).find((ticket) => ticket.id === command.id);
    if (!current) throw new Error("This ticket is no longer part of an active table visit.");
    const next = transitionKitchenTicket(current, command.status, command.reason);
    if (next === current)
      throw new Error("This ticket changed. Review its latest status before continuing.");
    const status: FloorOrder["status"] =
      next.status === "accepted"
        ? "Accepted"
        : next.status === "preparing"
          ? "Preparing"
          : next.status === "ready"
            ? "Ready"
            : "Rejected";
    return {
      ...state,
      orders: state.orders.map((order) =>
        order.id === command.id
          ? {
              ...order,
              status,
              revision: next.revision,
              rejectionReason: next.rejectionReason,
              readyMinutes: 0,
            }
          : order,
      ),
    };
  }
  if (command.type === "order") return addOrder(state, command.order);
  if (command.type === "checkoutPending") {
    if (state.canceledCheckouts[command.checkoutId])
      throw new Error("This checkout was canceled. Create a new checkout.");
    if (state.pendingCheckouts[command.checkoutId]) return state;
    requireOpenVisit(state, command.visitId);
    if (command.checkout) requireFoodSubmission(state, command.checkout);
    return {
      ...state,
      pendingCheckouts: { ...state.pendingCheckouts, [command.checkoutId]: command.visitId },
      pendingCheckoutDetails: command.checkout
        ? { ...state.pendingCheckoutDetails, [command.checkoutId]: command.checkout }
        : state.pendingCheckoutDetails,
    };
  }
  if (command.type === "checkoutPayment") {
    const checkout = state.pendingCheckoutDetails[command.checkoutId];
    if (!checkout || checkout.visitId !== command.visitId)
      throw new Error("This payment is not part of the current visit.");
    return {
      ...state,
      pendingCheckoutDetails: {
        ...state.pendingCheckoutDetails,
        [checkout.id]: { ...checkout, paymentStatus: command.paymentStatus },
      },
    };
  }
  if (command.type === "resolveAbandonedCheckout") {
    if (state.cashier.session !== "active" || !command.noPaymentReceived)
      throw new Error(
        "Unlock cashier and verify that no payment was received before clearing this checkout.",
      );
    if (state.pendingCheckouts[command.checkoutId] !== command.visitId) return state;
    if (state.pendingCheckoutDetails[command.checkoutId]?.paymentStatus === "paid")
      throw new Error("Payment was confirmed. Resume this checkout and send its order instead.");
    const pendingCheckouts = { ...state.pendingCheckouts };
    const pendingCheckoutDetails = { ...state.pendingCheckoutDetails };
    delete pendingCheckouts[command.checkoutId];
    delete pendingCheckoutDetails[command.checkoutId];
    return {
      ...state,
      pendingCheckouts,
      pendingCheckoutDetails,
      canceledCheckouts: { ...state.canceledCheckouts, [command.checkoutId]: command.visitId },
    };
  }
  if (command.type === "floorDrafts")
    return { ...state, floorDrafts: { ...state.floorDrafts, ...command.patch } };
  if (command.type === "cancelToken") {
    if (state.cashier.session !== "active")
      throw new Error("Unlock the preview station to continue.");
    const token = state.tokens.find((entry) => entry.id === command.tokenId);
    if (!token) throw new Error("Token not found.");
    if (state.cashier.tokenCancellations[token.id]) return state;
    if (state.cashier.tokenResults[token.id])
      throw new Error(
        "Check the existing payment first. Paid or uncertain tokens cannot be canceled.",
      );
    requireOpenVisit(state, token.visit);
    const reason = command.reason.trim();
    if (!reason || reason.length > 180)
      throw new Error("Enter a cancellation reason of up to 180 characters.");
    return {
      ...state,
      cashier: {
        ...state.cashier,
        tokenCancellations: { ...state.cashier.tokenCancellations, [token.id]: { reason } },
        revisions: {
          ...state.cashier.revisions,
          [token.id]: (state.cashier.revisions[token.id] ?? 0) + 1,
        },
      },
    };
  }
  if (command.type === "token") {
    if (state.tokens.some((token) => token.id === command.tokenId)) return state;
    const table = requireOpenVisit(state, command.checkout.visitId);
    requireFoodSubmission(state, command.checkout);
    return {
      ...state,
      tokens: [
        ...state.tokens,
        {
          id: command.tokenId,
          pricing: "catalog",
          revision: "1",
          kind: "token",
          table: table.number,
          visit: table.visitId!,
          orders: 0,
          minutes: 0,
          note: command.checkout.instructions,
          unavailable: [],
          items: command.checkout.lines.map((line) => ({
            lineId: line.id,
            selectedOptions: line.selectedOptions,
            name: line.name,
            quantity: line.quantity,
            amount: line.price * line.quantity,
            instructions: line.instructions,
          })),
          charges:
            command.checkout.serviceFee + command.checkout.taxes + (command.checkout.roundOff ?? 0),
          checkout: command.checkout,
        },
      ] as RestaurantPreviewState["tokens"],
    };
  }
  if (command.type === "request") {
    if (state.requests.some((request) => request.id === command.request.id)) return state;
    if (
      command.request.source === "Customer QR" &&
      !state.adminSetupDrafts.rules.value.serviceRequests
    )
      throw new Error("Service requests are disabled. Please speak with the table team.");
    if (!state.tables.some((table) => table.visitId && table.visitId === command.request.visitId))
      throw new Error("This visit has ended. No service request was sent.");
    return {
      ...state,
      requests: [...state.requests, command.request] as RestaurantPreviewState["requests"],
    };
  }
  if (command.type === "closeEmptyVisit") {
    if (state.closedVisits[command.visitId]) return state;
    const issue = emptyVisitClosureIssue(state, command.visitId);
    if (issue) throw new Error(issue);
    const table = state.tables.find((entry) => entry.visitId === command.visitId)!;
    const billId = `bill:${command.visitId}`;
    const noteDrafts = { ...state.floorDrafts.noteDrafts };
    delete noteDrafts[table.number];
    return {
      ...state,
      floorDrafts: { ...state.floorDrafts, noteDrafts },
      closedVisits: { ...state.closedVisits, [command.visitId]: { ...table } },
      tables: state.tables.map((entry) =>
        entry.visitId === command.visitId
          ? {
              ...entry,
              visitId: null,
              guests: 0,
              minutes: 0,
              bill: "open" as const,
              note: "",
              billRequestedMinutes: undefined,
              billHandedOffAt: undefined,
            }
          : entry,
      ),
      cashier: {
        ...state.cashier,
        settlements: { ...state.cashier.settlements, [billId]: { status: "closed" as const } },
        revisions: {
          ...state.cashier.revisions,
          [billId]: (state.cashier.revisions[billId] ?? 0) + 1,
        },
      },
      history: [
        {
          id: `visit:${command.visitId}:closed-empty`,
          occurredAt: new Date(previewTimestamp).toISOString(),
          type: "visit" as const,
          typeLabel: "Visit",
          title: "Unused visit closed",
          description: "No food orders or payment were recorded",
          result: "completed" as const,
          resultLabel: "Closed without payment",
          tableNumber: table.number,
          visitId: command.visitId,
          referenceId: command.visitId,
          actor: "Cashier · preview",
          context:
            "Cashier confirmed the guests have left. The table is available for a new visit.",
          details: [],
        },
        ...state.history,
      ],
    };
  }
  if (command.type === "cancelBill") {
    const table = state.tables.find((entry) => entry.visitId === command.visitId);
    if (!table) throw new Error("This visit has ended.");
    if (table.bill === "open") return state;
    if (
      table.bill !== command.expectedStatus ||
      (table.billRevision ?? 0) !== command.expectedRevision
    )
      throw new Error("The bill stage changed. Ask Cashier to review its latest status.");
    const billId = `bill:${command.visitId}`;
    const settlement = state.cashier.settlements[billId];
    if (settlement?.payment || (settlement && settlement.status !== "unpaid"))
      throw new Error(
        "A payment is pending or already recorded. Resolve it before reopening ordering.",
      );
    if (Object.values(state.pendingCheckouts).includes(command.visitId))
      throw new Error("Resolve the unfinished customer checkout before reopening ordering.");
    const settlements = { ...state.cashier.settlements };
    const drafts = { ...state.cashier.drafts };
    delete settlements[billId];
    delete drafts[billId];
    const billRevision = (table.billRevision ?? 0) + 1;
    return {
      ...state,
      tables: state.tables.map((entry) =>
        entry.visitId === command.visitId
          ? {
              ...entry,
              bill: "open" as const,
              billRevision,
              billRequestedMinutes: undefined,
              billHandedOffAt: undefined,
            }
          : entry,
      ),
      cashier: {
        ...state.cashier,
        settlements,
        drafts,
        revisions: {
          ...state.cashier.revisions,
          [billId]: (state.cashier.revisions[billId] ?? 0) + 1,
        },
      },
      history: [
        {
          id: `bill:${command.visitId}:reopened:${billRevision}`,
          occurredAt: new Date(previewTimestamp).toISOString(),
          type: "bill" as const,
          typeLabel: "Bill request",
          title: "Bill request canceled",
          description: "Food ordering reopened for the existing visit",
          result: "canceled" as const,
          resultLabel: "Ordering reopened",
          tableNumber: table.number,
          visitId: command.visitId,
          referenceId: command.visitId,
          actor:
            command.expectedStatus === "settling" ? "Cashier · preview" : "Floor staff · preview",
          context:
            "No final bill payment was recorded. Existing food orders and notes are unchanged.",
          details: [],
        },
        ...state.history,
      ],
    };
  }
  if (command.type === "requestBill") {
    if (!state.adminSetupDrafts.rules.value.billRequests)
      throw new Error("Guest bill requests are disabled. Ask Floor Staff for your bill.");
    const table = requireOpenVisit(state, command.visitId);
    if (table.bill === "requested") return state;
    if (Object.values(state.pendingCheckouts).includes(command.visitId))
      throw new Error("Finish the payment and send its order before requesting the final bill.");
    if (
      state.tokens.some(
        (token) =>
          token.visit === table.visitId &&
          !state.cashier.tokenCancellations[token.id] &&
          state.cashier.tokenResults[token.id]?.status !== "sent",
      )
    )
      throw new Error(
        "Complete or resolve the waiting counter tokens before requesting the final bill.",
      );
    return {
      ...state,
      tables: state.tables.map((entry) =>
        entry.visitId === command.visitId
          ? {
              ...entry,
              bill: "requested",
              billRequestedMinutes: 0,
              billRevision: (entry.billRevision ?? 0) + 1,
            }
          : entry,
      ),
    };
  }
  if (command.type === "handoff") {
    const table = state.tables.find((entry) => entry.visitId && entry.visitId === command.visitId);
    if (!table) throw new Error("This visit has ended.");
    if (table.bill === "settling") return state;
    const issue = billHandoffIssue(state, command.visitId);
    if (issue) throw new Error(issue.message);
    const bill = previewBill(state, table);
    const paid =
      bill.items.reduce((sum, item) => sum + item.amount, bill.charges) === bill.previousPaid;
    return {
      ...state,
      tables: state.tables.map((entry) =>
        entry.visitId === command.visitId
          ? {
              ...entry,
              bill: "settling",
              billHandedOffAt: command.at ?? 0,
              billRevision: (entry.billRevision ?? 0) + 1,
            }
          : entry,
      ),
      cashier: paid
        ? {
            ...state.cashier,
            settlements: { ...state.cashier.settlements, [bill.id]: { status: "paid" } },
          }
        : state.cashier,
    };
  }
  if (command.type === "startVisit") {
    const table = state.tables.find((entry) => entry.number === command.table);
    if (
      !table ||
      table.enabled === false ||
      table.visitId ||
      !Number.isInteger(command.guests) ||
      command.guests < 1 ||
      command.guests > table.seats
    )
      throw new Error("This table is not available for a new visit.");
    return {
      ...state,
      visitPaymentMethods: {
        ...state.visitPaymentMethods,
        [command.visitId]: structuredClone(state.billingDraft.settings.guestMethods),
      },
      tables: state.tables.map((entry) =>
        entry.number === command.table
          ? {
              ...entry,
              visitId: command.visitId,
              guests: command.guests,
              minutes: 0,
              bill: "open",
              billRevision: 0,
              note: "",
              noteRevision: 0,
              billRequestedMinutes: undefined,
              billHandedOffAt: undefined,
            }
          : entry,
      ),
    };
  }
  if (command.type === "rows") {
    const key = (row: object) => ("number" in row ? row.number : "id" in row ? row.id : "");
    const rows: object[] = [...state[command.field]];
    for (const patch of command.rows) {
      const index = rows.findIndex((row) => key(row) === patch.key);
      if (index < 0) rows.push(patch.changes);
      else rows[index] = { ...rows[index], ...patch.changes };
    }
    if (command.field === "tables") {
      for (const table of rows as FloorTable[]) {
        if (
          table.bill !== "settling" ||
          state.tables.find((entry) => entry.number === table.number)?.bill === "settling"
        )
          continue;
        const orders = state.orders.filter((order) => order.visitId === table.visitId);
        if (
          !orders.length ||
          orders.some((order) => !["Served", "Rejected"].includes(order.status)) ||
          state.tokens.some(
            (token) =>
              token.visit === table.visitId &&
              !state.cashier.tokenCancellations[token.id] &&
              state.cashier.tokenResults[token.id]?.status !== "sent",
          )
        )
          throw new Error(
            "Serve outstanding orders and resolve waiting tokens before bill handoff.",
          );
      }
    }
    if (command.field === "orders") {
      for (const order of rows as FloorOrder[])
        if (!state.orders.some((entry) => entry.id === order.id))
          requireOpenVisit(state, order.visitId);
    }
    return { ...state, [command.field]: rows } as RestaurantPreviewState;
  }
  if (command.type !== "cashier") throw new Error("Choose a supported preview action.");
  if (command.patch.tokenCancellations)
    throw new Error("Use the confirmed token cancellation action.");
  for (const [id, incoming] of Object.entries(command.patch.settlements ?? {})) {
    const previous = state.cashier.settlements[id];
    if (
      command.expectedSettlements &&
      JSON.stringify(command.expectedSettlements[id]) !== JSON.stringify(previous ?? null)
    )
      throw new Error(
        "This payment changed in another tab. Review its latest status before continuing.",
      );
    if (previous?.status === "pending") {
      const samePayment = JSON.stringify(incoming.payment) === JSON.stringify(previous.payment);
      const verifiedReset =
        incoming.status === "unpaid" && command.expectedSettlements?.[id] && !incoming.payment;
      if (
        !verifiedReset &&
        (!(incoming.status === "pending" || incoming.status === "paid") || !samePayment)
      )
        throw new Error(
          "Resolve the existing pending payment before taking another payment. Its recorded details are locked.",
        );
    }
  }
  // Validate against the latest state before merging any part of a cashier action.
  // A late tab must not replace the items/notes behind an existing payment.
  for (const [id, draft] of Object.entries(command.patch.tokenDrafts ?? {})) {
    const result = state.cashier.tokenResults[id];
    if (!result && !state.cashier.tokenCancellations[id]) continue;
    const previous = state.cashier.tokenDrafts[id];
    const resetsPending = result?.status === "pending" && command.patch.tokenResults?.[id] === null;
    const expected =
      resetsPending && previous
        ? {
            ...previous,
            payment: { ...previous.payment, amountVerified: false, receiptVerified: false },
          }
        : previous;
    if (JSON.stringify(draft) !== JSON.stringify(expected))
      throw new Error(
        state.cashier.tokenCancellations[id]
          ? "This token was canceled. Its recorded details are locked."
          : "This token is locked. Review the recorded items and existing payment before continuing.",
      );
  }
  for (const [id, incoming] of Object.entries(command.patch.tokenResults ?? {})) {
    const previous = state.cashier.tokenResults[id];
    if (incoming && !previous) {
      if (state.orderingPaused)
        throw new Error(
          "New food ordering is paused. Keep this unpaid token until ordering resumes.",
        );
      const token = previewCounterTokens(state).find((entry) => entry.id === id);
      const draft = command.patch.tokenDrafts?.[id] ?? state.cashier.tokenDrafts[id];
      if (draft && !state.billingDraft.settings.cashierMethods[draft.payment.method])
        throw new Error("This payment method is disabled. Choose an enabled method.");
      if (!token || !draft)
        throw new Error("Review the token and payment details before confirming.");
      const message = validateToken(token, draft);
      if (message) throw new Error(message);
    }
    if (previous?.status === "sent" && JSON.stringify(incoming) !== JSON.stringify(previous))
      throw new Error(
        "This token already has a completed payment and order. Review its recorded details.",
      );
    if (
      previous?.status === "pending" &&
      incoming &&
      JSON.stringify(incoming) !== JSON.stringify({ ...previous, status: incoming.status })
    )
      throw new Error(
        "Check the existing payment before changing this token. Its amount and payment details are locked.",
      );
  }
  const cashier = { ...state.cashier, ...command.patch };
  for (const field of [
    "settlements",
    "drafts",
    "tokenDrafts",
    "tokenResults",
    "receiptPrints",
    "revisions",
  ] as const) {
    if (command.patch[field])
      Object.assign(cashier, {
        [field]: Object.fromEntries(
          Object.entries({ ...state.cashier[field], ...command.patch[field] }).filter(
            ([, value]) => value !== null,
          ),
        ),
      });
  }
  for (const [id, incoming] of Object.entries(command.patch.settlements ?? {})) {
    const current = state.cashier.settlements[id]?.status ?? "unpaid";
    if (incoming.status === "closed" && current !== "paid" && current !== "closed")
      throw new Error("Record full payment before closing the visit.");
    if (
      incoming.status === "closed" &&
      current === "paid" &&
      state.requests.some(
        (request) => request.visitId === id.replace(/^bill:/, "") && !request.completed,
      )
    )
      throw new Error(
        "Complete the outstanding service requests with Floor Staff before closing this visit.",
      );
    if ((incoming.status === "paid" || incoming.status === "pending") && current === "unpaid") {
      const table = state.tables.find((entry) => `bill:${entry.visitId}` === id);
      if (!table || table.bill !== "settling")
        throw new Error("Start settlement before recording payment.");
      if (incoming.payment && !state.billingDraft.settings.cashierMethods[incoming.payment.method])
        throw new Error("This payment method is disabled. Choose an enabled method.");
      const bill = previewBill(state, table);
      const due =
        Math.round(
          (bill.items.reduce((sum, item) => sum + item.amount, bill.charges) - bill.previousPaid) *
            100,
        ) / 100;
      if (incoming.payment?.amount !== due && !(due === 0 && !incoming.payment))
        throw new Error("The balance changed. Review the current bill before collecting.");
    }
    if (current === "closed" || (current === "paid" && incoming.status !== "closed"))
      cashier.settlements[id] = state.cashier.settlements[id]!;
  }
  for (const [id, incoming] of Object.entries(command.patch.tokenResults ?? {})) {
    if (state.cashier.tokenCancellations[id] && incoming)
      throw new Error("This token was canceled. Create a new request before taking payment.");
    if (state.cashier.tokenResults[id]?.status === "sent")
      cashier.tokenResults[id] = state.cashier.tokenResults[id]!;
    else if (incoming?.status === "sent") {
      const token = state.tokens.find((entry) => entry.id === id);
      if (!token) throw new Error("Token not found.");
      requireOpenVisit(state, token.visit);
    }
  }
  let next = { ...state, cashier };
  // A paid counter token creates exactly one accepted order, owned by cashier.
  for (const [id, result] of Object.entries(next.cashier.tokenResults)) {
    if (result.status !== "sent" || state.cashier.tokenResults[id]?.status === "sent") continue;
    const token = state.tokens.find((entry) => entry.id === id);
    const draft = next.cashier.tokenDrafts[id];
    if (!token || !draft) continue;
    const bill = tokenBill(token, draft);
    const original = (token as typeof token & { checkout?: Checkout }).checkout;
    const revisedPricing = original
      ? orderPricing(
          bill.items.reduce((sum, item) => sum + item.amount, 0),
          original.billingSettings,
        )
      : undefined;
    const order: CustomerOrder = {
      ...(original ?? {
        restaurantSlug: "spice-garden",
        restaurantName: "Spice Garden",
        tableLabel: `Table ${token.table}`,
        fingerprint: id,
        needsCutlery: false,
        upiApp: "",
      }),
      id: original?.id ?? result.orderId,
      orderId: result.orderId,
      tableNumber: token.table,
      visitId: token.visit,
      instructions: draft.note,
      lines: bill.items.map((item, index) => ({
        ...original?.lines.find((line) =>
          item.lineId ? line.id === item.lineId : line.name === item.name,
        ),
        id:
          original?.lines.find((line) =>
            item.lineId ? line.id === item.lineId : line.name === item.name,
          )?.id ?? `${id}:${index}`,
        name: item.name,
        quantity: item.quantity,
        price: item.amount / item.quantity,
        image:
          original?.lines.find((line) =>
            item.lineId ? line.id === item.lineId : line.name === item.name,
          )?.image ?? "/images/menu/illustrated/paneer-tikka.png",
        imageAlt: item.name,
        instructions:
          item.instructions ??
          original?.lines.find((line) =>
            item.lineId ? line.id === item.lineId : line.name === item.name,
          )?.instructions ??
          "",
      })),
      subtotal: result.amount - bill.charges,
      serviceFee: revisedPricing?.serviceFee ?? 0,
      taxes: revisedPricing?.taxes ?? bill.charges,
      roundOff: revisedPricing?.roundOff ?? 0,
      total: result.amount,
      itemCount: bill.items.reduce((sum, item) => sum + item.quantity, 0),
      method: "counter",
      paymentStatus: "paid",
      settlementMethod: draft.payment.method,
      counterToken: id,
      paymentReference: result.reference,
      status: "preparing",
      submittedAt: 0,
    };
    next = addOrder(next, order);
  }
  for (const [id, settlement] of Object.entries(next.cashier.settlements)) {
    const visitId = id.replace(/^bill:/, "");
    if (settlement.status === "closed" && state.cashier.settlements[id]?.status !== "closed") {
      const table = next.tables.find((entry) => entry.visitId === visitId);
      if (!table) continue;
      const noteDrafts = { ...next.floorDrafts.noteDrafts };
      delete noteDrafts[table.number];
      const bill = previewBill(next, table);
      next = {
        ...next,
        floorDrafts: { ...next.floorDrafts, noteDrafts },
        closedVisits: { ...next.closedVisits, [visitId]: { ...table } },
        history: [
          {
            id: `visit:${visitId}:closed`,
            occurredAt: new Date(
              Math.max(
                previewTimestamp,
                ...next.history.map((entry) => Date.parse(entry.occurredAt)),
              ) + 1000,
            ).toISOString(),
            type: "visit",
            typeLabel: "Visit",
            title: "Table visit completed",
            description: "Payment settled and table made available",
            result: "completed",
            resultLabel: "Completed",
            tableNumber: table.number,
            visitId,
            referenceId: visitId,
            actor: "Cashier · preview",
            amount: bill.items.reduce((sum, item) => sum + item.amount, bill.charges),
            context:
              "Cashier closed this visit after payment settlement in the design preview. No real payment or table change occurred.",
            details: [`${table.guests} guests`, ...(table.note ? [table.note] : [])],
          },
          ...next.history,
        ],
        tables: next.tables.map((entry) =>
          entry.visitId === visitId
            ? {
                ...entry,
                visitId: null,
                guests: 0,
                minutes: 0,
                bill: "open",
                note: "",
                billRequestedMinutes: undefined,
                billHandedOffAt: undefined,
              }
            : entry,
        ),
      };
    }
  }
  return next;
}

export function customerVisitOrders(
  state: RestaurantPreviewState,
  visitId: string,
  slug: string,
): CustomerOrder[] {
  const paid = ["paid", "closed"].includes(
    state.cashier.settlements[`bill:${visitId}`]?.status ?? "",
  );
  return state.orders
    .filter((order) => order.visitId === visitId)
    .map((order) => {
      const prepaid = order.customerOrder?.paymentStatus === "paid";
      const settledOrder = paid && !prepaid && !["New", "Rejected"].includes(order.status);
      return {
        ...(order.customerOrder ?? {
          id: order.id,
          orderId: order.id,
          restaurantSlug: slug,
          restaurantName: "Spice Garden",
          tableLabel: `Table ${order.table}`,
          lines: [
            {
              id: order.id,
              name: order.items,
              image: "/images/menu/illustrated/paneer-tikka.png",
              imageAlt: order.items,
              price: order.total,
              quantity: 1,
              instructions: order.note ?? "",
            },
          ],
          fingerprint: order.id,
          itemCount: 1,
          subtotal: order.total,
          serviceFee: 0,
          taxes: 0,
          total: order.total,
          method: "later",
          upiApp: "",
          paymentStatus: "idle",
          instructions: order.note ?? "",
          needsCutlery: false,
          submittedAt: 0,
        }),
        submittedAt: order.customerOrder?.submittedAt || previewTimestamp,
        visitId,
        tableNumber: order.table,
        restaurantSlug: slug,
        status: (
          {
            New: "awaiting-staff",
            Accepted: "accepted",
            Preparing: "preparing",
            Ready: "ready",
            "Picked up": "picked-up",
            Served: "served",
            Rejected: "rejected",
          } as const
        )[order.status],
        revision: order.revision ?? 1,
        rejectionReason: order.rejectionReason,
        refundStatus:
          order.status === "Rejected" && order.customerOrder?.paymentStatus === "paid"
            ? (order.customerOrder.refundStatus ?? "pending")
            : order.customerOrder?.refundStatus,
        paymentStatus: settledOrder ? "paid" : (order.customerOrder?.paymentStatus ?? "idle"),
        settlementMethod: prepaid
          ? (order.customerOrder?.settlementMethod ??
            (order.customerOrder?.counterToken
              ? state.cashier.tokenDrafts[order.customerOrder.counterToken]?.payment.method
              : undefined))
          : settledOrder
            ? state.cashier.settlements[`bill:${visitId}`]?.payment?.method
            : undefined,
      };
    });
}

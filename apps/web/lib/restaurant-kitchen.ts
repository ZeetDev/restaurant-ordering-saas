import type { CustomerMenuData } from "../data/static/customer-menu";
// @ts-expect-error Native Node tests load TypeScript source directly.
import { customerMenu } from "../data/static/customer-menu.ts";
import type { FloorOrder } from "../data/static/floor-staff-dashboard";
import type { KitchenMenuState } from "../data/static/kitchen-menu";
import type { KitchenStatus, KitchenTicket } from "../data/static/kitchen-queue";

// @ts-expect-error Native Node tests load TypeScript source directly.
import { requiredOptionsIssue } from "./admin-setup.ts";
import type { Checkout } from "./customer-checkout";
// @ts-expect-error Native Node tests load TypeScript source directly.
import { resolveMenuItem } from "./menu-options.ts";
import type { RestaurantPreviewState } from "./restaurant-preview-model";

export const sharedKitchenCategories = [
  { value: "all", label: "All categories" },
  ...customerMenu.categories
    .filter((category) => category.id !== "popular")
    .map((category) => ({ value: category.id, label: category.label })),
];

export function initialRestaurantMenu(): KitchenMenuState {
  return {
    items: customerMenu.items.map((item) => ({
      id: item.id,
      name: item.name,
      price: item.price,
      category: item.categoryIds.find((id) => id !== "popular") ?? item.categoryIds[0]!,
      available: item.available,
      revision: 1,
    })),
    changes: [],
    sequence: 0,
  };
}

export function previewCustomerMenu(
  state: RestaurantPreviewState,
  data: CustomerMenuData = customerMenu,
): CustomerMenuData {
  return {
    ...data,
    billing: state.billingDraft.settings,
    restaurant: {
      ...data.restaurant,
      name: state.adminSetupDrafts.profile.value.name,
      logo: state.adminSetupDrafts.profile.value.logo,
      welcome: state.adminSetupDrafts.profile.value.welcome,
    },
    categories: state.adminSetupDrafts.categories.value
      .filter((row) => row.visible)
      .map((row) => ({
        id: row.id,
        label: row.name,
        heading: row.name,
        description: row.description,
      })),
    items: state.menu.items.flatMap((item) => {
      const detail = item.detail ?? data.items.find((entry) => entry.id === item.id);
      return detail
        ? [
            {
              ...detail,
              name: item.name,
              price: item.price,
              categoryIds: [item.category],
              optionGroups: state.optionGroups[item.id]?.groups ?? [],
              allowInstructions:
                state.adminSetupDrafts.rules.value.itemInstructions &&
                detail.allowInstructions !== false,
              available:
                item.available &&
                !requiredOptionsIssue(state.optionGroups[item.id]) &&
                detail.visible !== false &&
                state.adminSetupDrafts.categories.value.some(
                  (row) => row.id === item.category && row.visible,
                ),
              visible:
                detail.visible !== false &&
                state.adminSetupDrafts.categories.value.some(
                  (row) => row.id === item.category && row.visible,
                ),
            },
          ]
        : [];
    }),
  };
}

export function previewCounterTokens(state: RestaurantPreviewState) {
  return state.tokens.map((token) => {
    const checkout = (token as typeof token & { checkout?: Checkout }).checkout;
    if (
      !checkout ||
      state.cashier.tokenResults[token.id] ||
      state.cashier.tokenCancellations[token.id]
    )
      return token;
    const menu = previewCustomerMenu(state);
    const items = checkout.lines.map((line) => resolveMenuItem(menu, line.id));
    return {
      ...token,
      revision: `${token.revision}:${checkout.lines
        .map((line) => {
          const id = line.baseItemId ?? line.id.split("~")[0];
          return `${state.menu.items.find((item) => item.id === id)?.revision ?? 0}:${state.optionGroups[id!]?.revision ?? 0}`;
        })
        .join(":")}:${state.adminSetupDrafts.categories.revision}`,
      unavailable: [
        ...new Set([
          ...token.unavailable,
          ...checkout.lines
            .filter((line, index) => {
              const item = items[index];
              return !item?.available || item.price !== line.price;
            })
            .map((line) => line.name),
        ]),
      ],
      unavailableItemIds: checkout.lines
        .filter((line, index) => !items[index]?.available || items[index]?.price !== line.price)
        .map((line) => line.id),
    };
  });
}

export const kitchenStatusForOrder: Record<FloorOrder["status"], KitchenStatus> = {
  New: "new",
  Accepted: "accepted",
  Preparing: "preparing",
  Ready: "ready",
  "Picked up": "picked-up",
  Served: "served",
  Rejected: "rejected",
};

export function previewKitchenTickets(state: RestaurantPreviewState): KitchenTicket[] {
  return state.orders
    .filter((order) =>
      state.tables.some((table) => table.visitId && table.visitId === order.visitId),
    )
    .map((order) => ({
      id: order.id,
      visitId: order.visitId,
      table: order.table,
      status: kitchenStatusForOrder[order.status],
      minutes: order.minutes ?? 0,
      source: order.source ?? "Customer QR",
      revision: order.revision ?? 1,
      items: order.customerOrder?.lines.map((line) => ({
        name: line.name,
        quantity: line.quantity,
        note: [
          line.selectedOptions?.map((option) => `${option.group}: ${option.name}`).join(" · "),
          line.instructions,
        ]
          .filter(Boolean)
          .join(" · "),
      })) ?? [{ name: order.items, quantity: 1 }],
      note: order.customerOrder?.instructions ?? order.note,
      rejectionReason: order.rejectionReason,
      payment:
        ["paid", "closed"].includes(
          state.cashier.settlements[`bill:${order.visitId}`]?.status ?? "",
        ) || order.customerOrder?.paymentStatus === "paid"
          ? "Paid"
          : "Unpaid · Pay at end",
      visit:
        state.tables.find((table) => table.visitId === order.visitId)?.bill === "settling"
          ? "Bill settlement locked"
          : "Active",
    }));
}

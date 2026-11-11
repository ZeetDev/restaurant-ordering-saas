import type { CashierPreviewRecord } from "../data/static/cashier-dashboard";
import type { FloorOrder } from "../data/static/floor-staff-dashboard";

export function cashierOptionSummary(item: CashierPreviewRecord["items"][number]) {
  return item.selectedOptions?.map((option) => `${option.group}: ${option.name}`).join(" · ") ?? "";
}

export function cashierItemLabel(item: CashierPreviewRecord["items"][number]) {
  return [item.name, cashierOptionSummary(item)].filter(Boolean).join(" · ");
}

/** Preparation instructions belong to their order, separately from table/visit notes. */
export function cashierPreparationNotes(orders: readonly FloorOrder[]): string[] {
  return orders.flatMap((order) => {
    const details = order.customerOrder;
    if (!details) return order.note?.trim() ? [`Order #${order.id}: ${order.note.trim()}`] : [];
    return [
      ...(details.instructions.trim()
        ? [`Order #${order.id}: ${details.instructions.trim()}`]
        : []),
      ...details.lines.flatMap((line) =>
        line.selectedOptions?.length
          ? [
              `Order #${order.id} · ${line.name}: ${line.selectedOptions.map((option) => `${option.group}: ${option.name}`).join(" · ")}`,
            ]
          : [],
      ),
      ...details.lines.flatMap((line) =>
        line.instructions.trim()
          ? [`Order #${order.id} · ${line.name}: ${line.instructions.trim()}`]
          : [],
      ),
    ];
  });
}

/** Shared by settlement and history downloads; disabling notes never hides payment metadata. */
export function cashierReceiptPreparationLines(
  receipt: { preparationNotes?: readonly string[] },
  showItemNotes: boolean,
): string[] {
  const notes = receipt.preparationNotes ?? [];
  return showItemNotes && notes.length ? ["Preparation notes:", ...notes] : [];
}

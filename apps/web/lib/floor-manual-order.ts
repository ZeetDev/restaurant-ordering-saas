import type { FloorOrder, FloorTable } from "../data/static/floor-staff-dashboard.ts";
import type { FloorMenuItem } from "../data/static/floor-staff-menu.ts";

export const floorManualOrderLimits = { quantity: 20, itemNote: 180, orderNote: 300 } as const;

export type ManualOrderLine = { itemId: string; quantity: number; note: string };
export type ManualOrderDraft = {
  visitId: string;
  key: string;
  lines: ManualOrderLine[];
  note: string;
};
export type ManualOrderResult = { ok: true; order: FloorOrder } | { ok: false; message: string };

export function validateManualOrder(
  draft: ManualOrderDraft,
  table: FloorTable | undefined,
  menu: readonly FloorMenuItem[],
): string | null {
  if (!table?.visitId || table.visitId !== draft.visitId)
    return "Choose an active table visit before placing this order.";
  if (table.bill === "settling")
    return "This visit is with cashier. New food orders are locked; your draft is preserved.";
  if (!draft.key || !draft.lines.length)
    return "Add at least one menu item before reviewing the order.";
  if (draft.note.length > floorManualOrderLimits.orderNote)
    return "Shorten the order note before sending.";
  const seen = new Set<string>();
  for (const line of draft.lines) {
    const item = menu.find((entry) => entry.id === line.itemId);
    if (!item) return "An item is no longer on the menu. Remove it and review the order again.";
    if (!item.available) return `${item.name} is sold out. Remove it before sending.`;
    if (seen.has(item.id))
      return "An item appears more than once. Combine its quantities and review again.";
    seen.add(item.id);
    if (
      !Number.isInteger(line.quantity) ||
      line.quantity < 1 ||
      line.quantity > floorManualOrderLimits.quantity
    )
      return `Choose between 1 and ${floorManualOrderLimits.quantity} of each item.`;
    if (line.note.length > floorManualOrderLimits.itemNote)
      return `Shorten the note for ${item.name} before sending.`;
    if (!Number.isFinite(item.price) || item.price < 0)
      return "An item price is unavailable. Keep the draft and try again later.";
  }
  return null;
}

/** Preview-only order construction. Live orders require authorized server pricing and acceptance. */
export function buildManualOrder(
  draft: ManualOrderDraft,
  table: FloorTable | undefined,
  menu: readonly FloorMenuItem[],
  id: string,
): ManualOrderResult {
  const message = validateManualOrder(draft, table, menu);
  if (message) return { ok: false, message };
  const lines = draft.lines.map((line) => ({
    ...line,
    item: menu.find((item) => item.id === line.itemId)!,
  }));
  return {
    ok: true,
    order: {
      id,
      table: table!.number,
      status: "Accepted",
      readyMinutes: 0,
      items: lines.map((line) => `${line.quantity} × ${line.item.name}`).join(" · "),
      total: lines.reduce((sum, line) => sum + line.item.price * line.quantity, 0),
      note: [
        draft.note.trim(),
        ...lines
          .filter((line) => line.note.trim())
          .map((line) => `${line.item.name}: ${line.note.trim()}`),
      ]
        .filter(Boolean)
        .join(" · "),
    },
  };
}

/** One isolated demo session. Replaying a submission key never creates a second order. */
export function createManualOrderSubmitter() {
  const sessionId = crypto.randomUUID().replaceAll("-", "").slice(0, 12);
  const submissions = new Map<string, { fingerprint: string; result: ManualOrderResult }>();
  let sequence = 1;
  return (
    draft: ManualOrderDraft,
    table: FloorTable | undefined,
    menu: readonly FloorMenuItem[],
    online: boolean,
  ): ManualOrderResult => {
    const fingerprint = JSON.stringify(draft);
    const previous = submissions.get(draft.key);
    if (previous)
      return previous.fingerprint === fingerprint
        ? previous.result
        : {
            ok: false,
            message: "This order changed after submission. Review it again before sending.",
          };
    if (!online)
      return {
        ok: false,
        message: "Reconnect before sending. Your order and notes are preserved.",
      };
    const result = buildManualOrder(
      draft,
      table,
      menu,
      `M-${sessionId}-${String(sequence).padStart(3, "0")}`,
    );
    if (result.ok) {
      sequence += 1;
      submissions.set(draft.key, { fingerprint, result });
    }
    return result;
  };
}

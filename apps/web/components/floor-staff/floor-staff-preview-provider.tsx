"use client";

import { createContext, type ReactNode, useContext, useEffect, useMemo, useState } from "react";

import { ActivityProvider } from "@workspace/ui/behavior/activity";

import { type BillHandoffIssue, billHandoffIssue } from "@/lib/floor-bill-handoff";
import {
  createManualOrderSubmitter,
  type ManualOrderDraft,
  type ManualOrderResult,
} from "@/lib/floor-manual-order";
import { floorStaffActivity } from "@/lib/floor-staff-activity";
import { billableOrderTotal } from "@/lib/order-pricing";
import { previewCustomerMenu } from "@/lib/restaurant-kitchen";
import { restaurantPreview } from "@/lib/restaurant-preview";
import { type PreviewCommand } from "@/lib/restaurant-preview-model";
import { serviceAccess } from "@/lib/service-workspace";
import {
  useFloorPreviewDraft,
  useFloorPreviewRows,
  useRestaurantPreview,
} from "@/lib/use-restaurant-preview";
import { usePreviewActivityScope } from "@/lib/use-restaurant-preview";

import { type AdminBillingSettings } from "@/data/static/admin-records";
import {
  type FloorOrder,
  type FloorRequest,
  type FloorTable,
} from "@/data/static/floor-staff-dashboard";
import {
  type FloorHistoryRecord,
  floorHistoryReferenceDate,
} from "@/data/static/floor-staff-history";
import { type FloorMenuItem } from "@/data/static/floor-staff-menu";
import {
  type FloorRequestDraft,
  floorRequestMessageLimit,
  floorStaffRequestTypes,
} from "@/data/static/floor-staff-requests";

type FloorPreview = {
  menu: FloorMenuItem[];
  billing: AdminBillingSettings;
  categories: { id: string; label: string }[];
  orderingPaused: boolean;
  tables: FloorTable[];
  orders: FloorOrder[];
  requests: FloorRequest[];
  history: FloorHistoryRecord[];
  requestDrafts: Record<string, FloorRequestDraft>;
  setRequestDraft: (visitId: string, draft: FloorRequestDraft) => void;
  addRequest: (
    table: number,
    draft: FloorRequestDraft,
  ) => { ok: true } | { ok: false; message: string };
  online: boolean;
  readyCount: number;
  requestCount: number;
  billCount: number;
  feedback: { message: string; table: number } | null;
  advanceOrder: (id: string) => void;
  completeRequest: (id: string) => void;
  reopenRequest: (id: string) => void;
  handoffBill: (table: number) => string | null;
  handoffIssue: (table: number) => BillHandoffIssue | null;
  cancelBillRequest: (table: number) => string | null;
  noteDrafts: Record<number, string>;
  setNoteDraft: (table: number, note: string) => void;
  saveNote: (table: number, note: string) => void;
  startVisit: (table: number, guests: number) => boolean;
  manualOrderTable: number | null;
  setManualOrderTable: (table: number | null) => void;
  manualOrderDrafts: Record<string, ManualOrderDraft>;
  setManualOrderDraft: (draft: ManualOrderDraft) => void;
  submitManualOrder: (draft: ManualOrderDraft) => ManualOrderResult;
};
const FloorPreviewContext = createContext<FloorPreview | null>(null);

export function FloorStaffPreviewProvider({
  children,
  actorId,
}: {
  children: ReactNode;
  actorId?: string;
}) {
  const audience = actorId ? { actorId, responsibility: "floor" as const } : undefined;
  const dispatch = (command: PreviewCommand) => restaurantPreview.dispatch(command, audience);
  const shared = useRestaurantPreview();
  const activityPrefix = usePreviewActivityScope();
  const menu = useMemo(() => previewCustomerMenu(shared).items, [shared]);
  const [tables] = useFloorPreviewRows("tables", audience);
  const [allOrders] = useFloorPreviewRows("orders");
  const orders = allOrders.filter((order) =>
    tables.some((table) => table.visitId && table.visitId === order.visitId),
  );
  const [allRequests, setRequests] = useFloorPreviewRows("requests", audience);
  const requests = allRequests.filter((request) =>
    tables.some((table) => table.visitId && table.visitId === request.visitId),
  );
  const [history, setHistory] = useFloorPreviewRows("history", audience);
  const [requestDrafts, setRequestDrafts] = useFloorPreviewDraft("requestDrafts", audience);
  const [online, setOnline] = useState(true);
  const [feedback, setFeedback] = useState<FloorPreview["feedback"]>(null);
  const [noteDrafts, setNoteDrafts] = useFloorPreviewDraft("noteDrafts", audience);
  const [manualOrderTable, setManualOrderTable] = useFloorPreviewDraft(
    "manualOrderTable",
    audience,
  );
  const [manualOrderDrafts, setManualOrderDrafts] = useFloorPreviewDraft(
    "manualOrderDrafts",
    audience,
  );
  function canAct() {
    if (!actorId) return true;
    restaurantPreview.refresh();
    if (
      serviceAccess(restaurantPreview.getSnapshot().staff.find((member) => member.id === actorId))
        .floor
    )
      return true;
    setFeedback({
      message:
        "Your service responsibilities changed. Review your assigned access before continuing.",
      table: 0,
    });
    return false;
  }
  const [prepareManualOrder] = useState(createManualOrderSubmitter);
  function recordHistory(record: Omit<FloorHistoryRecord, "occurredAt" | "actor">) {
    // Keep the demo on its reference day; these are never operational timestamps.
    const occurredAt = new Date(
      Math.max(
        new Date(floorHistoryReferenceDate).getTime(),
        ...restaurantPreview
          .getSnapshot()
          .history.map((entry) => new Date(entry.occurredAt).getTime()),
      ) + 1000,
    ).toISOString();
    setHistory((current) =>
      current.some((entry) => entry.id === record.id)
        ? current
        : [{ ...record, occurredAt, actor: "Floor staff · preview" }, ...current],
    );
  }
  const activities = useMemo(
    () => floorStaffActivity(tables, orders, requests, history),
    [tables, orders, requests, history],
  );
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    const initial = window.setTimeout(update, 0);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.clearTimeout(initial);
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  return (
    <ActivityProvider
      scope={
        actorId
          ? `${activityPrefix}preview:spice-garden:floor-a:floor-staff:${actorId}:${shared.epoch}`
          : "preview:spice-garden:floor-a:floor-staff:demo-user"
      }
      events={activities}
    >
      <FloorPreviewContext.Provider
        value={{
          menu,
          billing: shared.billingDraft.settings,
          categories: [
            { id: "all", label: "All items" },
            ...shared.adminSetupDrafts.categories.value.map((row) => ({
              id: row.id,
              label: row.name,
            })),
          ],
          orderingPaused:
            shared.orderingPaused || !shared.adminSetupDrafts.rules.value.assistedOrders,
          tables,
          orders,
          requests,
          history,
          requestDrafts,
          setRequestDraft(visitId, draft) {
            if (!canAct()) return;
            setRequestDrafts((current) => ({ ...current, [visitId]: draft }));
          },
          addRequest(number, draft) {
            if (!canAct())
              return { ok: false, message: "Guest service is no longer assigned to you." };
            const table = tables.find((entry) => entry.number === number);
            const type = floorStaffRequestTypes.find((entry) => entry.id === draft.typeId);
            if (!online)
              return {
                ok: false,
                message: "Reconnect before adding this preview request. Your draft is preserved.",
              };
            if (!table?.visitId)
              return { ok: false, message: "Choose an active visit before adding a request." };
            if (!type || !draft.message.trim() || draft.message.length > floorRequestMessageLimit)
              return {
                ok: false,
                message: `Choose a request type and enter 1–${floorRequestMessageLimit} characters.`,
              };
            const id = `S-PREVIEW-${crypto.randomUUID().slice(0, 8)}`;
            const message = draft.message.trim();
            try {
              dispatch({
                type: "request",
                request: {
                  id,
                  visitId: table.visitId!,
                  table: number,
                  label: type.label,
                  image: type.image,
                  message,
                  minutes: 0,
                  completed: false,
                },
              });
            } catch (cause) {
              return {
                ok: false,
                message: cause instanceof Error ? cause.message : "Unable to add this request.",
              };
            }
            setRequestDrafts((current) => ({
              ...current,
              [table.visitId!]: { typeId: "staff", message: "" },
            }));
            recordHistory({
              id: `request:${id}:created`,
              type: "service",
              typeLabel: "Service request",
              title: "Service request recorded",
              description: type.label,
              result: "recorded",
              resultLabel: "Open",
              tableNumber: number,
              visitId: table.visitId,
              referenceId: id,
              context: "Staff-assisted service request in the design preview.",
              details: [message, "Separate from food orders; no kitchen ticket created."],
            });
            return { ok: true };
          },
          online,
          feedback,
          noteDrafts,
          manualOrderTable,
          setManualOrderTable(value) {
            if (canAct()) setManualOrderTable(value);
          },
          manualOrderDrafts,
          setManualOrderDraft(draft) {
            if (!canAct()) return;
            setManualOrderDrafts((current) => ({ ...current, [draft.visitId]: draft }));
          },
          submitManualOrder(draft) {
            if (!canAct())
              return { ok: false, message: "Staff ordering is no longer assigned to you." };
            const existing = orders.find((order) => order.customerOrder?.fingerprint === draft.key);
            if (existing) return { ok: true, order: existing };
            const table = tables.find((entry) => entry.visitId === draft.visitId);
            if (
              table?.bill !== "open" ||
              shared.orderingPaused ||
              !shared.adminSetupDrafts.rules.value.assistedOrders
            )
              return {
                ok: false,
                message: "New food ordering is paused. Your draft is preserved.",
              };
            const result = prepareManualOrder(
              draft,
              table,
              menu,
              online,
              shared.billingDraft.settings,
            );
            if (!result.ok) return result;
            try {
              dispatch({ type: "order", order: result.order.customerOrder! });
            } catch (cause) {
              return {
                ok: false,
                message:
                  cause instanceof Error
                    ? cause.message
                    : "Unable to submit this order. Your draft is preserved.",
              };
            }
            recordHistory({
              id: `order:${result.order.id}:accepted`,
              type: "order",
              typeLabel: "Order",
              title: "Manual order accepted",
              description: result.order.items,
              result: "recorded",
              resultLabel: "Accepted",
              tableNumber: result.order.table,
              visitId: draft.visitId,
              referenceId: result.order.id,
              amount: result.order.total,
              context:
                "Staff-assisted order accepted in the design preview. No real order was sent.",
              details: [result.order.note || "No kitchen note"],
            });
            setManualOrderDrafts((current) => ({
              ...current,
              [draft.visitId]: { visitId: draft.visitId, key: "", lines: [], note: "" },
            }));
            setFeedback({
              message: `Preview: ${result.order.id} accepted for Table ${result.order.table}.`,
              table: result.order.table,
            });
            return result;
          },
          setNoteDraft(number, note) {
            if (!canAct()) return;
            setNoteDrafts((current) => ({ ...current, [number]: note }));
          },
          readyCount: orders.filter((o) => o.status === "Ready").length,
          requestCount: requests.filter((r) => !r.completed).length,
          billCount: tables.filter((table) => table.bill === "requested").length,
          advanceOrder(id) {
            if (!canAct()) return;
            const order = orders.find((o) => o.id === id);
            if (!online || !order || !["Ready", "Picked up"].includes(order.status)) return;
            const status = order.status === "Ready" ? "Picked up" : "Served";
            try {
              dispatch({
                type: "delivery",
                id,
                from: order.status as "Ready" | "Picked up",
                at: Date.now(),
              });
            } catch (cause) {
              setFeedback({
                message: cause instanceof Error ? cause.message : "Unable to update this delivery.",
                table: order.table,
              });
              return;
            }
            recordHistory({
              id: `order:${id}:${status}`,
              type: "order",
              typeLabel: "Order",
              title: status === "Served" ? "Order served" : "Order picked up",
              description: order.items,
              result: status === "Served" ? "served" : "recorded",
              resultLabel: status,
              tableNumber: order.table,
              visitId:
                tables.find((table) => table.number === order.table)?.visitId ?? "Preview visit",
              referenceId: id,
              amount: order.total,
              context:
                status === "Served"
                  ? "Guest received the order in the design preview."
                  : "Picked up from Kitchen; delivery to the table is next.",
              details: [order.note || "No kitchen note"],
            });
            setFeedback({
              message: `Preview: ${id} for Table ${order.table} marked ${status.toLowerCase()}.`,
              table: order.table,
            });
          },
          completeRequest(id) {
            if (!canAct()) return;
            const request = requests.find((r) => r.id === id);
            if (!online || !request || request.completed) return;
            const completedAt = Date.now();
            recordHistory({
              id: `request:${id}:completed:${(request.revision ?? 0) + 1}`,
              type: "service",
              typeLabel: "Service request",
              title: "Guest request completed",
              description: request.label,
              result: "completed",
              resultLabel: "Completed",
              tableNumber: request.table,
              visitId:
                tables.find((table) => table.number === request.table)?.visitId ?? "Preview visit",
              referenceId: id,
              context: "Guest helped in the design preview.",
              details: [request.message],
            });
            setRequests((current) =>
              current.map((r) =>
                r.id === id && !r.completed
                  ? { ...r, completed: true, completedAt, revision: (r.revision ?? 0) + 1 }
                  : r,
              ),
            );
            setFeedback({
              message: `Preview: “${request.label}” completed for Table ${request.table}.`,
              table: request.table,
            });
          },
          reopenRequest(id) {
            if (!canAct()) return;
            const request = requests.find((r) => r.id === id);
            if (!online || !request?.completed) return;
            recordHistory({
              id: `request:${id}:reopened:${(request.revision ?? 0) + 1}`,
              type: "service",
              typeLabel: "Service request",
              title: "Request completion undone",
              description: request.label,
              result: "recorded",
              resultLabel: "Reopened",
              tableNumber: request.table,
              visitId:
                tables.find((table) => table.number === request.table)?.visitId ?? "Preview visit",
              referenceId: id,
              context: "Returned to open guest requests in the design preview.",
              details: [request.message],
            });
            setRequests((current) =>
              current.map((r) =>
                r.id === id && r.completed
                  ? {
                      ...r,
                      completed: false,
                      completedAt: undefined,
                      revision: (r.revision ?? 0) + 1,
                    }
                  : r,
              ),
            );
            setFeedback({
              message: `Preview: “${request.label}” reopened for Table ${request.table}.`,
              table: request.table,
            });
          },
          handoffBill(number) {
            if (!canAct()) return "Bill handoff is no longer assigned to you.";
            if (!online) return "Reconnect before handing off the bill. Your review is preserved.";
            restaurantPreview.refresh();
            const snapshot = restaurantPreview.getSnapshot();
            const table = snapshot.tables.find((entry) => entry.number === number);
            if (!table?.visitId) return "This table visit has ended. Review the current visit.";
            if (table.bill === "settling")
              return "This bill is already with Cashier for settlement.";
            const issue = billHandoffIssue(snapshot, table.visitId);
            if (issue) return issue.message;
            const billHandedOffAt = Date.now();
            try {
              dispatch({
                type: "handoff",
                visitId: table.visitId,
                at: billHandedOffAt,
              });
            } catch (error) {
              return error instanceof Error
                ? error.message
                : "The visit changed. Review its current state before handing off the bill.";
            }
            recordHistory({
              id: `bill:${table.visitId}:handoff`,
              type: "bill",
              typeLabel: "Bill handoff",
              title: "Bill handed to cashier",
              description: "Orders reviewed and new ordering locked",
              result: "handed-off",
              resultLabel: "Handed off",
              tableNumber: number,
              visitId: table.visitId,
              referenceId: table.visitId,
              amount: billableOrderTotal(orders.filter((order) => order.table === number)),
              context: "Preview handoff only. Cashier owns settlement and visit closure.",
              details: [table.note || "No visit note"],
            });
            setFeedback({
              message: `Preview: Table ${number} bill handed to cashier. New ordering is locked.`,
              table: number,
            });
            return null;
          },
          handoffIssue(number) {
            const table = tables.find((entry) => entry.number === number);
            return table?.visitId ? billHandoffIssue(shared, table.visitId) : null;
          },
          cancelBillRequest(number) {
            if (!canAct()) return "Bill handoff is no longer assigned to you.";
            if (!online) return "Reconnect before canceling the bill request.";
            const table = tables.find((entry) => entry.number === number);
            if (!table?.visitId) return "This table visit has ended.";
            try {
              dispatch({
                type: "cancelBill",
                visitId: table.visitId,
                expectedStatus: "requested",
                expectedRevision: table.billRevision ?? 0,
              });
              setFeedback({
                message: `Preview: Table ${number} bill request canceled. Food ordering is open again.`,
                table: number,
              });
              return null;
            } catch (cause) {
              return cause instanceof Error ? cause.message : "Unable to cancel this bill request.";
            }
          },
          saveNote(number, note) {
            if (!canAct()) return;
            if (!online) return;
            const table = tables.find((entry) => entry.number === number);
            if (!table?.visitId || table.note === note) return;
            try {
              dispatch({
                type: "visitNote",
                visitId: table.visitId,
                expectedRevision: table.noteRevision ?? 0,
                note,
              });
            } catch (cause) {
              setFeedback({
                message:
                  cause instanceof Error
                    ? cause.message
                    : "Unable to save this note. Your draft is preserved.",
                table: number,
              });
              return;
            }
            recordHistory({
              id: `note:${table.visitId}:${crypto.randomUUID()}`,
              type: "visit",
              typeLabel: "Visit",
              title: "Visit note updated",
              description: note || "Visit note cleared",
              result: "recorded",
              resultLabel: "Recorded",
              tableNumber: number,
              visitId: table.visitId,
              referenceId: table.visitId,
              context: "Floor team handoff context in the design preview.",
              details: [note || "No visit note"],
            });
            setNoteDrafts((current) => ({ ...current, [number]: note }));
            setFeedback({ message: `Preview: Table ${number} visit note saved.`, table: number });
          },
          startVisit(number, guests) {
            if (!canAct()) return false;
            const table = tables.find((t) => t.number === number);
            if (
              !online ||
              !table ||
              table.enabled === false ||
              table.visitId ||
              !Number.isInteger(guests) ||
              guests < 1 ||
              guests > table.seats
            )
              return false;
            const visitId = `PREVIEW-${number}-${crypto.randomUUID()}`;
            try {
              dispatch({ type: "startVisit", table: number, guests, visitId });
            } catch (cause) {
              setFeedback({
                message: cause instanceof Error ? cause.message : "Unable to start this visit.",
                table: number,
              });
              return false;
            }
            recordHistory({
              id: `visit:${visitId}:opened`,
              type: "visit",
              typeLabel: "Visit",
              title: "Table visit opened",
              description: `${guests} guests seated`,
              result: "recorded",
              resultLabel: "Opened",
              tableNumber: number,
              visitId,
              referenceId: visitId,
              context: "Local design-preview visit only.",
              details: [`Table capacity: ${table.seats}`],
            });
            setFeedback({
              message: `Preview: Visit opened at Table ${number} for ${guests} guests.`,
              table: number,
            });
            return true;
          },
        }}
      >
        {children}
      </FloorPreviewContext.Provider>
    </ActivityProvider>
  );
}

export function useFloorStaffPreview() {
  const context = useContext(FloorPreviewContext);
  if (!context) throw new Error("Floor staff preview requires its provider");
  return context;
}

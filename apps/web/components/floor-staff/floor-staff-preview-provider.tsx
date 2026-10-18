"use client";

import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { ActivityProvider } from "@workspace/ui/components/activity";

import {
  createManualOrderSubmitter,
  type ManualOrderDraft,
  type ManualOrderResult,
} from "@/lib/floor-manual-order";
import { floorStaffActivity } from "@/lib/floor-staff-activity";

import {
  floorDashboardOrders,
  floorDashboardRequests,
  floorDashboardTables,
  type FloorOrder,
  type FloorRequest,
  type FloorTable,
} from "@/data/static/floor-staff-dashboard";
import {
  type FloorHistoryRecord,
  floorHistoryRecords,
  floorHistoryReferenceDate,
} from "@/data/static/floor-staff-history";
import { floorStaffMenu } from "@/data/static/floor-staff-menu";
import {
  type FloorRequestDraft,
  floorRequestMessageLimit,
  floorStaffRequestTypes,
} from "@/data/static/floor-staff-requests";

type FloorPreview = {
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
  previewKitchenStep: (id: string) => void;
  completeRequest: (id: string) => void;
  reopenRequest: (id: string) => void;
  handoffBill: (table: number) => boolean;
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

export function FloorStaffPreviewProvider({ children }: { children: ReactNode }) {
  const [tables, setTables] = useState(floorDashboardTables);
  const [orders, setOrders] = useState(floorDashboardOrders);
  const [requests, setRequests] = useState(floorDashboardRequests);
  const [history, setHistory] = useState(floorHistoryRecords);
  const [requestDrafts, setRequestDrafts] = useState<Record<string, FloorRequestDraft>>({});
  const historySequence = useRef(0);
  const [online, setOnline] = useState(true);
  const [feedback, setFeedback] = useState<FloorPreview["feedback"]>(null);
  const [noteDrafts, setNoteDrafts] = useState<Record<number, string>>({});
  const [manualOrderTable, setManualOrderTable] = useState<number | null>(null);
  const [manualOrderDrafts, setManualOrderDrafts] = useState<Record<string, ManualOrderDraft>>({});
  const [prepareManualOrder] = useState(createManualOrderSubmitter);
  function recordHistory(record: Omit<FloorHistoryRecord, "occurredAt" | "actor">) {
    // Keep the demo on its reference day; these are never operational timestamps.
    const occurredAt = new Date(
      new Date(floorHistoryReferenceDate).getTime() + ++historySequence.current * 1000,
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
      scope="preview:spice-garden:floor-a:floor-staff:demo-user"
      events={activities}
    >
      <FloorPreviewContext.Provider
        value={{
          tables,
          orders,
          requests,
          history,
          requestDrafts,
          setRequestDraft(visitId, draft) {
            setRequestDrafts((current) => ({ ...current, [visitId]: draft }));
          },
          addRequest(number, draft) {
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
            setRequests((current) => [
              ...current,
              {
                id,
                table: number,
                label: type.label,
                image: type.image,
                message,
                minutes: 0,
                completed: false,
              },
            ]);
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
          setManualOrderTable,
          manualOrderDrafts,
          setManualOrderDraft(draft) {
            setManualOrderDrafts((current) => ({ ...current, [draft.visitId]: draft }));
          },
          submitManualOrder(draft) {
            const table = tables.find((entry) => entry.visitId === draft.visitId);
            const result = prepareManualOrder(draft, table, floorStaffMenu, online);
            if (!result.ok) return result;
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
            setOrders((current) =>
              current.some((order) => order.id === result.order.id)
                ? current
                : [...current, result.order],
            );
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
            setNoteDrafts((current) => ({ ...current, [number]: note }));
          },
          readyCount: orders.filter((o) => o.status === "Ready").length,
          requestCount: requests.filter((r) => !r.completed).length,
          billCount: tables.filter((table) => table.bill === "requested").length,
          // Design controls only; floor staff never own kitchen transitions in live operations.
          previewKitchenStep(id) {
            const order = orders.find((entry) => entry.id === id);
            if (!online || !order || !["Accepted", "Preparing"].includes(order.status)) return;
            const status = order.status === "Accepted" ? "Preparing" : "Ready";
            setOrders((current) =>
              current.map((entry) =>
                entry.id === id && entry.status === order.status
                  ? { ...entry, status, readyMinutes: 0 }
                  : entry,
              ),
            );
            setFeedback({
              message: `Design preview: Kitchen marked ${id} ${status.toLowerCase()}. No real kitchen update was sent.`,
              table: order.table,
            });
          },
          advanceOrder(id) {
            const order = orders.find((o) => o.id === id);
            if (!online || !order || !["Ready", "Picked up"].includes(order.status)) return;
            const status = order.status === "Ready" ? "Picked up" : "Served";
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
            const updatedAt = Date.now();
            setOrders((current) =>
              current.map((o) =>
                o.id === id && o.status === order.status
                  ? {
                      ...o,
                      status,
                      ...(status === "Picked up"
                        ? { pickedUpAt: updatedAt }
                        : { servedAt: updatedAt }),
                    }
                  : o,
              ),
            );
            setFeedback({
              message: `Preview: ${id} for Table ${order.table} marked ${status.toLowerCase()}.`,
              table: order.table,
            });
          },
          completeRequest(id) {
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
            const table = tables.find((t) => t.number === number);
            if (
              !online ||
              !table?.visitId ||
              table.bill === "settling" ||
              !orders.some((o) => o.table === number) ||
              orders.some((o) => o.table === number && o.status !== "Served")
            )
              return false;
            const billHandedOffAt = Date.now();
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
              amount: orders
                .filter((order) => order.table === number)
                .reduce((sum, order) => sum + order.total, 0),
              context: "Preview handoff only. Cashier owns settlement and visit closure.",
              details: [table.note || "No visit note"],
            });
            setTables((current) =>
              current.map((t) =>
                t.number === number && t.bill !== "settling"
                  ? { ...t, bill: "settling", billHandedOffAt }
                  : t,
              ),
            );
            setFeedback({
              message: `Preview: Table ${number} bill handed to cashier. New ordering is locked.`,
              table: number,
            });
            return true;
          },
          saveNote(number, note) {
            if (!online) return;
            const table = tables.find((entry) => entry.number === number);
            if (!table?.visitId || table.note === note) return;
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
            setTables((current) =>
              current.map((t) =>
                t.number === number ? { ...t, note, noteRevision: (t.noteRevision ?? 0) + 1 } : t,
              ),
            );
            setNoteDrafts((current) => ({ ...current, [number]: note }));
            setFeedback({ message: `Preview: Table ${number} visit note saved.`, table: number });
          },
          startVisit(number, guests) {
            const table = tables.find((t) => t.number === number);
            if (
              !online ||
              !table ||
              table.visitId ||
              !Number.isInteger(guests) ||
              guests < 1 ||
              guests > table.seats
            )
              return false;
            recordHistory({
              id: `visit:PREVIEW-${number}:opened`,
              type: "visit",
              typeLabel: "Visit",
              title: "Table visit opened",
              description: `${guests} guests seated`,
              result: "recorded",
              resultLabel: "Opened",
              tableNumber: number,
              visitId: `PREVIEW-${number}`,
              referenceId: `PREVIEW-${number}`,
              context: "Local design-preview visit only.",
              details: [`Table capacity: ${table.seats}`],
            });
            setTables((current) =>
              current.map((t) =>
                t.number === number && !t.visitId
                  ? { ...t, guests, minutes: 0, visitId: `PREVIEW-${number}` }
                  : t,
              ),
            );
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

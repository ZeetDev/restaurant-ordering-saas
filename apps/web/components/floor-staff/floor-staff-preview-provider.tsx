"use client";

import { createContext, type ReactNode, useContext, useEffect, useMemo, useState } from "react";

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
import { floorStaffMenu } from "@/data/static/floor-staff-menu";

type FloorPreview = {
  tables: FloorTable[];
  orders: FloorOrder[];
  requests: FloorRequest[];
  online: boolean;
  readyCount: number;
  requestCount: number;
  billCount: number;
  feedback: { message: string; table: number } | null;
  advanceOrder: (id: string) => void;
  completeRequest: (id: string) => void;
  reopenRequest: (id: string) => void;
  handoffBill: (table: number) => boolean;
  noteDrafts: Record<number, string>;
  setNoteDraft: (table: number, note: string) => void;
  saveNote: (table: number, note: string) => void;
  startVisit: (table: number, guests: number) => void;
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
  const [online, setOnline] = useState(true);
  const [feedback, setFeedback] = useState<FloorPreview["feedback"]>(null);
  const [noteDrafts, setNoteDrafts] = useState<Record<number, string>>({});
  const [manualOrderTable, setManualOrderTable] = useState<number | null>(null);
  const [manualOrderDrafts, setManualOrderDrafts] = useState<Record<string, ManualOrderDraft>>({});
  const [prepareManualOrder] = useState(createManualOrderSubmitter);
  const activities = useMemo(
    () => floorStaffActivity(tables, orders, requests),
    [tables, orders, requests],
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
          advanceOrder(id) {
            const order = orders.find((o) => o.id === id);
            if (!online || !order || !["Ready", "Picked up"].includes(order.status)) return;
            const status = order.status === "Ready" ? "Picked up" : "Served";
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
            setTables((current) => current.map((t) => (t.number === number ? { ...t, note } : t)));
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
              return;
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

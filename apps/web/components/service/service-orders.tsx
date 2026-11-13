"use client";

import { useState } from "react";

import {
  ActivityBadge,
  ActivityRecord,
  useActivity,
  useActivityOpened,
} from "@workspace/ui/components/activity";
import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";
import { Notice } from "@workspace/ui/components/notice";
import { Surface } from "@workspace/ui/components/surface";

import { restaurantPreview } from "@/lib/restaurant-preview";
import { serviceAccess } from "@/lib/service-workspace";
import { useRestaurantPreview } from "@/lib/use-restaurant-preview";

import { useFloorStaffPreview } from "@/components/floor-staff/floor-staff-preview-provider";
import {
  FloorMoney,
  FloorOrderItems,
  FloorOrderStatus,
} from "@/components/floor-staff/floor-staff-service-shared";
import { useKitchenPreview } from "@/components/kitchen/kitchen-preview-provider";
import { KitchenRejectDialog } from "@/components/kitchen/kitchen-reject-dialog";
import { PreviewReference } from "@/components/preview-reference";

import type { FloorOrder } from "@/data/static/floor-staff-dashboard";
import type { KitchenTicket } from "@/data/static/kitchen-queue";

export function ServiceOrders({
  staffId,
  orderId,
  opening,
}: {
  staffId: string;
  orderId?: string;
  opening: number;
}) {
  const state = useRestaurantPreview();
  const member = state.staff.find((row) => row.id === staffId);
  const access = serviceAccess(member);
  const floor = useFloorStaffPreview();
  const kitchen = useKitchenPreview();
  const { unseen, acknowledge } = useActivity();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("active");
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [reject, setReject] = useState<KitchenTicket>();
  const visible = floor.orders.filter(
    (order) =>
      (!orderId || order.id === orderId) &&
      (status !== "active" || orderId || !["Served", "Rejected"].includes(order.status)) &&
      `${order.id} table ${order.table} ${order.items}`
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  useActivityOpened(
    visible.map((order) => `order:${order.id}`),
    `service-orders:${staffId}:${orderId ?? "all"}:${status}:${opening}`,
  );

  function advance(order: FloorOrder, rejectionReason?: string) {
    restaurantPreview.refresh();
    const current = restaurantPreview.getSnapshot();
    const allowed = serviceAccess(current.staff.find((row) => row.id === staffId));
    const latest = current.orders.find((row) => row.id === order.id);
    const preparing = ["New", "Accepted", "Preparing"].includes(order.status);
    if (rejectionReason && order.status !== "New") {
      setError(
        "This order is no longer awaiting acceptance. Review its latest status before continuing.",
      );
      return;
    }
    if (
      (preparing ? !allowed.kitchen : !allowed.floor) ||
      !floor.online ||
      !latest ||
      latest.status !== order.status ||
      latest.revision !== order.revision
    ) {
      setError(
        "This order or your responsibilities changed. Review the latest order before continuing.",
      );
      return;
    }
    acknowledge([`order:${order.id}`]);
    setError("");
    if (preparing) {
      const next = rejectionReason
        ? "rejected"
        : order.status === "New"
          ? "accepted"
          : order.status === "Accepted"
            ? "preparing"
            : "ready";
      const issue = kitchen.updateTicket(order.id, next, rejectionReason);
      if (issue) {
        setError(issue);
        return;
      }
    } else floor.advanceOrder(order.id);
    setFeedback(`Order ${order.id} updated in the shared preview.`);
  }

  return (
    <section className="space-y-5" aria-labelledby="service-orders-heading">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="service-orders-heading" className="text-title font-bold">
            Orders in service
          </h2>
          <p className="mt-2 text-body text-muted-foreground">
            Prepare and serve the same orders your team sees in the separate panels.
          </p>
        </div>
        <label className="grid gap-2 text-label">
          Show
          <select
            className="min-h-12 rounded-control border border-input bg-background px-4 text-body"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            <option value="active">Active orders</option>
            <option value="all">All visit orders</option>
          </select>
        </label>
      </div>
      <label className="grid max-w-xl gap-2 text-label" htmlFor="service-order-search">
        Find an order
        <Input
          id="service-order-search"
          type="search"
          value={query}
          placeholder="Order, table or dish"
          onChange={(event) => setQuery(event.target.value)}
        />
      </label>
      {error && (
        <Notice tone="error" role="alert">
          {error}
        </Notice>
      )}
      {feedback && (
        <p role="status" className="text-body text-muted-foreground">
          {feedback}
        </p>
      )}
      {!visible.length && (
        <Surface variant="flat">
          <h3 className="text-heading font-bold">
            {orderId ? "Order not available in this visit" : "No matching orders"}
          </h3>
          <p className="mt-2 text-body text-muted-foreground">
            Clear your search or review another active table.
          </p>
          <Button
            className="mt-4"
            variant="outline"
            onClick={() => {
              setQuery("");
              setStatus("all");
            }}
          >
            Clear filters
          </Button>
        </Surface>
      )}
      <div className="grid min-w-0 items-start gap-4 xl:grid-cols-2">
        {visible.map((order) => {
          const canPrepare =
            access.kitchen && ["New", "Accepted", "Preparing"].includes(order.status);
          const canServe = access.floor && ["Ready", "Picked up"].includes(order.status);
          const pending = unseen.filter((event) => event.id === `order:${order.id}`);
          return (
            <ActivityRecord key={order.id} ids={[`order:${order.id}`]}>
              <Surface variant="flat" className="min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="flex flex-wrap items-center gap-2 text-heading font-bold">
                    Table {order.table}{" "}
                    <span className="text-body font-normal text-muted-foreground">
                      #<PreviewReference id={order.id} />
                    </span>
                    <ActivityBadge
                      count={pending.length}
                      label="unseen order update"
                      onAcknowledge={() => acknowledge([`order:${order.id}`])}
                    />
                  </h3>
                  <FloorOrderStatus status={order.status} />
                </div>
                <div className="mt-5">
                  <FloorOrderItems items={order.items} lines={order.customerOrder?.lines} />
                </div>
                {order.note && (
                  <p className="mt-4 text-body wrap-anywhere whitespace-pre-wrap">
                    <strong>Kitchen note: </strong>
                    {order.note}
                  </p>
                )}
                {order.rejectionReason && (
                  <p className="mt-4 text-body text-restaurant-error-ink">
                    Rejected: {order.rejectionReason}
                  </p>
                )}
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                  <span className="text-label font-semibold">
                    <FloorMoney value={order.total} />
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {canPrepare && order.status === "New" && (
                      <Button
                        variant="outline"
                        disabled={!floor.online || !kitchen.workspaceActive}
                        onClick={() =>
                          setReject(kitchen.tickets.find((row) => row.id === order.id))
                        }
                      >
                        Reject
                      </Button>
                    )}
                    {(canPrepare || canServe) && (
                      <Button
                        disabled={!floor.online || (canPrepare && !kitchen.workspaceActive)}
                        onClick={() => advance(order)}
                      >
                        {order.status === "New"
                          ? "Accept order"
                          : order.status === "Accepted"
                            ? "Start preparing"
                            : order.status === "Preparing"
                              ? "Mark ready"
                              : order.status === "Ready"
                                ? "Pick up"
                                : "Mark served"}
                      </Button>
                    )}
                  </div>
                </div>
                {!canPrepare && !canServe && !["Served", "Rejected"].includes(order.status) && (
                  <p className="mt-3 text-caption text-muted-foreground">
                    {["Ready", "Picked up"].includes(order.status)
                      ? "Floor service handles pickup and serving."
                      : "Kitchen handles acceptance and preparation."}
                  </p>
                )}
              </Surface>
            </ActivityRecord>
          );
        })}
      </div>
      <KitchenRejectDialog
        key={reject?.id ?? "none"}
        ticket={reject}
        onClose={() => setReject(undefined)}
        onConfirm={(ticket, reason) => {
          const order = floor.orders.find((row) => row.id === ticket.id);
          if (!order || order.status !== "New" || order.revision !== ticket.revision) {
            setError("This order changed while you were reviewing it. No rejection was sent.");
            return;
          }
          advance(order, reason);
        }}
      />
    </section>
  );
}

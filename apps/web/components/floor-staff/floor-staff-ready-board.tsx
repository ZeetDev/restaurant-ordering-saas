"use client";

import { type ReactNode, useId, useState } from "react";
import Link from "next/link";

import { DragDropProvider, DragOverlay, useDraggable, useDroppable } from "@dnd-kit/react";
import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";
import {
  ArrowDownWideNarrow,
  ArrowRight,
  ArrowUpRight,
  CheckCheck,
  Clock3,
  GripVertical,
  HandPlatter,
  Info,
  Search,
  Truck,
  X,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { flushSync } from "react-dom";

import type { FloorOrder } from "@/data/static/floor-staff-dashboard";
import { type DeliveryStatus, floorDeliveryLanes } from "@/data/static/floor-staff-ready";

import { useFloorStaffPreview } from "./floor-staff-preview-provider";
import styles from "./floor-staff-ready-board.module.css";
import { FloorCount, FloorPreviewNotice, formatFloorMoney } from "./floor-staff-service-shared";

const laneIcons = { Ready: HandPlatter, "Picked up": Truck, Served: CheckCheck };
type Lane = (typeof floorDeliveryLanes)[number];

function TicketContent({
  order,
  handle,
  onAdvance,
}: {
  order: FloorOrder;
  handle?: ReactNode;
  onAdvance?: () => void;
}) {
  const { online } = useFloorStaffPreview();
  const isReady = order.status === "Ready";
  const isServed = order.status === "Served";

  return (
    <>
      <div className="flex items-start justify-between gap-2 px-4 pt-4 sm:px-5 sm:pt-5">
        <div className="min-w-0">
          <Link
            href={`/floor-staff/tables/${order.table}`}
            className="inline-flex min-h-11 items-center gap-2 rounded-sm text-lg font-bold tracking-tight underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
          >
            Table {order.table}
            <ArrowUpRight aria-hidden="true" className="size-4 text-muted-foreground" />
          </Link>
          <p className="text-xs text-muted-foreground tabular-nums">Order #{order.id}</p>
        </div>
        {handle}
      </div>

      <div className="px-4 pb-4 sm:px-5 sm:pb-5">
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {isReady ? (
            <span className="flex items-center gap-1.5 text-xs/5 text-muted-foreground">
              <Clock3 aria-hidden="true" className="size-3.5" />
              Ready {order.readyMinutes} min ago
            </span>
          ) : (
            <span className="flex items-center gap-1.5 text-xs/5 text-muted-foreground">
              {isServed ? (
                <CheckCheck aria-hidden="true" className="size-3.5" />
              ) : (
                <Truck aria-hidden="true" className="size-3.5" />
              )}
              {isServed ? "Delivered to table" : "On the way to the table"}
            </span>
          )}
        </div>
        <ul aria-label="Order items" className="mt-4 space-y-2">
          {order.items.split(" · ").map((item, index) => {
            const match = item.match(/^(\d+)\s*×\s*(.+)$/);
            return (
              <li key={`${index}-${item}`} className="flex items-start gap-3 text-sm/6">
                {match ? (
                  <>
                    <span className="min-w-6 shrink-0 font-bold text-muted-foreground tabular-nums">
                      {match[1]}
                      <span className="ml-0.5 font-normal">×</span>
                    </span>
                    <span className="font-semibold">{match[2]}</span>
                  </>
                ) : (
                  <span className="font-semibold">{item}</span>
                )}
              </li>
            );
          })}
        </ul>
        {order.note ? (
          <div className="mt-3 flex items-start gap-2 text-xs/5 text-muted-foreground">
            <Info aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
            <p>
              <span className="font-semibold">Kitchen note: </span>
              {order.note}
            </p>
          </div>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-border px-4 py-3 sm:px-5">
        <div className="flex flex-col">
          <span className="text-xs/5 text-muted-foreground">Order total</span>
          <span className="text-xl font-bold tracking-tight tabular-nums">
            {formatFloorMoney(order.total)}
          </span>
        </div>
        {!isServed ? (
          <Button
            className="px-0 text-foreground"
            variant="link"
            size="sm"
            disabled={!online}
            onClick={onAdvance}
            aria-label={`${isReady ? "Pick up" : "Mark served"} order ${order.id} for Table ${order.table}`}
          >
            {isReady ? "Pick up order" : "Mark served"}
            {isReady ? <ArrowRight aria-hidden="true" /> : <CheckCheck aria-hidden="true" />}
          </Button>
        ) : null}
      </div>
    </>
  );
}

function OrderTicket({
  order,
  boardId,
  onAdvance,
}: {
  order: FloorOrder;
  boardId: string;
  onAdvance: () => void;
}) {
  const { online } = useFloorStaffPreview();
  const reducedMotion = useReducedMotion();
  const { ref, handleRef, isDragSource } = useDraggable({
    id: order.id,
    type: order.status,
    disabled: !online || order.status === "Served",
  });
  const nextStatus = order.status === "Ready" ? "Picked up" : "Served";

  return (
    <motion.div
      layout={reducedMotion ? false : "position"}
      initial={false}
      transition={{ duration: reducedMotion ? 0 : 0.2, ease: [0.22, 1, 0.36, 1] }}
    >
      <article
        ref={ref}
        id={`${boardId}-${order.id}`}
        tabIndex={-1}
        aria-label={`Order ${order.id}, Table ${order.table}, ${order.status}`}
        className={styles.ticket}
        data-dragging={isDragSource || undefined}
      >
        <TicketContent
          order={order}
          onAdvance={onAdvance}
          handle={
            order.status !== "Served" ? (
              <Button
                ref={handleRef}
                size="icon-sm"
                variant="ghost"
                disabled={!online}
                className={`${styles.dragHandle} -mr-2 cursor-grab touch-none text-muted-foreground active:cursor-grabbing`}
                aria-label={`Drag order ${order.id} for Table ${order.table} to ${nextStatus}`}
                aria-describedby={`${boardId}-instructions`}
                title={`Drag to ${nextStatus}`}
              >
                <GripVertical aria-hidden="true" className="size-5" />
              </Button>
            ) : null
          }
        />
      </article>
    </motion.div>
  );
}

function DeliveryLane({
  lane,
  orders,
  total,
  selected,
  dragging,
  searching,
  boardId,
  onAdvance,
}: {
  lane: Lane;
  orders: FloorOrder[];
  total: number;
  selected: boolean;
  dragging: FloorOrder | undefined;
  searching: boolean;
  boardId: string;
  onAdvance: (order: FloorOrder) => void;
}) {
  const { online } = useFloorStaffPreview();
  const { ref, isDropTarget } = useDroppable({
    id: lane.status,
    accept: (source) => source.type === lane.accepts,
    disabled: !online || lane.accepts === null,
  });
  const eligible = online && dragging?.status === lane.accepts;
  const Icon = laneIcons[lane.status];
  const headingId = `${boardId}-${lane.status.replaceAll(" ", "-")}-heading`;

  return (
    <section
      ref={ref}
      aria-labelledby={headingId}
      className={styles.lane}
      data-status={lane.status}
      data-selected={selected}
      data-eligible={eligible || undefined}
      data-over={isDropTarget || undefined}
    >
      <div className="mb-4 flex items-start gap-3 border-b border-border px-1 pt-1 pb-4">
        <span className={`${styles.laneIcon} mt-0.5 inline-flex size-5 shrink-0`}>
          <Icon aria-hidden="true" className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <h3 id={headingId} className="text-base font-bold">
              {lane.status}
            </h3>
            <span className="inline-flex min-w-7 items-center justify-end text-sm font-semibold text-muted-foreground tabular-nums">
              <FloorCount value={orders.length} />
              {searching ? (
                <>
                  <span className="mx-1 text-muted-foreground">/</span>
                  <FloorCount value={total} />
                </>
              ) : null}
            </span>
          </div>
          <p
            className={`mt-1 text-xs/5 ${eligible ? "font-semibold text-primary" : "text-muted-foreground"}`}
            role={eligible ? "status" : undefined}
          >
            {eligible
              ? lane.status === "Picked up"
                ? "Drop to pick up"
                : "Drop to mark served"
              : lane.description}
          </p>
        </div>
      </div>
      <div className="space-y-3">
        {orders.map((order) => (
          <OrderTicket
            key={order.id}
            order={order}
            boardId={boardId}
            onAdvance={() => onAdvance(order)}
          />
        ))}
      </div>
      {!orders.length ? (
        <div className="flex min-h-64 flex-col items-center justify-center px-5 py-8 text-center">
          <Icon aria-hidden="true" className="mb-4 size-7 text-muted-foreground" />
          <h4 className="text-sm font-semibold">
            {searching ? "No matching orders" : lane.emptyTitle}
          </h4>
          <p className="mt-2 max-w-60 text-sm/6 text-muted-foreground">
            {searching ? "Try another table number, order ID, or item." : lane.emptyDescription}
          </p>
        </div>
      ) : null}
    </section>
  );
}

export function FloorStaffReadyQueue() {
  const { orders, readyCount, online, advanceOrder } = useFloorStaffPreview();
  const [selected, setSelected] = useState<DeliveryStatus>("Ready");
  const [search, setSearch] = useState("");
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const reducedMotion = useReducedMotion();
  const boardId = useId();
  const query = search
    .trim()
    .toLowerCase()
    .replace(/^#/, "")
    .replace(/^table\s*/, "");
  const dragging = orders.find((order) => order.id === draggingId);
  const visibleOrders = orders.filter(
    (order) =>
      !query ||
      String(order.table) === query ||
      order.id.toLowerCase().includes(query) ||
      order.items.toLowerCase().includes(query),
  );
  const pickedUpCount = orders.filter((order) => order.status === "Picked up").length;

  function moveOrder(order: FloorOrder) {
    if (!online || (order.status !== "Ready" && order.status !== "Picked up")) return;
    const next = order.status === "Ready" ? "Picked up" : "Served";
    // Commit before dnd-kit's drop animation measures the destination ticket.
    flushSync(() => advanceOrder(order.id));
    setAnnouncement(`Order ${order.id} for Table ${order.table} moved to ${next}.`);
    requestAnimationFrame(() => {
      const ticket = document.getElementById(`${boardId}-${order.id}`);
      const focusTarget = ticket?.checkVisibility()
        ? ticket
        : document.getElementById(`${boardId}-filter-${selected.replaceAll(" ", "-")}`);
      focusTarget?.focus({ preventScroll: true });
    });
  }

  return (
    <div className="min-w-0 p-5 sm:p-6 lg:p-8">
      <div className={`${styles.surface} space-y-6`}>
        <FloorPreviewNotice />
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-title font-bold">Ready to serve</h2>
            <p className="mt-1 max-w-xl text-sm/6 text-muted-foreground">
              From kitchen to table. Collect the oldest ready orders first.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge variant="success" size="lg">
              <HandPlatter aria-hidden="true" />
              <FloorCount value={readyCount} /> ready
            </Badge>
            <Badge variant="info" size="lg">
              <Truck aria-hidden="true" />
              <FloorCount value={pickedUpCount} /> on the way
            </Badge>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full sm:max-w-sm">
            <label htmlFor={`${boardId}-search`} className="sr-only">
              Search table, order, or item
            </label>
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              id={`${boardId}-search`}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search table, order, or item"
              className="bg-card pr-12 pl-11"
            />
            {search ? (
              <Button
                size="icon-sm"
                variant="ghost"
                className="absolute top-1/2 right-1 -translate-y-1/2"
                aria-label="Clear search"
                onClick={() => setSearch("")}
              >
                <X aria-hidden="true" />
              </Button>
            ) : null}
          </div>
          <p className="flex items-center gap-2 text-xs/5 text-muted-foreground">
            <ArrowDownWideNarrow aria-hidden="true" className="size-4" />
            Oldest ready first
            <span
              className={`${styles.dragHint} ml-2 items-center gap-1.5 border-l border-border pl-3`}
            >
              <GripVertical aria-hidden="true" className="size-4" />
              Drag to the next stage
            </span>
          </p>
        </div>

        <div className={styles.mobileFilters}>
          <div role="group" aria-label="Delivery status" className="flex flex-wrap gap-2">
            {floorDeliveryLanes.map((lane) => (
              <Button
                key={lane.status}
                id={`${boardId}-filter-${lane.status.replaceAll(" ", "-")}`}
                size="sm"
                variant={selected === lane.status ? "default" : "outline"}
                aria-pressed={selected === lane.status}
                onClick={() => setSelected(lane.status)}
                className="gap-2"
              >
                {lane.status}
                <FloorCount value={orders.filter((order) => order.status === lane.status).length} />
              </Button>
            ))}
          </div>
        </div>

        <p id={`${boardId}-instructions`} className="sr-only">
          Use the drag handle to move an order to the next delivery stage. Press Space or Enter to
          lift, arrow keys to move, Space or Enter to drop, and Escape to cancel. You can also use
          the action button on each order.
        </p>
        <p role="status" aria-atomic="true" className="sr-only">
          {announcement}
        </p>
        <p role="status" aria-atomic="true" className="sr-only">
          {query
            ? `${visibleOrders.filter((order) => order.status !== "Preparing").length} matching delivery orders across all stages.`
            : ""}
        </p>

        <DragDropProvider
          onBeforeDragStart={(event) => {
            if (!online) event.preventDefault();
          }}
          onDragStart={({ operation }) => {
            setDraggingId(String(operation.source?.id ?? ""));
          }}
          onDragEnd={(event) => {
            setDraggingId(null);
            if (event.canceled || !online) return;
            const { source, target } = event.operation;
            const order = orders.find((item) => item.id === source?.id);
            const lane = floorDeliveryLanes.find((item) => item.status === target?.id);
            if (order && lane && lane.accepts === order.status) moveOrder(order);
          }}
        >
          <div className={styles.board}>
            {floorDeliveryLanes.map((lane) => (
              <DeliveryLane
                key={lane.status}
                lane={lane}
                orders={visibleOrders
                  .filter((order) => order.status === lane.status)
                  .sort((a, b) => b.readyMinutes - a.readyMinutes)}
                total={orders.filter((order) => order.status === lane.status).length}
                selected={selected === lane.status}
                dragging={dragging}
                searching={Boolean(query)}
                boardId={boardId}
                onAdvance={moveOrder}
              />
            ))}
          </div>
          <DragOverlay
            className={styles.overlay}
            dropAnimation={
              reducedMotion ? null : { duration: 200, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
            }
          >
            {(source) => {
              const order = orders.find((item) => item.id === source.id);
              return order ? (
                <div className={styles.ticket} aria-hidden="true" inert>
                  <TicketContent order={order} />
                </div>
              ) : null;
            }}
          </DragOverlay>
        </DragDropProvider>
        <p className="flex items-start gap-2 text-xs/5 text-muted-foreground">
          <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          Kitchen controls preparation. Mark served only after delivering to the table.
        </p>
      </div>
    </div>
  );
}

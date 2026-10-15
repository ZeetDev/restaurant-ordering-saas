"use client";

import { type ReactNode, useId, useState } from "react";
import Link from "next/link";

import { DragDropProvider, DragOverlay, useDraggable, useDroppable } from "@dnd-kit/react";
import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";
import { Notice } from "@workspace/ui/components/notice";
import {
  ArrowDownWideNarrow,
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCheck,
  Clock3,
  GripVertical,
  HandPlatter,
  Info,
  PanelsTopLeft,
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
      <div className="flex items-start justify-between gap-2 px-4 pt-3">
        <div className="min-w-0">
          <Link
            href={`/floor-staff/tables/${order.table}`}
            className="inline-flex min-h-11 items-center gap-2 rounded-sm text-lg font-bold tracking-tight underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
          >
            Table {order.table}
            <ArrowUpRight aria-hidden="true" className="size-4 text-muted-foreground" />
          </Link>
          <p className="text-xs/5 text-muted-foreground tabular-nums">Order #{order.id}</p>
        </div>
        {handle}
      </div>

      <div className="px-4 pt-3 pb-4">
        <div className="flex flex-wrap items-center gap-2">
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
        <ul aria-label="Order items" className="mt-3 space-y-1">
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
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-border px-4 py-2">
        <div aria-label={`Order total ${formatFloorMoney(order.total)}`}>
          <span className="text-sm font-semibold tabular-nums">
            {formatFloorMoney(order.total)}
          </span>
        </div>
        {!isServed ? (
          <Button
            className="gap-2 px-3"
            variant="ghost"
            size="sm"
            disabled={!online}
            onClick={onAdvance}
            aria-label={`${isReady ? "Pick up" : "Mark served"} order ${order.id} for Table ${order.table}`}
          >
            {isReady ? "Pick up" : "Mark served"}
            {isReady ? <ArrowRight aria-hidden="true" /> : <CheckCheck aria-hidden="true" />}
          </Button>
        ) : (
          <span className="flex min-h-11 items-center gap-1.5 text-xs text-muted-foreground">
            <CheckCheck aria-hidden="true" className="size-3.5" /> Served
          </span>
        )}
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
      transition={{ duration: reducedMotion ? 0 : 0.25, ease: [0.22, 1, 0.36, 1] }}
      className={styles.ticketPosition}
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
  draggingHeight,
  searching,
  boardId,
  onAdvance,
}: {
  lane: Lane;
  orders: FloorOrder[];
  total: number;
  selected: boolean;
  dragging: FloorOrder | undefined;
  draggingHeight: number | undefined;
  searching: boolean;
  boardId: string;
  onAdvance: (order: FloorOrder) => void;
}) {
  const { online } = useFloorStaffPreview();
  const reducedMotion = useReducedMotion();
  const { ref, isDropTarget } = useDroppable({
    id: lane.status,
    accept: (source) => source.type === lane.accepts,
    disabled: !online || lane.accepts === null,
  });
  const eligible = online && dragging?.status === lane.accepts;
  const Icon = laneIcons[lane.status];
  const headingId = `${boardId}-${lane.status.replaceAll(" ", "-")}-heading`;
  const tickets =
    eligible && isDropTarget && dragging
      ? [...orders, dragging].sort((a, b) => b.readyMinutes - a.readyMinutes)
      : orders;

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
      <div className={styles.laneHeader}>
        <span className={`${styles.laneIcon} inline-flex size-5 shrink-0`}>
          <Icon aria-hidden="true" className="size-4.5" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2.5">
            <h3 id={headingId} className="text-sm font-bold">
              {lane.status}
            </h3>
            <span className={styles.laneCount}>
              <FloorCount value={orders.length} />
              {searching ? (
                <>
                  <span className="mx-1 text-muted-foreground">/</span>
                  <FloorCount value={total} />
                </>
              ) : null}
            </span>
          </div>
          <p className="mt-1 text-xs/5 text-muted-foreground">{lane.description}</p>
        </div>
        {lane.next ? (
          <ArrowRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
        ) : null}
      </div>
      <div className={styles.laneBody} role="region" aria-label={`${lane.status} orders`}>
        <div className={styles.ticketStack}>
          {tickets.map((order) =>
            eligible && isDropTarget && order.id === dragging?.id ? (
              <motion.div
                key={`drop-${order.id}`}
                layout={!reducedMotion}
                className={styles.dropSlot}
                style={{ minHeight: draggingHeight }}
                role="status"
              >
                <Icon aria-hidden="true" className="size-5" />
                <span>Release to {lane.status === "Picked up" ? "pick up" : "mark served"}</span>
                <span className="text-xs font-normal">
                  Table {dragging.table} · #{dragging.id}
                </span>
              </motion.div>
            ) : (
              <OrderTicket
                key={order.id}
                order={order}
                boardId={boardId}
                onAdvance={() => onAdvance(order)}
              />
            ),
          )}
        </div>
        {!orders.length && !(eligible && isDropTarget) ? (
          <div className={styles.emptyLane}>
            <Icon aria-hidden="true" className="mb-3 size-6 text-muted-foreground" />
            <h4 className="text-sm font-semibold">
              {searching ? "No matching orders" : lane.emptyTitle}
            </h4>
            <p className="mt-1.5 max-w-56 text-xs/5 text-muted-foreground">
              {searching ? "Try another table number, order ID, or item." : lane.emptyDescription}
            </p>
          </div>
        ) : null}
      </div>
    </section>
  );
}

export function FloorStaffReadyQueue() {
  const { orders, online, advanceOrder, feedback } = useFloorStaffPreview();
  const [selected, setSelected] = useState<DeliveryStatus>("Ready");
  const [search, setSearch] = useState("");
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [draggingHeight, setDraggingHeight] = useState<number>();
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

  function moveOrder(order: FloorOrder) {
    if (!online || (order.status !== "Ready" && order.status !== "Picked up")) return;
    const next = order.status === "Ready" ? "Picked up" : "Served";
    // Commit before dnd-kit's drop animation measures the destination ticket.
    flushSync(() => advanceOrder(order.id));
    setSelected(next);
    setAnnouncement(`Order ${order.id} for Table ${order.table} moved to ${next}.`);
    requestAnimationFrame(() => {
      const ticket = document.getElementById(`${boardId}-${order.id}`);
      const focusTarget = ticket?.checkVisibility()
        ? ticket
        : document.getElementById(`${boardId}-filter-${next.replaceAll(" ", "-")}`);
      focusTarget?.focus({ preventScroll: true });
    });
  }

  return (
    <div className="min-w-0 p-5 sm:p-6">
      <div className={styles.surface}>
        <FloorPreviewNotice showFeedback={false} />
        <div className={styles.toolbar}>
          <div className="flex items-center gap-2 text-sm font-semibold">
            <PanelsTopLeft aria-hidden="true" className="size-4 text-muted-foreground" />
            <h2>Delivery board</h2>
          </div>
          <div className={styles.search}>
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
              className="pr-12 pl-11"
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
          <p className={styles.sortLabel}>
            <ArrowDownWideNarrow aria-hidden="true" className="size-4" />
            Oldest ready first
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
            const id = String(operation.source?.id ?? "");
            setDraggingId(id);
            setDraggingHeight(
              document.getElementById(`${boardId}-${id}`)?.getBoundingClientRect().height,
            );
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
          <div className={styles.board} data-dragging={Boolean(dragging) || undefined}>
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
                draggingHeight={draggingHeight}
                searching={Boolean(query)}
                boardId={boardId}
                onAdvance={(order) => moveOrder(order)}
              />
            ))}
          </div>
          <DragOverlay
            className={styles.overlay}
            dropAnimation={
              reducedMotion
                ? null
                : async ({ source, element, feedbackElement, translate }) => {
                    // A cross-lane move remounts the ticket. dnd-kit's default animation
                    // retains the removed source element, so resolve the live destination.
                    const destination = document.getElementById(`${boardId}-${source.id}`);
                    const target =
                      destination ??
                      (element instanceof HTMLElement && element.isConnected ? element : null);
                    if (!target || !(feedbackElement instanceof HTMLElement)) return;

                    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

                    if (
                      feedbackElement.hasAttribute("popover") &&
                      !feedbackElement.matches(":popover-open")
                    )
                      feedbackElement.showPopover();
                    const running = feedbackElement
                      .getAnimations()
                      .find(
                        (animation) =>
                          animation.effect instanceof KeyframeEffect &&
                          animation.effect.getKeyframes().some((frame) => "translate" in frame),
                      );
                    running?.pause();
                    const current = feedbackElement.getBoundingClientRect();
                    const final = target.getBoundingClientRect();
                    const [computedX, computedY] = getComputedStyle(feedbackElement)
                      .translate.split(" ")
                      .map(Number.parseFloat);
                    const x = Number.isFinite(computedX) ? computedX! : translate.x;
                    const y = Number.isFinite(computedY) ? computedY! : translate.y;
                    const visibility = target.style.visibility;
                    target.style.visibility = "hidden";
                    const rotation = feedbackElement.querySelector(`.${styles.ticket}`)?.animate(
                      { rotate: ["-2deg", "0deg"] },
                      {
                        duration: 250,
                        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
                        fill: "forwards",
                      },
                    );
                    const animation = feedbackElement.animate(
                      {
                        translate: [
                          `${x}px ${y}px`,
                          `${x + final.left - current.left}px ${y + final.top - current.top}px`,
                        ],
                        minWidth: [`${current.width}px`, `${final.width}px`],
                        maxWidth: [`${current.width}px`, `${final.width}px`],
                        minHeight: [`${current.height}px`, `${final.height}px`],
                        maxHeight: [`${current.height}px`, `${final.height}px`],
                      },
                      { duration: 250, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" },
                    );
                    try {
                      await animation.finished;
                    } catch {
                      // Cancellation still restores the real ticket and lets dnd-kit clean up.
                    } finally {
                      target.style.visibility = visibility;
                      animation.cancel();
                      rotation?.cancel();
                      running?.cancel();
                    }
                  }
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
        {feedback ? (
          <Notice
            tone="success"
            role="status"
            icon={<Check aria-hidden="true" className="size-4" />}
          >
            {feedback.message}
          </Notice>
        ) : null}
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs/5 text-muted-foreground">
          <p className="flex items-start gap-2">
            <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            Kitchen controls preparation. Mark served only after delivering to the table.
          </p>
          <p className={`${styles.dragHint} items-center gap-1.5`}>
            <GripVertical aria-hidden="true" className="size-4" /> Drag a ticket to its next stage
          </p>
        </div>
      </div>
    </div>
  );
}

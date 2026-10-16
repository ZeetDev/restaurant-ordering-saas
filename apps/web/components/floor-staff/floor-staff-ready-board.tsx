"use client";

import { useId, useRef, useState } from "react";
import Link from "next/link";

import { DragDropProvider, DragOverlay, useDraggable, useDroppable } from "@dnd-kit/react";
import {
  useActivity,
  useActivityAcknowledgement,
  useActivityOpened,
} from "@workspace/ui/components/activity";
import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";
import { Notice } from "@workspace/ui/components/notice";
import {
  ArrowDown,
  ArrowDownWideNarrow,
  ArrowRight,
  ArrowUpRight,
  Check,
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
import {
  type DeliveryStatus,
  floorDeliveryLanes,
  floorDeliveryPageSize,
} from "@/data/static/floor-staff-ready";

import { FloorActivityBadge } from "./floor-staff-activity";
import { useFloorStaffPreview } from "./floor-staff-preview-provider";
import styles from "./floor-staff-ready-board.module.css";
import {
  FloorCount,
  FloorOrderItems,
  FloorPreviewNotice,
  formatFloorMoney,
} from "./floor-staff-service-shared";

const laneIcons = { Ready: HandPlatter, "Picked up": Truck, Served: CheckCheck };
type Lane = (typeof floorDeliveryLanes)[number];

function TicketContent({ order, onAdvance }: { order: FloorOrder; onAdvance?: () => void }) {
  const { online } = useFloorStaffPreview();
  const isReady = order.status === "Ready";
  const isServed = order.status === "Served";

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 px-4 pt-2">
        <div className="min-w-0">
          <Link
            href={`/floor-staff/tables/${order.table}`}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-sm text-base font-bold tracking-tight underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
          >
            Table {order.table}
            <ArrowUpRight aria-hidden="true" className="size-4 text-muted-foreground" />
          </Link>
        </div>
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
            {isServed ? "Delivered to table" : "On the way"}
          </span>
        )}
      </div>

      <div className="px-4 pb-4">
        <p className="flex flex-wrap items-center gap-2 text-xs/5 text-muted-foreground tabular-nums">
          Order #{order.id}{" "}
          <FloorActivityBadge id={`order:${order.id}`} interactive={Boolean(onAdvance)} />
        </p>
        <FloorOrderItems items={order.items} className="mt-3" />
        {order.note ? (
          <div className="mt-3 flex items-start gap-2 border-t border-dashed border-border pt-3 text-xs/5 text-muted-foreground">
            <Info aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
            <p>
              <span className="font-semibold">Kitchen note: </span>
              {order.note}
            </p>
          </div>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-border px-4 py-3">
        <div
          className="flex min-h-11 flex-col justify-center"
          aria-label={`Order total ${formatFloorMoney(order.total)}`}
        >
          <span className="text-xs/4 text-muted-foreground">Total</span>
          <span className="text-base/6 font-bold tabular-nums">
            {formatFloorMoney(order.total)}
          </span>
        </div>
        {!isServed ? (
          <Button
            className="gap-2 px-0"
            variant="link"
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
  const { ref, isDragSource } = useDraggable({
    id: order.id,
    type: order.status,
    disabled: !online || order.status === "Served",
  });
  const draggable = online && order.status !== "Served";
  const viewedRef = useRef<HTMLElement>(null);
  useActivityAcknowledgement(viewedRef, [`order:${order.id}`]);

  return (
    <motion.div
      layout={reducedMotion ? false : "position"}
      initial={false}
      transition={{ duration: reducedMotion ? 0 : 0.25, ease: [0.22, 1, 0.36, 1] }}
      className={styles.ticketPosition}
    >
      <article
        ref={(element) => {
          ref(element);
          viewedRef.current = element;
        }}
        id={`${boardId}-${order.id}`}
        tabIndex={draggable ? 0 : -1}
        aria-describedby={draggable ? `${boardId}-instructions` : undefined}
        aria-label={`Order ${order.id}, Table ${order.table}, ${order.status}`}
        className={styles.ticket}
        data-dragging={isDragSource || undefined}
        data-draggable={draggable || undefined}
      >
        <TicketContent order={order} onAdvance={onAdvance} />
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
  limit,
  onLoadMore,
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
  limit: number;
  onLoadMore: () => void;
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
  const visible = orders.slice(0, limit);
  const remaining = Math.max(0, orders.length - visible.length);
  const tickets =
    eligible && isDropTarget && dragging
      ? [...visible, dragging].sort((a, b) => b.readyMinutes - a.readyMinutes)
      : visible;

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
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2.5">
            <h3 id={headingId} className="text-sm font-bold">
              {lane.status}
            </h3>
            <FloorActivityBadge group={`delivery:${lane.status}`} count interactive />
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
      <div
        id={`${headingId}-orders`}
        className={styles.laneBody}
        role="region"
        aria-label={`${lane.status} orders`}
      >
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
      {remaining > 0 ? (
        <div className={styles.laneFooter}>
          <Button
            variant="link"
            size="sm"
            className="w-full gap-2"
            onClick={onLoadMore}
            aria-controls={`${headingId}-orders`}
            aria-label={`Load more ${lane.status.toLowerCase()} orders, ${remaining} remaining`}
          >
            Load more
            <ArrowDown aria-hidden="true" className="size-4" />
            <Badge
              variant="neutral"
              className="ml-1 bg-muted text-foreground dark:bg-muted dark:text-foreground"
            >
              <FloorCount value={remaining} />
            </Badge>
          </Button>
        </div>
      ) : null}
    </section>
  );
}

export function FloorStaffReadyQueue() {
  const { acknowledge } = useActivity();
  const { orders, online, advanceOrder, feedback } = useFloorStaffPreview();
  const [selected, setSelected] = useState<DeliveryStatus>("Ready");
  const [search, setSearch] = useState("");
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [draggingHeight, setDraggingHeight] = useState<number>();
  const [limits, setLimits] = useState<Record<DeliveryStatus, number>>({
    Ready: floorDeliveryPageSize,
    "Picked up": floorDeliveryPageSize,
    Served: floorDeliveryPageSize,
  });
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

  useActivityOpened(
    visibleOrders
      .filter((order) => order.status === selected)
      .sort((a, b) => b.readyMinutes - a.readyMinutes)
      .slice(0, limits[selected])
      .map((order) => `order:${order.id}`),
    `${selected}:${limits[selected]}`,
  );

  function moveOrder(order: FloorOrder) {
    if (!online || (order.status !== "Ready" && order.status !== "Picked up")) return;
    acknowledge([`order:${order.id}`]);
    const next = order.status === "Ready" ? "Picked up" : "Served";
    // Commit before dnd-kit's drop animation measures the destination ticket.
    const destinationIndex = [...visibleOrders.filter((item) => item.status === next), order]
      .sort((a, b) => b.readyMinutes - a.readyMinutes)
      .findIndex((item) => item.id === order.id);
    flushSync(() => {
      // Keep the destination mounted for drop animation and focus, even beyond a loaded batch.
      setLimits((current) => ({
        ...current,
        [next]: Math.max(
          current[next],
          Math.ceil((destinationIndex + 1) / floorDeliveryPageSize) * floorDeliveryPageSize,
        ),
      }));
      advanceOrder(order.id);
    });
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
          <div className="min-w-0">
            <h2 className="text-lg font-bold tracking-tight">Delivery board</h2>
            <p className={styles.sortLabel}>
              <ArrowDownWideNarrow aria-hidden="true" className="size-3.5 shrink-0" />
              Oldest ready first
            </p>
          </div>
          <div className={styles.search} role="search" aria-label="Search delivery orders">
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
                onClick={() => {
                  acknowledge(
                    visibleOrders
                      .filter((order) => order.status === lane.status)
                      .sort((a, b) => b.readyMinutes - a.readyMinutes)
                      .slice(0, limits[lane.status])
                      .map((order) => `order:${order.id}`),
                  );
                  setSelected(lane.status);
                }}
                className="gap-2"
              >
                {lane.status}
                <FloorActivityBadge group={`delivery:${lane.status}`} />
                <FloorCount value={orders.filter((order) => order.status === lane.status).length} />
              </Button>
            ))}
          </div>
        </div>

        <p id={`${boardId}-instructions`} className="sr-only">
          Drag the card background to move an order to the next delivery stage. Links and action
          buttons remain clickable. Focus the card and press Space or Enter to lift, arrow keys to
          move, Space or Enter to drop, and Escape to cancel. You can also use the action button on
          each order.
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
                limit={limits[lane.status]}
                onLoadMore={() =>
                  setLimits((current) => ({
                    ...current,
                    [lane.status]: current[lane.status] + floorDeliveryPageSize,
                  }))
                }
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

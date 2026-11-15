"use client";

import { useEffect, useId, useRef, useState } from "react";

import { ActivityRecord, useActivity, useActivityOpened } from "@workspace/ui/behavior/activity";
import { Badge } from "@workspace/ui/components/m3e/badge";
import { Button } from "@workspace/ui/components/m3e/button";
// @icons done_all local_shipping room_service
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Input } from "@workspace/ui/components/m3e/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@workspace/ui/components/m3e/tabs";

import { previewReferenceSearch } from "@/lib/preview-reference";

import { PreviewReference } from "@/components/preview-reference";
import { DedicatedWorkspaceLink as Link } from "@/components/service/dedicated-workspace-link";

import { type FloorOrder } from "@/data/static/floor-staff-dashboard";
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
  FloorMoney,
  FloorOrderItems,
  FloorPreviewNotice,
} from "./floor-staff-service-shared";

const stageIcons = { Ready: "room_service", "Picked up": "local_shipping", Served: "done_all" };

function compareOrders(stage: DeliveryStatus, a: FloorOrder, b: FloorOrder) {
  if (stage === "Served")
    return (b.servedAt ?? 0) - (a.servedAt ?? 0) || b.readyMinutes - a.readyMinutes;
  if (stage === "Picked up")
    return (a.pickedUpAt ?? 0) - (b.pickedUpAt ?? 0) || b.readyMinutes - a.readyMinutes;
  return b.readyMinutes - a.readyMinutes;
}

function DeliveryTime({ order }: { order: FloorOrder }) {
  const ready = order.status === "Ready";
  const served = order.status === "Served";
  const timestamp = served ? order.servedAt : order.pickedUpAt;
  return (
    <div className={styles.timing}>
      <Badge
        variant={((value: string) =>
          value === "success" || value === "info" || value === "vegetarian" || value === "mild"
            ? "secondary"
            : value === "warning" || value === "medium"
              ? "tertiary"
              : value === "hot" || value === "nonVegetarian"
                ? "destructive"
                : value === "neutral"
                  ? "outline"
                  : "default")(order.status === "Picked up" ? "info" : "success")}
      >
        {ready ? (
          <Icon name="schedule" aria-hidden="true" />
        ) : served ? (
          <Icon name="done_all" aria-hidden="true" />
        ) : (
          <Icon name="local_shipping" aria-hidden="true" />
        )}
        {ready ? (
          <>
            <FloorCount value={order.readyMinutes} /> min
            <span className="sr-only"> since kitchen marked ready</span>
          </>
        ) : (
          order.status
        )}
      </Badge>
      <p className="mt-2 text-xs/5 text-muted-foreground">
        {ready ? (
          "Waiting for pickup"
        ) : timestamp ? (
          <time dateTime={new Date(timestamp).toISOString()}>
            {served ? "Served" : "Picked up"}{" "}
            {new Date(timestamp).toLocaleTimeString("en-IN", {
              hour: "numeric",
              minute: "2-digit",
            })}
          </time>
        ) : served ? (
          "Delivered to table"
        ) : (
          "On the way to table"
        )}
      </p>
    </div>
  );
}

export function FloorStaffReadyQueue() {
  const { acknowledge } = useActivity();
  const { orders, online, advanceOrder } = useFloorStaffPreview();
  const [selected, setSelected] = useState<DeliveryStatus>("Ready");
  const [search, setSearch] = useState("");
  const [limits, setLimits] = useState<Record<DeliveryStatus, number>>({
    Ready: floorDeliveryPageSize,
    "Picked up": floorDeliveryPageSize,
    Served: floorDeliveryPageSize,
  });
  const [lastMove, setLastMove] = useState<{
    id: string;
    from: DeliveryStatus;
    to: DeliveryStatus;
  } | null>(null);
  const [focusOrder, setFocusOrder] = useState<string | null>(null);
  const receiptRef = useRef<HTMLDivElement>(null);
  const queueId = useId();
  const query = search
    .trim()
    .toLowerCase()
    .replace(/^#/, "")
    .replace(/^table\s*/, "");
  const matches = (order: FloorOrder) =>
    !query ||
    String(order.table) === query ||
    previewReferenceSearch(order.id).toLowerCase().includes(query) ||
    order.items.toLowerCase().includes(query) ||
    order.note?.toLowerCase().includes(query);
  const ordersForStage = (stage: DeliveryStatus) =>
    orders
      .filter((order) => order.status === stage && matches(order))
      .sort((a, b) => compareOrders(stage, a, b));
  const filtered = ordersForStage(selected);
  const visible = filtered.slice(0, limits[selected]);
  const remaining = Math.max(0, filtered.length - visible.length);
  const receipt =
    lastMove?.from === selected
      ? orders.find(
          (order) => order.id === lastMove.id && order.status === lastMove.to && matches(order),
        )
      : undefined;
  const rows = receipt
    ? [...visible, receipt].sort((a, b) => compareOrders(selected, a, b))
    : visible;
  const lane = floorDeliveryLanes.find((item) => item.status === selected)!;
  const emptyIconName = stageIcons[selected];

  useActivityOpened(
    visible.map((order) => `order:${order.id}`),
    `${selected}:${limits[selected]}`,
  );

  useEffect(() => {
    if (lastMove) receiptRef.current?.focus({ preventScroll: true });
  }, [lastMove]);
  useEffect(() => {
    if (focusOrder)
      document.getElementById(`${queueId}-${focusOrder}`)?.focus({ preventScroll: true });
  }, [focusOrder, queueId]);

  function changeStage(value: string) {
    setLastMove(null);
    setFocusOrder(null);
    setSelected(value as DeliveryStatus);
  }

  function moveOrder(order: FloorOrder) {
    if (!online || (order.status !== "Ready" && order.status !== "Picked up")) return;
    acknowledge([`order:${order.id}`]);
    advanceOrder(order.id);
    setFocusOrder(null);
    setLastMove({
      id: order.id,
      from: order.status,
      to: order.status === "Ready" ? "Picked up" : "Served",
    });
  }

  function openDestination() {
    if (!lastMove) return;
    const index = ordersForStage(lastMove.to).findIndex((order) => order.id === lastMove.id);
    setLimits((current) => ({
      ...current,
      [lastMove.to]: Math.max(
        current[lastMove.to],
        Math.ceil((index + 1) / floorDeliveryPageSize) * floorDeliveryPageSize,
      ),
    }));
    changeStage(lastMove.to);
    setFocusOrder(lastMove.id);
  }

  return (
    <div className="p-5 sm:p-6 lg:p-8">
      <div className={styles.surface}>
        <FloorPreviewNotice showFeedback={false} />
        <Tabs value={selected} onValueChange={changeStage}>
          <div className={styles.toolbar}>
            <TabsList aria-label="Delivery status" variant={"segmented"}>
              {floorDeliveryLanes.map((stage) => {
                const iconName = stageIcons[stage.status];
                return (
                  <TabsTrigger
                    key={stage.status}
                    value={stage.status}
                    onClick={() =>
                      acknowledge(
                        ordersForStage(stage.status)
                          .slice(0, limits[stage.status])
                          .map((order) => `order:${order.id}`),
                      )
                    }
                  >
                    <Icon name={iconName} aria-hidden="true" />
                    {stage.status}
                    <span className={styles.tabCount}>
                      <FloorCount
                        value={orders.filter((order) => order.status === stage.status).length}
                      />
                    </span>
                    <FloorActivityBadge group={`delivery:${stage.status}`}></FloorActivityBadge>
                  </TabsTrigger>
                );
              })}
            </TabsList>
            <div className={styles.search} role="search" aria-label="Search delivery orders">
              <label htmlFor={`${queueId}-search`} className="sr-only">
                Search table, order, or item
              </label>
              <Icon
                name="search"
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                id={`${queueId}-search`}
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search table, order, or item"
              ></Input>
              {search && (
                <Button
                  aria-label="Clear order search"
                  onClick={() => setSearch("")}
                  variant={"ghost"}
                  size={"icon"}
                >
                  <Icon name="close" aria-hidden="true" />
                </Button>
              )}
            </div>
          </div>
          <div className={styles.queueContext}>
            <p className="flex items-center gap-2">
              <Icon name="sort" aria-hidden="true" className="size-4" />
              {selected === "Ready"
                ? "Oldest ready orders first"
                : selected === "Picked up"
                  ? "Oldest pickups first"
                  : "Most recently served first"}
            </p>
            <p role="status" aria-atomic="true">
              {remaining ? (
                <>
                  Showing <FloorCount value={visible.length} /> of{" "}
                  <FloorCount value={filtered.length} /> orders
                </>
              ) : (
                <>
                  <FloorCount value={filtered.length} />{" "}
                  {filtered.length === 1 ? "order" : "orders"}
                  {query
                    ? " found"
                    : selected === "Ready"
                      ? " ready for pickup"
                      : selected === "Picked up"
                        ? " on the way"
                        : " served"}
                </>
              )}
            </p>
          </div>
          {floorDeliveryLanes.map((stage) => (
            <TabsContent key={stage.status} value={stage.status}>
              <section className={styles.queue} aria-label={`${stage.status} orders`}>
                {rows.length ? (
                  <>
                    <div className={styles.columnLabels} aria-hidden="true">
                      <span>Table & order</span>
                      <span>Items to deliver</span>
                      <span>{selected === "Ready" ? "Ready for" : "Delivery status"}</span>
                      <span />
                    </div>
                    <ul
                      id={`${queueId}-orders-${stage.status.replaceAll(" ", "-")}`}
                      className="divide-y divide-border"
                    >
                      {rows.map((order) => (
                        <li key={order.id}>
                          {receipt?.id === order.id ? (
                            <div ref={receiptRef} tabIndex={-1} className={styles.receipt}>
                              <span className={styles.receiptIcon}>
                                {lastMove?.to === "Served" ? (
                                  <Icon name="done_all" aria-hidden="true" className="size-5" />
                                ) : (
                                  <Icon
                                    name="local_shipping"
                                    aria-hidden="true"
                                    className="size-5"
                                  />
                                )}
                              </span>
                              <div className="min-w-0 flex-1" role="status">
                                <p className="text-base font-semibold">
                                  Order #<PreviewReference id={order.id} />{" "}
                                  {lastMove?.to === "Served" ? "served" : "picked up"}
                                </p>
                                <p className="mt-1 text-sm/6 text-muted-foreground">
                                  {lastMove?.to === "Served"
                                    ? `Table ${order.table} has received this order.`
                                    : `Deliver to Table ${order.table}, then mark the order served.`}
                                </p>
                              </div>
                              <Button onClick={openDestination} variant={"outline"}>
                                View {lastMove?.to === "Served" ? "served" : "picked up"}
                                <Icon name="arrow_forward" aria-hidden="true" />
                              </Button>
                            </div>
                          ) : (
                            <ActivityRecord ids={[`order:${order.id}`]}>
                              <article
                                id={`${queueId}-${order.id}`}
                                tabIndex={-1}
                                className={styles.row}
                                aria-label={`Order ${order.id}, Table ${order.table}, ${order.status}`}
                              >
                                <div className={styles.table}>
                                  <h2>
                                    <Link
                                      href={`/floor-staff/tables/${order.table}`}
                                      className={styles.tableLink}
                                    >
                                      Table {order.table}
                                      <Icon
                                        name="north_east"
                                        aria-hidden="true"
                                        className="size-4 text-muted-foreground"
                                      />
                                    </Link>
                                  </h2>
                                  <p className="flex flex-wrap items-center gap-2 text-xs/5 text-muted-foreground">
                                    #<PreviewReference id={order.id} />
                                    <FloorActivityBadge
                                      id={`order:${order.id}`}
                                      interactive
                                    ></FloorActivityBadge>
                                  </p>
                                </div>
                                <div className={styles.items}>
                                  <FloorOrderItems
                                    items={order.items}
                                    lines={order.customerOrder?.lines}
                                    size="lg"
                                  />
                                  {order.note && (
                                    <p className={styles.note}>
                                      <Icon
                                        name="info"
                                        aria-hidden="true"
                                        className="mt-1 size-4 shrink-0"
                                      />
                                      <span className="min-w-0 wrap-anywhere">
                                        <span className="font-semibold">Kitchen note: </span>
                                        {order.note}
                                      </span>
                                    </p>
                                  )}
                                </div>
                                <DeliveryTime order={order} />
                                <div className={styles.actions}>
                                  <div className={styles.amount}>
                                    <span className="text-xs text-muted-foreground">
                                      Order total
                                    </span>
                                    <span className="text-base font-semibold tabular-nums">
                                      <FloorMoney value={order.total} />
                                    </span>
                                  </div>
                                  {order.status === "Served" ? (
                                    <span className={styles.served}>
                                      <Icon name="done_all" aria-hidden="true" className="size-4" />
                                      Guest served
                                    </span>
                                  ) : (
                                    <Button
                                      disabled={!online}
                                      aria-label={`${order.status === "Ready" ? "Pick up" : "Mark served"} order ${order.id} for Table ${order.table}`}
                                      onClick={() => moveOrder(order)}
                                      variant={"outline"}
                                    >
                                      {order.status === "Ready" ? (
                                        <Icon name="room_service" aria-hidden="true" />
                                      ) : (
                                        <Icon name="done_all" aria-hidden="true" />
                                      )}
                                      {order.status === "Ready" ? "Pick up order" : "Mark served"}
                                    </Button>
                                  )}
                                </div>
                              </article>
                            </ActivityRecord>
                          )}
                        </li>
                      ))}
                    </ul>
                    {remaining > 0 && (
                      <div className={styles.loadMore}>
                        <Button
                          onClick={() =>
                            setLimits((current) => ({
                              ...current,
                              [selected]: current[selected] + floorDeliveryPageSize,
                            }))
                          }
                          aria-controls={`${queueId}-orders-${selected.replaceAll(" ", "-")}`}
                          variant={"outline"}
                        >
                          Load more
                          <Icon name="arrow_downward" aria-hidden="true" />
                          <span className="text-muted-foreground">
                            <FloorCount value={remaining} /> remaining
                          </span>
                        </Button>
                      </div>
                    )}
                  </>
                ) : (
                  <div className={styles.empty}>
                    <span className={styles.emptyIcon}>
                      {query ? (
                        <Icon name="search" aria-hidden="true" className="size-6" />
                      ) : (
                        <Icon name={emptyIconName} aria-hidden="true" className="size-6" />
                      )}
                    </span>
                    <h2 className="text-title-large font-bold">
                      {query ? "No matching orders" : lane.emptyTitle}
                    </h2>
                    <p className="mt-2 max-w-sm text-sm/6 text-muted-foreground">
                      {query
                        ? "Try a table number, order ID, item, or kitchen note."
                        : lane.emptyDescription}
                    </p>
                    {query && (
                      <Button onClick={() => setSearch("")} variant={"outline"}>
                        Clear search
                      </Button>
                    )}
                  </div>
                )}
              </section>
            </TabsContent>
          ))}
        </Tabs>
        <p className="flex items-start gap-2 text-xs/5 text-muted-foreground">
          <Icon name="info" aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <span className="min-w-0">
            Kitchen controls preparation. Pick up ready orders, deliver them to the table, then mark
            served.
          </span>
        </p>
      </div>
    </div>
  );
}

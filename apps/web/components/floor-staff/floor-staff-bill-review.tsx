"use client";

import { useState } from "react";

import {
  IconArrowRight,
  IconArrowUpRight,
  IconChecks,
  IconClockHour3,
  IconInfoCircle,
  IconLock,
  IconMessage,
  IconX,
} from "@tabler/icons-react";
import { ActivityRecord, useActivity, useActivityOpened } from "@workspace/ui/behavior/activity";
import {
  Alert as NativeM3Alert,
  AlertDescription as NativeM3AlertDescription,
  AlertTitle as NativeM3AlertTitle,
} from "@workspace/ui/components/m3e/alert";
import { Badge } from "@workspace/ui/components/m3e/badge";
import { Button } from "@workspace/ui/components/m3e/button";
import { Checkbox as NativeM3Checkbox } from "@workspace/ui/components/m3e/checkbox";

import { billableOrderTotal } from "@/lib/order-pricing";

import { PreviewReference } from "@/components/preview-reference";
import { DedicatedWorkspaceLink as Link } from "@/components/service/dedicated-workspace-link";

import { type FloorOrder, type FloorTable } from "@/data/static/floor-staff-dashboard";

import { FloorActivityBadge } from "./floor-staff-activity";
import styles from "./floor-staff-bill-queue.module.css";
import { useFloorStaffPreview } from "./floor-staff-preview-provider";
import {
  FloorCount,
  FloorMoney,
  FloorOrderItems,
  FloorOrderStatus,
} from "./floor-staff-service-shared";

export function FloorStaffBillReview({
  table,
  orders,
  onClose,
  onHandedOff,
}: {
  table: FloorTable;
  orders: FloorOrder[];
  onClose: () => void;
  onHandedOff: () => void;
}) {
  const { online, handoffBill, handoffIssue } = useFloorStaffPreview();
  const { acknowledge } = useActivity();
  const [guestReady, setGuestReady] = useState(false);
  const [error, setError] = useState("");
  const locked = table.bill === "settling";
  const total = billableOrderTotal(orders);
  const unserved = orders.filter((order) => !["Served", "Rejected"].includes(order.status)).length;
  const blocker = handoffIssue(table.number);
  const canHandoff = orders.length > 0 && unserved === 0 && !blocker;

  useActivityOpened(
    [`bill:${table.number}`, ...orders.map((order) => `order:${order.id}`)],
    `bill-review:${table.visitId}`,
  );

  return (
    <section
      id={`bill-review-${table.number}`}
      aria-labelledby={`bill-review-title-${table.number}`}
      className={styles.review}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.stopPropagation();
          onClose();
        }
      }}
    >
      <header className={styles.reviewHeader}>
        <div>
          <h3 id={`bill-review-title-${table.number}`} className="text-title-large font-bold">
            {locked ? "Bill details" : "Review before handoff"}
          </h3>
          <p className="mt-1 text-sm/6 text-muted-foreground">
            Table {table.number} · {table.visitId}
          </p>
        </div>
        <div className={styles.reviewHeaderActions}>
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
                      : "default")(locked ? "info" : canHandoff ? "success" : "warning")}
          >
            {locked ? (
              <IconLock aria-hidden="true" />
            ) : canHandoff ? (
              <IconChecks aria-hidden="true" />
            ) : (
              <IconClockHour3 aria-hidden="true" />
            )}
            {locked ? "With cashier" : canHandoff ? "Ready for handoff" : "Needs attention"}
          </Badge>
          <Button
            aria-label={`Close bill review for Table ${table.number}`}
            onClick={onClose}
            variant={"ghost"}
            size={"icon"}
          >
            <IconX aria-hidden="true" />
          </Button>
        </div>
      </header>
      <div className={styles.orders}>
        <div className={styles.ordersHeading}>
          <h4 className="text-base font-bold">Orders in this visit</h4>
          <span className="text-xs/5 text-muted-foreground">
            <FloorCount value={orders.length} /> {orders.length === 1 ? "order" : "orders"}
          </span>
        </div>
        {orders.length ? (
          <ul className={styles.orderList}>
            {orders.map((order) => (
              <li key={order.id} className={styles.order}>
                <ActivityRecord ids={[`order:${order.id}`]}>
                  <div className={styles.orderHeader}>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold">
                        #<PreviewReference id={order.id} />
                      </span>
                      <FloorOrderStatus status={order.status} />
                      <FloorActivityBadge id={`order:${order.id}`} interactive></FloorActivityBadge>
                    </div>
                    <span className="text-sm font-semibold tabular-nums">
                      <span className="sr-only">Order total </span>
                      <FloorMoney value={order.total} />
                    </span>
                  </div>
                  <FloorOrderItems
                    items={order.items}
                    lines={order.customerOrder?.lines}
                    className={styles.reviewItems}
                  />
                  {order.note && (
                    <p className="mt-3 text-sm/6 wrap-anywhere text-muted-foreground">
                      <span className="font-semibold">Order note: </span>
                      {order.note}
                    </p>
                  )}
                </ActivityRecord>
              </li>
            ))}
          </ul>
        ) : (
          <p className="py-5 text-sm/6 text-muted-foreground">
            There are no food orders in this visit yet.
          </p>
        )}
        {table.note && (
          <div className={styles.visitNote}>
            <IconMessage
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0 text-muted-foreground"
            />
            <div>
              <p className="text-xs font-semibold">Visit note</p>
              <p className="mt-1 text-sm/6 wrap-anywhere text-muted-foreground">{table.note}</p>
            </div>
          </div>
        )}
      </div>
      <footer className={styles.confirmation}>
        <div className={styles.total}>
          <div>
            <h4 className="text-base font-bold">Visit total</h4>
            <p className="mt-1 text-xs/5 text-muted-foreground">Across all orders in this visit</p>
          </div>
          <span className={styles.totalAmount}>
            <FloorMoney value={total} />
          </span>
        </div>
        {locked ? (
          <NativeM3Alert variant={"info"} role={"status"}>
            {<IconLock aria-hidden="true" className="size-4" />}
            <NativeM3AlertTitle>{"With cashier for settlement"}</NativeM3AlertTitle>
            <NativeM3AlertDescription>
              New food ordering is locked. Cashier handles payment and visit closure; guest service
              can continue.
            </NativeM3AlertDescription>
          </NativeM3Alert>
        ) : (
          <>
            <p id={`bill-lock-help-${table.number}`} className={styles.lockExplanation}>
              <IconLock aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              <span>
                Handoff locks new food orders. Cashier takes payment and closes the visit.
              </span>
            </p>
            {!canHandoff && (
              <NativeM3Alert variant={"tertiary"} role={"status"}>
                {<IconInfoCircle aria-hidden="true" className="size-4" />}
                <NativeM3AlertDescription>
                  {blocker ? (
                    blocker.message
                  ) : unserved > 0 ? (
                    <>
                      Serve <FloorCount value={unserved} /> outstanding{" "}
                      {unserved === 1 ? "order" : "orders"} before handoff.
                    </>
                  ) : (
                    "A bill can be handed off after this visit has food orders."
                  )}
                  <Link
                    href={blocker?.href ?? `/floor-staff/tables/${table.number}`}
                    className={styles.recoveryLink}
                  >
                    {blocker?.action ?? "Open table"}{" "}
                    <IconArrowUpRight aria-hidden="true" className="size-4" />
                  </Link>
                </NativeM3AlertDescription>
              </NativeM3Alert>
            )}
            <label className={styles.guestConfirmation} data-checked={guestReady}>
              <NativeM3Checkbox
                checked={guestReady}
                disabled={!canHandoff}
                onCheckedChange={(checked) => {
                  setGuestReady(checked);
                  setError("");
                }}
                aria-describedby={`bill-lock-help-${table.number}`}
              />
              <span>
                <span className="block font-semibold">The guest is ready to settle</span>
                <span className="mt-1 block text-xs/5 text-muted-foreground">
                  Confirm before sending this bill to cashier.
                </span>
              </span>
            </label>
            {!online && (
              <p role="status" className="text-sm/6 text-muted-foreground">
                Reconnect to send the bill. Your review is preserved.
              </p>
            )}
            {error && (
              <NativeM3Alert variant={"destructive"} role={"alert"}>
                <NativeM3AlertDescription>{error}</NativeM3AlertDescription>
              </NativeM3Alert>
            )}
            <div className={styles.reviewActions}>
              <Button onClick={onClose} variant={"link"}>
                Keep visit open
              </Button>
              <Button
                disabled={!online || !canHandoff || !guestReady}
                aria-describedby={`bill-lock-help-${table.number}`}
                onClick={() => {
                  acknowledge([`bill:${table.number}`]);
                  const message = handoffBill(table.number);
                  setError(message ?? "");
                  if (!message) onHandedOff();
                }}
              >
                Send to cashier <IconArrowRight aria-hidden="true" />
              </Button>
            </div>
          </>
        )}
      </footer>
    </section>
  );
}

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
import { ActivityRecord, useActivity, useActivityOpened } from "@workspace/ui/components/activity";
import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import { Notice } from "@workspace/ui/components/notice";

import { billableOrderTotal } from "@/lib/order-pricing";

import { PreviewReference } from "@/components/preview-reference";
import { DedicatedWorkspaceLink as Link } from "@/components/service/dedicated-workspace-link";

import type { FloorOrder, FloorTable } from "@/data/static/floor-staff-dashboard";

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
          <h3 id={`bill-review-title-${table.number}`} className="text-heading font-bold">
            {locked ? "Bill details" : "Review before handoff"}
          </h3>
          <p className="mt-1 text-sm/6 text-muted-foreground">
            Table {table.number} · {table.visitId}
          </p>
        </div>
        <div className={styles.reviewHeaderActions}>
          <Badge size="lg" variant={locked ? "info" : canHandoff ? "success" : "warning"}>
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
            variant="ghost"
            size="icon-sm"
            aria-label={`Close bill review for Table ${table.number}`}
            onClick={onClose}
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
                      <FloorActivityBadge id={`order:${order.id}`} interactive />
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
          <Notice
            tone="info"
            icon={<IconLock aria-hidden="true" className="size-4" />}
            title="With cashier for settlement"
          >
            New food ordering is locked. Cashier handles payment and visit closure; guest service
            can continue.
          </Notice>
        ) : (
          <>
            <p id={`bill-lock-help-${table.number}`} className={styles.lockExplanation}>
              <IconLock aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              <span>
                Handoff locks new food orders. Cashier takes payment and closes the visit.
              </span>
            </p>
            {!canHandoff && (
              <Notice
                tone="warning"
                icon={<IconInfoCircle aria-hidden="true" className="size-4" />}
              >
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
              </Notice>
            )}
            <label className={styles.guestConfirmation} data-checked={guestReady}>
              <input
                type="checkbox"
                checked={guestReady}
                disabled={!canHandoff}
                onChange={(event) => {
                  setGuestReady(event.target.checked);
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
              <Notice tone="error" role="alert">
                {error}
              </Notice>
            )}
            <div className={styles.reviewActions}>
              <Button variant="link" onClick={onClose}>
                Keep visit open
              </Button>
              <Button
                size="lg"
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

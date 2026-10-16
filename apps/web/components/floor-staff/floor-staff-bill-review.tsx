"use client";

import { useState } from "react";
import Link from "next/link";

import { ActivityRecord, useActivity, useActivityOpened } from "@workspace/ui/components/activity";
import { Button } from "@workspace/ui/components/button";
import { Notice } from "@workspace/ui/components/notice";
import { ArrowRight, ArrowUpRight, Info, LockKeyhole, X } from "lucide-react";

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
  const { online, handoffBill } = useFloorStaffPreview();
  const { acknowledge } = useActivity();
  const [guestReady, setGuestReady] = useState(false);
  const [error, setError] = useState("");
  const locked = table.bill === "settling";
  const total = orders.reduce((sum, order) => sum + order.total, 0);
  const unserved = orders.filter((order) => order.status !== "Served").length;
  const canHandoff = orders.length > 0 && unserved === 0;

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
      <div className={styles.reviewHeader}>
        <div>
          <h3 id={`bill-review-title-${table.number}`} className="text-heading font-bold">
            {locked ? "Bill details" : "Review before handoff"}
          </h3>
          <p className="mt-1 text-sm/6 text-muted-foreground">
            Table {table.number} · {table.visitId}
          </p>
        </div>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={`Close bill review for Table ${table.number}`}
          onClick={onClose}
        >
          <X aria-hidden="true" />
        </Button>
      </div>
      <div className={styles.reviewBody}>
        <div className={styles.orders}>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-sm font-semibold">Orders in this visit</h4>
            <span className="text-xs text-muted-foreground">
              <FloorCount value={orders.length} /> {orders.length === 1 ? "order" : "orders"}
            </span>
          </div>
          {orders.length ? (
            <ul className="divide-y divide-border">
              {orders.map((order) => (
                <li key={order.id} className="py-4 first:pt-0 last:pb-0">
                  <ActivityRecord ids={[`order:${order.id}`]}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                        #{order.id}
                        <FloorOrderStatus status={order.status} />
                        <FloorActivityBadge id={`order:${order.id}`} interactive />
                      </span>
                      <span className="text-sm font-semibold tabular-nums">
                        <FloorMoney value={order.total} />
                      </span>
                    </div>
                    <FloorOrderItems items={order.items} className="mt-3" />
                  </ActivityRecord>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm/6 text-muted-foreground">
              There are no food orders in this visit yet.
            </p>
          )}
          {table.note && (
            <div className={styles.visitNote}>
              <span className="text-xs font-semibold">Visit note</span>
              <p className="mt-1 text-sm/6 wrap-anywhere text-muted-foreground">{table.note}</p>
            </div>
          )}
        </div>
        <div className={styles.confirmation}>
          <div className={styles.total}>
            <span className="text-sm font-semibold">Visit total</span>
            <span className="text-title font-bold tabular-nums">
              <FloorMoney value={total} />
            </span>
          </div>
          {locked ? (
            <div className="space-y-3">
              <p className="flex items-center gap-2 text-sm font-semibold text-restaurant-info">
                <LockKeyhole aria-hidden="true" className="size-4" />
                Ordering locked
              </p>
              <p className="text-sm/6 text-muted-foreground">
                This bill is with cashier for payment and visit closure. Guest service can continue.
              </p>
            </div>
          ) : (
            <>
              <p
                id={`bill-lock-help-${table.number}`}
                className="flex items-start gap-2 text-sm/6 text-muted-foreground"
              >
                <LockKeyhole aria-hidden="true" className="mt-1 size-4 shrink-0" />
                <span>
                  Sending this bill locks new food orders. Cashier takes payment and closes the
                  visit.
                </span>
              </p>
              {!canHandoff && (
                <Notice tone="warning" icon={<Info aria-hidden="true" className="size-4" />}>
                  {unserved > 0 ? (
                    <>
                      Serve <FloorCount value={unserved} /> outstanding{" "}
                      {unserved === 1 ? "order" : "orders"} before handoff.
                    </>
                  ) : (
                    "A bill can be handed off after this visit has food orders."
                  )}
                  <Link
                    href={`/floor-staff/tables/${table.number}`}
                    className={styles.recoveryLink}
                  >
                    Open table <ArrowUpRight aria-hidden="true" className="size-3.5" />
                  </Link>
                </Notice>
              )}
              <label className={styles.guestConfirmation}>
                <input
                  type="checkbox"
                  checked={guestReady}
                  disabled={!canHandoff}
                  onChange={(event) => setGuestReady(event.target.checked)}
                  aria-describedby={`bill-lock-help-${table.number}`}
                />
                <span>The guest is ready to settle this bill</span>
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
              <Button
                className="w-full"
                disabled={!online || !canHandoff || !guestReady}
                aria-describedby={`bill-lock-help-${table.number}`}
                onClick={() => {
                  acknowledge([`bill:${table.number}`]);
                  if (handoffBill(table.number)) onHandedOff();
                  else
                    setError(
                      "The bill could not be sent. Check the connection and outstanding orders, then try again.",
                    );
                }}
              >
                Send to cashier <ArrowRight aria-hidden="true" />
              </Button>
              <Button variant="ghost" className="w-full" onClick={onClose}>
                Keep visit open
              </Button>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

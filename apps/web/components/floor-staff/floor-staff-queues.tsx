"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";

import { ActivityRecord, useActivity, useActivityOpened } from "@workspace/ui/behavior/activity";
import { Badge } from "@workspace/ui/components/m3e/badge";
import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Input } from "@workspace/ui/components/m3e/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@workspace/ui/components/m3e/tabs";

import { billableOrderTotal } from "@/lib/order-pricing";

import { DedicatedWorkspaceLink as Link } from "@/components/service/dedicated-workspace-link";

import { floorBillHandoffImage } from "@/data/static/floor-staff";
import { type FloorTable } from "@/data/static/floor-staff-dashboard";

import { FloorActivityBadge } from "./floor-staff-activity";
import styles from "./floor-staff-bill-queue.module.css";
import { FloorStaffBillReview } from "./floor-staff-bill-review";
import { useFloorStaffPreview } from "./floor-staff-preview-provider";
import { FloorCount, FloorMoney, FloorPreviewNotice } from "./floor-staff-service-shared";

export function FloorStaffBillQueue() {
  const { acknowledge } = useActivity();
  const { tables, orders, billCount } = useFloorStaffPreview();
  const [status, setStatus] = useState("requested");
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState<number | null>(null);
  const [receiptTable, setReceiptTable] = useState<number | null>(null);
  const receiptRef = useRef<HTMLDivElement>(null);
  const lastTrigger = useRef<HTMLButtonElement | null>(null);
  const query = search
    .trim()
    .toLowerCase()
    .replace(/^table\s*/, "");
  const matches = (table: FloorTable) =>
    !query || String(table.number).includes(query) || table.visitId?.toLowerCase().includes(query);
  const visible = tables
    .filter((table) => table.visitId && table.bill === status && matches(table))
    .sort((a, b) =>
      status === "requested"
        ? (b.billRequestedMinutes ?? 0) - (a.billRequestedMinutes ?? 0)
        : (b.billHandedOffAt ?? 0) - (a.billHandedOffAt ?? 0),
    );
  const receipt = tables.find(
    (table) => table.number === receiptTable && table.bill === "settling" && matches(table),
  );
  const cashierCount = tables.filter((table) => table.bill === "settling").length;

  useActivityOpened(
    visible.map((table) => `bill:${table.number}`),
    status,
  );

  useEffect(() => {
    if (expanded !== null) return;
    if (lastTrigger.current?.isConnected) lastTrigger.current.focus({ preventScroll: true });
    else receiptRef.current?.focus({ preventScroll: true });
  }, [expanded, receiptTable]);

  function changeStatus(value: string) {
    lastTrigger.current = null;
    setExpanded(null);
    setReceiptTable(null);
    setStatus(value);
  }

  return (
    <div className="p-5 sm:p-6 lg:p-8">
      <div className={styles.surface}>
        <FloorPreviewNotice showFeedback={false} />
        <Tabs value={status} onValueChange={changeStatus}>
          <div className={styles.toolbar}>
            <TabsList aria-label="Bill handoff status" variant={"segmented"}>
              <TabsTrigger
                value="requested"
                onClick={() => {
                  if (status === "requested")
                    acknowledge(visible.map((table) => `bill:${table.number}`));
                }}
              >
                <Icon name="receipt_long" aria-hidden="true" />
                Waiting{" "}
                <span className={styles.tabCount}>
                  <FloorCount value={billCount} />
                </span>
                <FloorActivityBadge group="bills:requested"></FloorActivityBadge>
              </TabsTrigger>
              <TabsTrigger
                value="settling"
                onClick={() => {
                  if (status === "settling")
                    acknowledge(visible.map((table) => `bill:${table.number}`));
                }}
              >
                <Icon name="paid" aria-hidden="true" />
                With cashier{" "}
                <span className={styles.tabCount}>
                  <FloorCount value={cashierCount} />
                </span>
                <FloorActivityBadge group="bills:settling"></FloorActivityBadge>
              </TabsTrigger>
            </TabsList>
            <div className={styles.search}>
              <label htmlFor="bill-queue-search" className="sr-only">
                Search table or visit
              </label>
              <Icon
                name="search"
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                id="bill-queue-search"
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search table or visit"
              ></Input>
              {search && (
                <Button
                  aria-label="Clear bill search"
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
              {status === "requested" ? "Oldest bill requests first" : "Most recent handoffs first"}
            </p>
            <p role="status" aria-atomic="true">
              <FloorCount value={visible.length} /> {visible.length === 1 ? "bill" : "bills"}
              {search ? " found" : status === "requested" ? " waiting" : " with cashier"}
            </p>
          </div>
          {(["requested", "settling"] as const).map((tab) => (
            <TabsContent key={tab} value={tab}>
              <section
                className={styles.queue}
                aria-label={
                  tab === "requested" ? "Bills waiting for handoff" : "Bills with cashier"
                }
              >
                {tab === "requested" && receipt && (
                  <div ref={receiptRef} tabIndex={-1} className={styles.receipt}>
                    <span className={styles.receiptIcon}>
                      <Icon name="done_all" aria-hidden="true" className="size-5" />
                    </span>
                    <div className="min-w-0 flex-1" role="status">
                      <p className="text-sm font-semibold">
                        Table {receipt.number} bill sent to cashier
                      </p>
                      <p className="mt-1 text-sm/6 text-muted-foreground">
                        New ordering is locked. Cashier will handle payment and close the visit.
                      </p>
                    </div>
                    <Button onClick={() => changeStatus("settling")} variant={"outline"}>
                      View with cashier <Icon name="arrow_forward" aria-hidden="true" />
                    </Button>
                  </div>
                )}
                {visible.length ? (
                  <>
                    <div className={styles.columnLabels} aria-hidden="true">
                      <span>Table & visit</span>
                      <span>Service status</span>
                      <span>Visit total</span>
                      <span />
                    </div>
                    <ul className="divide-y divide-border">
                      {visible.map((table) => {
                        const tableOrders = orders.filter((order) => order.table === table.number);
                        const total = billableOrderTotal(tableOrders);
                        const unserved = tableOrders.filter(
                          (order) => !["Served", "Rejected"].includes(order.status),
                        ).length;
                        const isExpanded = expanded === table.number;
                        const locked = table.bill === "settling";
                        return (
                          <li key={table.number}>
                            <ActivityRecord ids={[`bill:${table.number}`]}>
                              <article aria-label={`Table ${table.number} bill`}>
                                <div className={styles.row} data-expanded={isExpanded}>
                                  <div className={styles.visit}>
                                    <Image
                                      src={floorBillHandoffImage}
                                      alt=""
                                      width={48}
                                      height={48}
                                      sizes="48px"
                                      draggable={false}
                                      className="size-12 shrink-0 object-contain"
                                    />
                                    <div className="min-w-0">
                                      <h2>
                                        <Link
                                          href={`/floor-staff/tables/${table.number}`}
                                          className={styles.tableLink}
                                        >
                                          Table {table.number}
                                          <Icon
                                            name="north_east"
                                            aria-hidden="true"
                                            className="size-4 text-muted-foreground"
                                          />
                                          <FloorActivityBadge
                                            id={`bill:${table.number}`}
                                          ></FloorActivityBadge>
                                        </Link>
                                      </h2>
                                      <p className="text-xs wrap-anywhere text-muted-foreground">
                                        {table.visitId}
                                      </p>
                                      <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                                        <span className="inline-flex items-center gap-1">
                                          <Icon
                                            name="group"
                                            aria-hidden="true"
                                            className="size-3.5"
                                          />
                                          <FloorCount value={table.guests} />{" "}
                                          {table.guests === 1 ? "guest" : "guests"}
                                        </span>
                                        <span>
                                          <FloorCount value={tableOrders.length} />{" "}
                                          {tableOrders.length === 1 ? "order" : "orders"}
                                        </span>
                                      </p>
                                    </div>
                                  </div>
                                  <div className={styles.serviceStatus}>
                                    <Badge
                                      variant={((value: string) =>
                                        value === "success" ||
                                        value === "info" ||
                                        value === "vegetarian" ||
                                        value === "mild"
                                          ? "secondary"
                                          : value === "warning" || value === "medium"
                                            ? "tertiary"
                                            : value === "hot" || value === "nonVegetarian"
                                              ? "destructive"
                                              : value === "neutral"
                                                ? "outline"
                                                : "default")(
                                        locked
                                          ? "info"
                                          : unserved || !tableOrders.length
                                            ? "warning"
                                            : "success",
                                      )}
                                    >
                                      {locked ? (
                                        <Icon name="lock" aria-hidden="true" />
                                      ) : unserved || !tableOrders.length ? (
                                        <Icon name="schedule" aria-hidden="true" />
                                      ) : (
                                        <Icon name="done_all" aria-hidden="true" />
                                      )}
                                      {locked
                                        ? "Ordering locked"
                                        : unserved
                                          ? "Orders outstanding"
                                          : !tableOrders.length
                                            ? "No orders yet"
                                            : "All orders served"}
                                    </Badge>
                                    <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                                      <Icon
                                        name="schedule"
                                        aria-hidden="true"
                                        className="size-3.5 shrink-0"
                                      />
                                      {locked ? (
                                        table.billHandedOffAt ? (
                                          <>
                                            Sent{" "}
                                            <time
                                              dateTime={new Date(
                                                table.billHandedOffAt,
                                              ).toISOString()}
                                            >
                                              {new Date(table.billHandedOffAt).toLocaleTimeString(
                                                "en-IN",
                                                { hour: "numeric", minute: "2-digit" },
                                              )}
                                            </time>
                                          </>
                                        ) : (
                                          "With cashier"
                                        )
                                      ) : table.billRequestedMinutes === undefined ? (
                                        "Bill requested"
                                      ) : (
                                        <>
                                          Requested{" "}
                                          <FloorCount value={table.billRequestedMinutes} /> min ago
                                        </>
                                      )}
                                    </p>
                                  </div>
                                  <div className={styles.amount}>
                                    <span className={styles.amountLabel}>Visit total</span>
                                    <span className="text-lg font-bold tabular-nums">
                                      <FloorMoney value={total} />
                                    </span>
                                  </div>
                                  <Button
                                    aria-expanded={isExpanded}
                                    aria-controls={`bill-review-${table.number}`}
                                    aria-label={`${isExpanded ? "Close" : "Review"} bill for Table ${table.number}`}
                                    onClick={(event) => {
                                      lastTrigger.current = event.currentTarget;
                                      setExpanded(isExpanded ? null : table.number);
                                    }}
                                    variant={"outline"}
                                  >
                                    {isExpanded
                                      ? "Close review"
                                      : locked
                                        ? "View bill"
                                        : "Review bill"}
                                    {isExpanded ? (
                                      <Icon name="expand_less" aria-hidden="true" />
                                    ) : (
                                      <Icon name="expand_more" aria-hidden="true" />
                                    )}
                                  </Button>
                                </div>
                                {isExpanded && (
                                  <FloorStaffBillReview
                                    key={table.visitId}
                                    table={table}
                                    orders={tableOrders}
                                    onClose={() => setExpanded(null)}
                                    onHandedOff={() => {
                                      lastTrigger.current = null;
                                      setExpanded(null);
                                      setReceiptTable(table.number);
                                    }}
                                  />
                                )}
                              </article>
                            </ActivityRecord>
                          </li>
                        );
                      })}
                    </ul>
                  </>
                ) : !receipt || tab !== "requested" ? (
                  <div className={styles.empty}>
                    <span className={styles.emptyIcon}>
                      {search ? (
                        <Icon name="search" aria-hidden="true" className="size-6" />
                      ) : tab === "requested" ? (
                        <Icon name="done_all" aria-hidden="true" className="size-6" />
                      ) : (
                        <Icon name="receipt_long" aria-hidden="true" className="size-6" />
                      )}
                    </span>
                    <h2 className="text-title-large font-bold">
                      {search
                        ? "No matching bills"
                        : tab === "requested"
                          ? "No bills waiting"
                          : "No bills with cashier"}
                    </h2>
                    <p className="mt-2 max-w-sm text-sm/6 text-muted-foreground">
                      {search
                        ? "Try a table number or visit ID."
                        : tab === "requested"
                          ? "Guest bill requests will appear here, ready for your review."
                          : "Bills you hand off will appear here while cashier handles payment."}
                    </p>
                    {search && (
                      <Button onClick={() => setSearch("")} variant={"outline"}>
                        Clear search
                      </Button>
                    )}
                  </div>
                ) : null}
              </section>
            </TabsContent>
          ))}
        </Tabs>
        <p className="flex items-start gap-2 text-xs/5 text-muted-foreground">
          <Icon name="lock" aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <span className="min-w-0">
            Handoff locks new food orders. Cashier handles payment and visit closure; guest service
            can continue.
          </span>
        </p>
      </div>
    </div>
  );
}

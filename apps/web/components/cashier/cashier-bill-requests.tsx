"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";

import { useActivity, useActivityOpened } from "@workspace/ui/behavior/activity";
import {
  Alert as NativeM3Alert,
  AlertDescription as NativeM3AlertDescription,
  AlertTitle as NativeM3AlertTitle,
} from "@workspace/ui/components/m3e/alert";
import { Badge } from "@workspace/ui/components/m3e/badge";
import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Input } from "@workspace/ui/components/m3e/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/m3e/select";
import { Tabs, TabsList, TabsTrigger } from "@workspace/ui/components/m3e/tabs";

import { cashierBalance } from "@/lib/cashier-bills";

import Link from "@/components/service/operation-navigation";

import {
  cashierBillFoodImages,
  cashierBillPreviewOutcomes,
} from "@/data/static/cashier-bill-requests";
import { cashierMoney, cashierSnapshotLabel } from "@/data/static/cashier-dashboard";

import { CashierActivityBadge } from "./cashier-activity";
import styles from "./cashier-bill-requests.module.css";
import { CashierBillSettlement } from "./cashier-bill-settlement";
import { useCashierPreview } from "./cashier-preview-provider";
import { CashierValue } from "./cashier-value";

export function CashierBillRequests({ initialBillId }: { initialBillId?: string }) {
  const {
    settlements,
    reset,
    bills: cashierRequestedBills,
    openVisits,
    session,
  } = useCashierPreview();
  const { acknowledge } = useActivity();
  const [query, setQuery] = useState("");
  const [source, setSource] = useState("all");
  const [sort, setSort] = useState("oldest");
  const [tab, setTab] = useState("waiting");
  const [opening, setOpening] = useState(0);
  const [openSelect, setOpenSelect] = useState<string | null>(null);
  const selectedId = initialBillId ?? null;
  const [offlinePreview, setOfflinePreview] = useState(false);
  const [outcome, setOutcome] = useState<"recorded" | "pending" | "failed">("recorded");
  const detailRef = useRef<HTMLElement>(null);
  const listHeadingRef = useRef<HTMLHeadingElement>(null);
  const group = (id: string) => {
    const status = settlements[id]?.status ?? "unpaid";
    return status === "closed" ? "completed" : status === "paid" ? "paid" : "waiting";
  };
  const visible = cashierRequestedBills
    .filter(
      (bill) =>
        group(bill.id) === tab &&
        (source === "all" || bill.source === source) &&
        `${bill.table} table ${bill.visit} ${bill.requestedBy}`
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    )
    .sort((a, b) =>
      sort === "amount"
        ? cashierBalance(b) - cashierBalance(a)
        : sort === "newest"
          ? a.minutes - b.minutes
          : b.minutes - a.minutes,
    );
  useActivityOpened(
    selectedId ? [] : visible.map((bill) => bill.id),
    `bill-queue:${tab}:${opening}:${selectedId ? "detail" : "list"}`,
  );
  const selected = cashierRequestedBills.find((bill) => bill.id === selectedId);
  const waitingVisit = openVisits.find((bill) => bill.id === selectedId);
  useActivityOpened(selected ? [selected.id] : [], `bill-detail:${selectedId}`);
  const balance = visible.reduce((sum, bill) => sum + cashierBalance(bill), 0);

  useEffect(() => {
    if (selectedId) detailRef.current?.focus({ preventScroll: true });
  }, [selectedId]);

  function resetFilters() {
    setQuery("");
    setSource("all");
    setOpening((value) => value + 1);
  }

  return (
    <div className="mx-auto max-w-400 space-y-6 p-5 sm:p-6 lg:p-8">
      {selectedId && !selected && (
        <NativeM3Alert variant={"tertiary"} role={"status"}>
          <NativeM3AlertTitle>
            {waitingVisit ? "Awaiting Floor handoff" : "Bill not available"}
          </NativeM3AlertTitle>
          <NativeM3AlertDescription>
            <p>
              {waitingVisit
                ? `Table ${waitingVisit.table} has not been handed to Cashier. Floor Staff must review and hand off this visit before settlement.`
                : "This bill is not in the current settlement queue. Review the available visits before continuing."}
            </p>
            <Button
              nativeButton={false}
              render={
                <Link
                  href={
                    waitingVisit
                      ? `/floor-staff/tables/${waitingVisit.table}`
                      : "/cashier/unpaid-visits"
                  }
                />
              }
              variant={"outline"}
            >
              {waitingVisit ? "Review Floor handoff" : "Review visits"}
            </Button>
          </NativeM3AlertDescription>
        </NativeM3Alert>
      )}
      {selected && (
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
          <Link
            href="/cashier/bill-requests"
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-card px-4 text-sm font-semibold text-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
          >
            <Icon name="arrow_back" aria-hidden="true" className="size-4" />
            Back to requests
          </Link>
          <p className="text-xs">Design preview · No live payments</p>
        </div>
      )}

      {!selected && (
        <section aria-labelledby="bill-queue-heading" className={styles.surface}>
          <h2 ref={listHeadingRef} tabIndex={-1} id="bill-queue-heading" className="sr-only">
            Requested bills
          </h2>
          <div className={styles.toolbar}>
            <Tabs
              value={tab}
              onValueChange={(value) => {
                setTab(value as string);
                setOpening((count) => count + 1);
              }}
            >
              <TabsList aria-label="Bill status" variant={"segmented"}>
                {[
                  ["waiting", "To settle"],
                  ["paid", "Paid"],
                  ["completed", "Completed"],
                ].map(([value, label]) => (
                  <TabsTrigger key={value} value={value!}>
                    {value === "waiting" ? (
                      <Icon name="receipt_long" aria-hidden="true" />
                    ) : (
                      <Icon name="done_all" aria-hidden="true" />
                    )}
                    {label}
                    <CashierActivityBadge
                      ids={cashierRequestedBills
                        .filter((bill) => group(bill.id) === value)
                        .map((bill) => bill.id)}
                    />
                    <span className="text-xs">
                      <CashierValue
                        value={
                          cashierRequestedBills.filter((bill) => group(bill.id) === value).length
                        }
                      />
                    </span>
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
            <div className={styles.filters}>
              <div className="relative min-w-0">
                <label htmlFor="bill-search" className="sr-only">
                  Search by table or visit
                </label>
                <Icon
                  name="search"
                  aria-hidden="true"
                  className="pointer-events-none absolute top-4 left-4 size-4 text-muted-foreground"
                />
                <Input
                  id="bill-search"
                  type="search"
                  placeholder="Search table or visit…"
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") setOpening((value) => value + 1);
                  }}
                ></Input>
                {query && (
                  <Button
                    aria-label="Clear bill search"
                    onClick={() => {
                      setQuery("");
                      setOpening((value) => value + 1);
                    }}
                    variant={"ghost"}
                    size={"icon"}
                  >
                    <Icon name="close" aria-hidden="true" />
                  </Button>
                )}
              </div>
              <Select
                open={openSelect === "source" && session === "active"}
                onOpenChange={(open) => setOpenSelect(open ? "source" : null)}
                items={[
                  { value: "all", label: "All requests" },
                  { value: "Guest", label: "Guest requests" },
                  { value: "Floor staff", label: "Staff handoffs" },
                ]}
                value={source}
                onValueChange={(value) => {
                  setSource(value ?? "all");
                  setOpening((count) => count + 1);
                }}
              >
                <SelectTrigger aria-label="Filter by request source">
                  <SelectValue></SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All requests</SelectItem>
                  <SelectItem value="Guest">Guest requests</SelectItem>
                  <SelectItem value="Floor staff">Staff handoffs</SelectItem>
                </SelectContent>
              </Select>
              <Select
                open={openSelect === "sort" && session === "active"}
                onOpenChange={(open) => setOpenSelect(open ? "sort" : null)}
                items={[
                  { value: "oldest", label: "Oldest first" },
                  { value: "newest", label: "Newest first" },
                  { value: "amount", label: "Highest balance" },
                ]}
                value={sort}
                onValueChange={(value) => setSort(value ?? "oldest")}
              >
                <SelectTrigger aria-label="Sort bill requests">
                  <SelectValue></SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="oldest">Oldest first</SelectItem>
                  <SelectItem value="newest">Newest first</SelectItem>
                  <SelectItem value="amount">Highest balance</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
            <p className="flex items-center gap-2">
              <Icon name="lock" aria-hidden="true" className="size-4" />
              {tab === "waiting"
                ? "Food ordering locked during settlement"
                : tab === "paid"
                  ? "Payment recorded · Visit closure still required"
                  : "Preview visits closed"}
            </p>
            <p role="status">
              <CashierValue value={visible.length} />{" "}
              {visible.length === 1 ? "request" : "requests"}
              {tab === "waiting" && (
                <>
                  {" "}
                  · <CashierValue value={balance} money /> to collect
                </>
              )}
            </p>
          </div>
          <div className="overflow-hidden rounded-md border border-border bg-card">
            <div aria-hidden="true" className={styles.columnLabels}>
              <span>Table & visit</span>
              <span>Items ordered</span>
              <span>Waiting for</span>
              <span />
            </div>
            {visible.length ? (
              <ul className="divide-y divide-border">
                {visible.map((bill) => {
                  const status = settlements[bill.id]?.status ?? "unpaid";
                  const paid = status === "paid" || status === "closed";
                  return (
                    <li key={bill.id}>
                      <article className={styles.row} aria-label={`Bill for Table ${bill.table}`}>
                        <span className={styles.table}>
                          <span className="flex flex-wrap items-center gap-2">
                            <Link
                              href={`/cashier/bill-requests?bill=${encodeURIComponent(bill.id)}`}
                              onClick={() => acknowledge([bill.id])}
                              className={styles.tableLink}
                            >
                              Table {bill.table}
                              <Icon
                                name="north_east"
                                aria-hidden="true"
                                className="size-4 text-muted-foreground"
                              />
                            </Link>
                            <CashierActivityBadge id={bill.id} interactive />
                          </span>
                          <span className="mt-2 block text-xs text-muted-foreground">
                            {bill.visit}
                          </span>
                          <span className="mt-1 block text-sm text-muted-foreground">
                            {bill.orders} accepted orders
                          </span>
                        </span>
                        <div className={styles.items}>
                          <ul className="space-y-2">
                            {bill.items.map((item, index) => (
                              <li
                                key={`${bill.orderIds[index]}:${index}`}
                                className="flex min-w-0 items-center gap-3"
                              >
                                {cashierBillFoodImages[item.name] && (
                                  <Image
                                    src={cashierBillFoodImages[item.name]!}
                                    alt=""
                                    width={48}
                                    height={48}
                                    sizes="48px"
                                    draggable={false}
                                    className="pointer-events-none size-12 shrink-0 object-contain select-none"
                                  />
                                )}
                                <span className="min-w-0 flex-1 text-base/6 font-semibold wrap-anywhere">
                                  {item.name}
                                </span>
                                <Badge variant={"outline"}>
                                  <span aria-hidden="true">×</span>
                                  <span className="sr-only">Quantity </span>
                                  <CashierValue value={item.quantity} />
                                </Badge>
                              </li>
                            ))}
                          </ul>
                          <p className="mt-4 flex items-start gap-2 text-sm/6 text-muted-foreground">
                            <Icon
                              name="group"
                              aria-hidden="true"
                              className="mt-1 size-4 shrink-0"
                            />
                            <span>
                              {bill.requestedBy} · Requested {bill.requestedAt}
                            </span>
                          </p>
                        </div>
                        <span className={styles.timing}>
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
                              paid ? "success" : status === "pending" ? "warning" : "info",
                            )}
                          >
                            {paid ? (
                              <Icon name="done_all" aria-hidden="true" />
                            ) : (
                              <Icon name="schedule" aria-hidden="true" />
                            )}
                            {paid
                              ? status === "closed"
                                ? "Visit closed"
                                : "Paid · Visit open"
                              : status === "pending"
                                ? "Check payment"
                                : `${bill.minutes} min`}
                          </Badge>
                          <span className="mt-2 block text-xs text-muted-foreground">
                            {status === "unpaid"
                              ? "Bill requested"
                              : paid
                                ? "Payment recorded"
                                : "Verification pending"}
                          </span>
                        </span>
                        <span className={styles.actions}>
                          <span>
                            <span className="block text-xs text-muted-foreground">
                              {paid ? "Payment recorded" : "Balance due"}
                            </span>
                            <span className="mt-1 block text-title-large font-bold tabular-nums">
                              {cashierMoney(cashierBalance(bill))}
                            </span>
                          </span>
                          <Button
                            render={
                              <Link
                                href={`/cashier/bill-requests?bill=${encodeURIComponent(bill.id)}`}
                              />
                            }
                            onClick={() => acknowledge([bill.id])}
                            variant={"outline"}
                          >
                            <Icon name="receipt_long" aria-hidden="true" className="size-4" />
                            {status === "unpaid" ? "Review & settle" : "View details"}
                          </Button>
                        </span>
                      </article>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="px-5 py-14 text-center">
                <Icon
                  name="receipt_long"
                  aria-hidden="true"
                  className="mx-auto size-8 text-muted-foreground"
                />
                <h3 className="mt-4 text-base font-bold">
                  {query || source !== "all"
                    ? "No matching requests"
                    : tab === "waiting"
                      ? "All requested bills are settled"
                      : tab === "paid"
                        ? "No paid visits waiting to close"
                        : "No completed visits yet"}
                </h3>
                <p className="mx-auto mt-2 max-w-sm text-sm/6 text-muted-foreground">
                  {query || source !== "all"
                    ? "Try another table or visit, or clear your filters."
                    : tab === "waiting"
                      ? "New bill requests will appear here when they are available."
                      : tab === "paid"
                        ? "Record a payment before closing its visit."
                        : "Closed preview visits will be listed here."}
                </p>
                {(query || source !== "all") && (
                  <Button onClick={resetFilters} variant={"outline"}>
                    Clear filters
                  </Button>
                )}
              </div>
            )}
          </div>
        </section>
      )}

      {selected && (
        <section
          ref={detailRef}
          tabIndex={-1}
          aria-label={`Settlement for Table ${selected.table}`}
          className="min-w-0 scroll-mt-28 space-y-6 outline-none"
        >
          <CashierBillSettlement
            key={selected.id}
            bill={selected}
            offlinePreview={offlinePreview}
            outcome={outcome}
          />
        </section>
      )}
      {!selected && (
        <p className="flex flex-wrap items-center gap-2 text-xs/5 text-muted-foreground">
          <Icon name="info" aria-hidden="true" className="size-4" />
          Design preview · No live payments · Snapshot at {cashierSnapshotLabel} · Wait times are
          fixed
        </p>
      )}
      <details className="rounded-md border border-dashed border-border px-4 text-sm text-muted-foreground">
        <summary className="flex min-h-11 cursor-pointer items-center font-semibold">
          Preview controls
        </summary>
        <div className="flex flex-wrap items-end gap-4 border-t border-border py-4">
          <label className="grid min-w-48 gap-2 text-xs font-semibold">
            Payment outcome
            <Select
              open={openSelect === "outcome" && session === "active"}
              onOpenChange={(open) => setOpenSelect(open ? "outcome" : null)}
              items={cashierBillPreviewOutcomes}
              value={outcome}
              onValueChange={(value) => {
                if (value) setOutcome(value);
              }}
            >
              <SelectTrigger>
                <SelectValue></SelectValue>
              </SelectTrigger>
              <SelectContent>
                {cashierBillPreviewOutcomes.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </label>
          <Button
            aria-pressed={offlinePreview}
            onClick={() => setOfflinePreview((value) => !value)}
            variant={"outline"}
          >
            {offlinePreview ? "Restore preview connection" : "Preview connection lost"}
          </Button>
          <Button
            onClick={() => {
              reset();
              setTab("waiting");
              resetFilters();
            }}
            variant={"ghost"}
          >
            Restore shared demo
          </Button>
          <p className="basis-full text-xs/5">
            These controls change this prototype only. No payment is collected and no real table is
            reset. Work is saved in this browser demo. Restoring the demo resets all three roles.
          </p>
        </div>
      </details>
    </div>
  );
}

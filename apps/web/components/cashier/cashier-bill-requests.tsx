"use client";

import { useRef, useState } from "react";

import {
  IconArrowLeft,
  IconArrowRight,
  IconChecks,
  IconClockHour3,
  IconInfoCircle,
  IconLock,
  IconReceipt,
  IconSearch,
  IconUsers,
  IconX,
} from "@tabler/icons-react";
import { useActivity, useActivityOpened } from "@workspace/ui/components/activity";
import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";
import { Notice } from "@workspace/ui/components/notice";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select";
import { Tabs, TabsList, TabsTrigger } from "@workspace/ui/components/tabs";

import { cashierBalance } from "@/lib/cashier-bills";

import {
  cashierBillPreviewOutcomes,
  cashierRequestedBills,
} from "@/data/static/cashier-bill-requests";
import { cashierMoney, cashierSnapshotLabel } from "@/data/static/cashier-dashboard";

import { CashierActivityBadge } from "./cashier-activity";
import { CashierBillSettlement } from "./cashier-bill-settlement";
import { useCashierPreview } from "./cashier-preview-provider";
import { CashierValue } from "./cashier-value";

export function CashierBillRequests({ initialBillId }: { initialBillId?: string }) {
  const { settlements, reset } = useCashierPreview();
  const { acknowledge } = useActivity();
  const [query, setQuery] = useState("");
  const [source, setSource] = useState("all");
  const [sort, setSort] = useState("oldest");
  const [tab, setTab] = useState("waiting");
  const [opening, setOpening] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(() =>
    cashierRequestedBills.some((bill) => bill.id === initialBillId) ? initialBillId! : null,
  );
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
    visible.map((bill) => bill.id),
    `bill-queue:${tab}:${opening}`,
  );
  const selected = cashierRequestedBills.find((bill) => bill.id === selectedId);
  useActivityOpened(selected ? [selected.id] : [], `bill-detail:${selectedId}`);
  const waiting = cashierRequestedBills.filter((bill) => group(bill.id) === "waiting");
  const balance = waiting.reduce((sum, bill) => sum + cashierBalance(bill), 0);

  function openBill(id: string) {
    acknowledge([id]);
    setSelectedId(id);
    requestAnimationFrame(() => {
      detailRef.current?.focus();
      detailRef.current?.scrollIntoView({ block: "start" });
    });
  }
  function closeBill() {
    setSelectedId(null);
    requestAnimationFrame(() => {
      listHeadingRef.current?.focus();
      listHeadingRef.current?.scrollIntoView({ block: "start" });
    });
  }
  function resetFilters() {
    setQuery("");
    setSource("all");
    setOpening((value) => value + 1);
  }

  return (
    <div className="mx-auto max-w-400 space-y-6 p-5 sm:p-6 lg:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
        <p className="flex items-center gap-2">
          <IconInfoCircle aria-hidden="true" className="size-4" />
          Design preview · No live payments
        </p>
        <p className="text-xs">Snapshot at {cashierSnapshotLabel} · Wait times are fixed</p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-card border border-border bg-card p-5 sm:p-6">
        <div className="flex items-center gap-4">
          <span className="grid size-12 shrink-0 place-items-center rounded-inset bg-restaurant-info-soft text-restaurant-info">
            <IconReceipt aria-hidden="true" className="size-6" />
          </span>
          <div>
            <h2 className="text-heading font-bold">
              <CashierValue value={waiting.length} />{" "}
              {waiting.length === 1 ? "bill waiting" : "bills waiting"} to settle
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Review the bill, verify receipt, then close the visit.
            </p>
          </div>
        </div>
        <div className="sm:text-right">
          <p className="text-xs text-muted-foreground">Total balance to collect</p>
          <p className="mt-1 text-title font-bold tabular-nums">
            <CashierValue value={balance} money />
          </p>
        </div>
      </div>

      <details className="rounded-inset border border-dashed border-border px-4 text-sm text-muted-foreground">
        <summary className="flex min-h-11 cursor-pointer items-center font-semibold">
          Preview controls
        </summary>
        <div className="flex flex-wrap items-end gap-4 border-t border-border py-4">
          <label className="grid min-w-48 gap-2 text-xs font-semibold">
            Payment outcome
            <Select
              items={cashierBillPreviewOutcomes}
              value={outcome}
              onValueChange={(value) => {
                if (value) setOutcome(value);
              }}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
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
            variant="outline"
            aria-pressed={offlinePreview}
            onClick={() => setOfflinePreview((value) => !value)}
          >
            {offlinePreview ? "Restore preview connection" : "Preview connection lost"}
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              reset();
              setSelectedId(null);
              setTab("waiting");
              resetFilters();
            }}
          >
            Restore sample bills
          </Button>
          <p className="basis-full text-xs/5">
            These controls change this prototype only. No payment is collected and no real table is
            reset. Work is kept during navigation and resets on refresh.
          </p>
        </div>
      </details>

      <div
        className={
          selected ? "grid items-start gap-6 xl:grid-cols-[minmax(18rem,0.75fr)_minmax(0,2fr)]" : ""
        }
      >
        <section
          aria-labelledby="bill-queue-heading"
          className={`${selected ? "hidden xl:block " : ""}min-w-0 rounded-card border border-border bg-card`}
        >
          <div className="space-y-5 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2
                ref={listHeadingRef}
                tabIndex={-1}
                id="bill-queue-heading"
                className="text-heading font-bold outline-none"
              >
                Requested bills
              </h2>
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <IconClockHour3 aria-hidden="true" className="size-3.5" />
                {sort === "oldest"
                  ? "Oldest first"
                  : sort === "newest"
                    ? "Newest first"
                    : "Highest balance first"}
              </span>
            </div>
            <Tabs
              value={tab}
              onValueChange={(value) => {
                setTab(value as string);
                setOpening((count) => count + 1);
              }}
            >
              <TabsList
                variant="line"
                size="sm"
                className="grid w-full grid-cols-3"
                style={{ display: "grid" }}
              >
                {[
                  ["waiting", "To settle"],
                  ["paid", "Paid"],
                  ["completed", "Completed"],
                ].map(([value, label]) => (
                  <TabsTrigger
                    key={value}
                    value={value!}
                    className="min-w-0 flex-wrap gap-1 px-2"
                    style={{ padding: "0.5rem 0.25rem", whiteSpace: "normal" }}
                  >
                    {label}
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
            <div className="flex flex-wrap gap-3">
              <div className="relative min-w-0 flex-[1_1_14rem]">
                <label htmlFor="bill-search" className="sr-only">
                  Search by table or visit
                </label>
                <IconSearch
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
                  className="pr-12 pl-11"
                />
                {query && (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Clear bill search"
                    className="absolute top-0.5 right-1"
                    onClick={() => {
                      setQuery("");
                      setOpening((value) => value + 1);
                    }}
                  >
                    <IconX aria-hidden="true" />
                  </Button>
                )}
              </div>
              <Select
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
                <SelectTrigger aria-label="Filter by request source" className="w-full sm:w-auto">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All requests</SelectItem>
                  <SelectItem value="Guest">Guest requests</SelectItem>
                  <SelectItem value="Floor staff">Staff handoffs</SelectItem>
                </SelectContent>
              </Select>
              <Select
                items={[
                  { value: "oldest", label: "Oldest first" },
                  { value: "newest", label: "Newest first" },
                  { value: "amount", label: "Highest balance" },
                ]}
                value={sort}
                onValueChange={(value) => setSort(value ?? "oldest")}
              >
                <SelectTrigger aria-label="Sort bill requests" className="w-full sm:w-auto">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="oldest">Oldest first</SelectItem>
                  <SelectItem value="newest">Newest first</SelectItem>
                  <SelectItem value="amount">Highest balance</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <p
            role="status"
            className="border-y border-border bg-muted/35 px-5 py-3 text-xs text-muted-foreground sm:px-6"
          >
            <CashierValue value={visible.length} /> {visible.length === 1 ? "request" : "requests"}{" "}
            shown ·{" "}
            {tab === "waiting"
              ? "Food ordering locked during settlement"
              : tab === "paid"
                ? "Payment recorded · Visit closure still required"
                : "Preview visits closed"}
          </p>
          {visible.length ? (
            <ul className="divide-y divide-border px-3 sm:px-4">
              {visible.map((bill) => {
                const status = settlements[bill.id]?.status ?? "unpaid";
                return (
                  <li key={bill.id} className="py-2">
                    <button
                      type="button"
                      onClick={() => openBill(bill.id)}
                      aria-label={`Review bill for Table ${bill.table}`}
                      aria-current={selectedId === bill.id ? "true" : undefined}
                      className={`flex w-full flex-wrap items-center justify-between gap-4 rounded-inset p-3 text-left outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring sm:p-4 ${selectedId === bill.id ? "bg-muted" : ""}`}
                    >
                      <span className="min-w-0 flex-[1_1_12rem]">
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="text-heading font-bold">Table {bill.table}</span>
                          <CashierActivityBadge id={bill.id} />
                        </span>
                        <span className="mt-1 block text-xs text-muted-foreground">
                          {bill.visit} · {bill.orders} accepted orders
                        </span>
                        <span className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
                          <span className="inline-flex items-center gap-1.5">
                            <IconUsers aria-hidden="true" className="size-3.5" />
                            {bill.requestedBy}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <IconClockHour3 aria-hidden="true" className="size-3.5" />
                            {bill.minutes} min ago
                          </span>
                        </span>
                      </span>
                      <span className="flex flex-wrap items-center justify-between gap-4">
                        <span>
                          <span className="block text-xs text-muted-foreground">
                            {status === "paid" || status === "closed"
                              ? "Payment recorded"
                              : "Balance due"}
                          </span>
                          <span className="mt-1 block text-heading font-bold tabular-nums">
                            {cashierMoney(cashierBalance(bill))}
                          </span>
                        </span>
                        <span className="flex flex-col items-end gap-3">
                          <Badge
                            variant={
                              status === "pending"
                                ? "warning"
                                : status === "unpaid"
                                  ? "info"
                                  : "success"
                            }
                          >
                            {status === "unpaid" ? (
                              <IconReceipt aria-hidden="true" />
                            ) : status === "pending" ? (
                              <IconClockHour3 aria-hidden="true" />
                            ) : (
                              <IconChecks aria-hidden="true" />
                            )}
                            {status === "unpaid"
                              ? "Bill requested"
                              : status === "pending"
                                ? "Check payment"
                                : status === "paid"
                                  ? "Paid · Visit open"
                                  : "Visit closed"}
                          </Badge>
                          <span className="inline-flex items-center gap-2 text-sm font-semibold text-primary">
                            {status === "unpaid" ? "Review & settle" : "View details"}
                            <IconArrowRight aria-hidden="true" className="size-4" />
                          </span>
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="px-5 py-14 text-center">
              <IconReceipt aria-hidden="true" className="mx-auto size-8 text-muted-foreground" />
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
                <Button variant="outline" onClick={resetFilters} className="mt-5">
                  Clear filters
                </Button>
              )}
            </div>
          )}
          <p className="flex items-start gap-2 border-t border-border p-5 text-xs/5 text-muted-foreground sm:px-6">
            <IconLock aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            Reviewing a request clears its New marker. It does not record payment or close the
            visit.
          </p>
        </section>

        {selected && (
          <section
            ref={detailRef}
            tabIndex={-1}
            aria-label={`Settlement for Table ${selected.table}`}
            className="min-w-0 scroll-mt-64 space-y-5 outline-none xl:scroll-mt-36"
          >
            <Button variant="ghost" onClick={closeBill}>
              <IconArrowLeft aria-hidden="true" />
              Back to requests
            </Button>
            <CashierBillSettlement
              key={selected.id}
              bill={selected}
              offlinePreview={offlinePreview}
              outcome={outcome}
            />
          </section>
        )}
      </div>
      <Notice tone="neutral" icon={<IconLock aria-hidden="true" className="size-4" />}>
        Only accepted orders belong in a final bill. Counter orders already paid must not be charged
        again. Payment and kitchen status remain separate.
      </Notice>
    </div>
  );
}

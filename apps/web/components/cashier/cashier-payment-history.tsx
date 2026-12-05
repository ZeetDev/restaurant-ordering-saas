"use client";

import { useState } from "react";

import { useActivity, useActivityOpened } from "@workspace/ui/behavior/activity";
import {
  Alert as NativeM3Alert,
  AlertDescription as NativeM3AlertDescription,
  AlertTitle as NativeM3AlertTitle,
} from "@workspace/ui/components/m3e/alert";
import { Badge } from "@workspace/ui/components/m3e/badge";
import { Button } from "@workspace/ui/components/m3e/button";
// @icons check error rotate_right schedule
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Input } from "@workspace/ui/components/m3e/input";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
} from "@workspace/ui/components/m3e/pagination";

import { cashierCollectionTotals, cashierHistoryCsv } from "@/lib/cashier-history";
import { cashierReceiptPreparationLines } from "@/lib/cashier-receipts";

import Link from "@/components/service/operation-navigation";

import { type CashierReceipt, cashierSnapshotDate } from "@/data/static/cashier-history";

import { CashierActivityBadge } from "./cashier-activity";
import {
  CashierEmpty,
  CashierPreviewNotice,
  CashierSelect,
  downloadCashierFile,
} from "./cashier-controls";
import { useCashierPreview } from "./cashier-preview-provider";
import { CashierReceiptPrint } from "./cashier-receipt-print";
import { CashierValue } from "./cashier-value";
import styles from "./cashier-workspace.module.css";

function PaymentStatus({ status }: { status: CashierReceipt["status"] }) {
  const iconName =
    status === "Completed"
      ? "check"
      : status === "Refunded"
        ? "rotate_right"
        : status === "Pending"
          ? "schedule"
          : "error";
  return (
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
                : "default")(
        status === "Completed"
          ? "success"
          : status === "Failed"
            ? "destructive"
            : status === "Pending"
              ? "warning"
              : "neutral",
      )}
    >
      <Icon name={iconName} aria-hidden="true" className="size-4" />
      {status}
    </Badge>
  );
}

export function CashierPaymentHistory({ initialReceiptId }: { initialReceiptId?: string }) {
  const { history, preferences } = useCashierPreview();
  const { acknowledge } = useActivity();
  const [query, setQuery] = useState("");
  const [from, setFrom] = useState(cashierSnapshotDate);
  const [to, setTo] = useState(cashierSnapshotDate);
  const [method, setMethod] = useState("all");
  const [cashier, setCashier] = useState("all");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [opening, setOpening] = useState(0);
  const [message, setMessage] = useState("");
  const [downloadError, setDownloadError] = useState("");
  const invalidRange = !!from && !!to && from > to;
  const filtered = invalidRange
    ? []
    : history.filter(
        (row) =>
          (!from || row.date >= from) &&
          (!to || row.date <= to) &&
          (method === "all" || row.method === method) &&
          (cashier === "all" || row.cashier === cashier) &&
          (status === "all" || row.status === status) &&
          `${row.id} table ${row.table} ${row.visit} ${row.reference}`
            .toLowerCase()
            .includes(query.trim().toLowerCase()),
      );
  const pageCount = Math.max(1, Math.ceil(filtered.length / 6));
  const currentPage = Math.min(page, pageCount);
  const visible = filtered.slice((currentPage - 1) * 6, currentPage * 6);
  const totals = cashierCollectionTotals(filtered);
  const selected = history.find((row) => row.id === initialReceiptId);
  useActivityOpened(
    initialReceiptId
      ? selected
        ? [`receipt:${selected.id}`]
        : []
      : visible.map((row) => `receipt:${row.id}`),
    `history:${initialReceiptId ?? "list"}:${opening}`,
  );
  function changed() {
    setPage(1);
    setOpening((n) => n + 1);
    setMessage("");
    setDownloadError("");
  }
  function reset() {
    setQuery("");
    setFrom("");
    setTo("");
    setMethod("all");
    setCashier("all");
    setStatus("all");
    changed();
  }
  function download(filename: string, text: string, type: string) {
    try {
      downloadCashierFile(filename, text, type);
      setMessage("Preview file downloaded.");
      setDownloadError("");
    } catch {
      setDownloadError(
        "The file could not be downloaded. Your filters and payment records are preserved; try again.",
      );
    }
  }
  return (
    <div className="mx-auto max-w-400 space-y-6 p-5 sm:p-6 lg:p-8">
      <CashierPreviewNotice />
      {initialReceiptId ? (
        selected ? (
          <>
            <Button
              nativeButton={false}
              render={<Link href="/cashier/payment-history" />}
              variant={"outline"}
            >
              <Icon name="arrow_back" aria-hidden="true" />
              Back to history
            </Button>
            <section className="mx-auto max-w-3xl" aria-labelledby="receipt-heading">
              <div className={styles.section}>
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <Icon
                      name="receipt_long"
                      className="mb-4 size-8 text-primary"
                      aria-hidden="true"
                    />
                    <h2 id="receipt-heading" className="text-headline-small font-bold">
                      {selected.id}
                    </h2>
                    <p className="mt-2 text-sm text-muted-foreground">Spice Garden · Counter 1</p>
                  </div>
                  <PaymentStatus status={selected.status} />
                </div>
                <p className="mt-6 text-sm/6 text-muted-foreground">{selected.note}</p>
                <dl className="mt-6 grid gap-5 border-y border-border py-6 sm:grid-cols-2">
                  {[
                    ["Table", `Table ${selected.table}`],
                    ["Visit", selected.visit],
                    ["Date & time", `${selected.date} · ${selected.time}`],
                    ["Payment method", selected.method],
                    ["Cashier", selected.cashier],
                    ["Reference", selected.reference || "No reference recorded"],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <dt className="text-xs text-muted-foreground">{label}</dt>
                      <dd className="mt-2 text-sm font-semibold wrap-anywhere">{value}</dd>
                    </div>
                  ))}
                </dl>
                <div className="my-6 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm text-muted-foreground">
                    {selected.status === "Refunded"
                      ? "Refund amount"
                      : selected.status === "Completed"
                        ? "Amount collected"
                        : "Attempted amount"}
                  </p>
                  <p className="text-headline-small font-bold">
                    <CashierValue value={selected.amount} money />
                  </p>
                </div>
                <CashierActivityBadge id={`receipt:${selected.id}`} interactive />
                {selected.status === "Pending" && (
                  <NativeM3Alert variant={"tertiary"} role={"status"}>
                    <NativeM3AlertTitle>{"Verify the existing payment first"}</NativeM3AlertTitle>
                    <NativeM3AlertDescription>
                      This amount is excluded from collections. Check the existing payment outcome
                      before taking another payment.
                    </NativeM3AlertDescription>
                  </NativeM3Alert>
                )}
                {selected.resourceId && (
                  <Button
                    nativeButton={false}
                    render={
                      <Link
                        href={
                          selected.resourceId.startsWith("A")
                            ? `/cashier/counter-tokens?token=${encodeURIComponent(selected.resourceId)}`
                            : `/cashier/bill-requests?bill=${encodeURIComponent(selected.resourceId)}`
                        }
                      />
                    }
                    variant={"outline"}
                  >
                    Open source record
                    <Icon name="arrow_forward" aria-hidden="true" />
                  </Button>
                )}
                {selected.status === "Completed" && (
                  <div className="mt-4">
                    <CashierReceiptPrint key={selected.id} receiptId={selected.id} />
                  </div>
                )}
                {["Completed", "Refunded"].includes(selected.status) && (
                  <Button
                    onClick={() =>
                      download(
                        `${selected.id}.txt`,
                        [
                          "SPICE GARDEN · DESIGN PREVIEW",
                          "Not a payment or tax receipt",
                          selected.id,
                          `Table ${selected.table} · ${selected.visit}`,
                          `${selected.date} ${selected.time}`,
                          `${selected.status}: INR ${selected.amount} · ${selected.method}`,
                          `Cashier: ${selected.cashier}`,
                          `Reference: ${selected.reference || "None"}`,
                          selected.note,
                          ...cashierReceiptPreparationLines(selected, preferences.showItemNotes),
                          preferences.receiptFooter,
                        ].join("\n"),
                        "text/plain;charset=utf-8",
                      )
                    }
                  >
                    <Icon name="download" aria-hidden="true" />
                    Download preview receipt
                  </Button>
                )}
              </div>
              <p className="mt-5 text-sm/6 text-muted-foreground">
                History is read-only. Corrections and refunds need an authorized manager and an
                audit reason; this preview cannot issue them.
              </p>
            </section>
          </>
        ) : (
          <NativeM3Alert variant={"tertiary"} role={"status"}>
            <NativeM3AlertTitle>{"Payment record not found"}</NativeM3AlertTitle>
            <NativeM3AlertDescription>
              The sample may have been reset.{" "}
              <Link href="/cashier/payment-history" className="underline">
                Return to history
              </Link>
              .
            </NativeM3AlertDescription>
          </NativeM3Alert>
        )
      ) : (
        <section className={styles.surface} aria-labelledby="history-heading">
          <div className={styles.toolbar}>
            <div>
              <h2 id="history-heading" className="text-title-large font-bold">
                Payments & receipts
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Look up a payment, check its outcome, or export the filtered records.
              </p>
            </div>
            <Button
              disabled={!filtered.length || invalidRange}
              onClick={() =>
                download(
                  "cashier-preview-payments.csv",
                  cashierHistoryCsv(filtered),
                  "text/csv;charset=utf-8",
                )
              }
              variant={"outline"}
            >
              <Icon name="download" aria-hidden="true" />
              Export CSV
            </Button>
          </div>
          <div className={styles.filters}>
            <label
              className={`${styles.search} grid gap-2 text-xs font-semibold text-muted-foreground`}
            >
              Search receipt, table, visit or reference
              <Input
                type="search"
                leftIcon={<Icon name="search" />}
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setPage(1);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter") changed();
                }}
                placeholder="Search payment records…"
              ></Input>
            </label>
            <label className="grid gap-2 text-xs font-semibold text-muted-foreground">
              From date
              <Input
                type="date"
                value={from}
                max={to || undefined}
                aria-invalid={invalidRange}
                aria-describedby={invalidRange ? "history-date-error" : undefined}
                onChange={(event) => {
                  setFrom(event.target.value);
                  changed();
                }}
              ></Input>
            </label>
            <label className="grid gap-2 text-xs font-semibold text-muted-foreground">
              To date
              <Input
                type="date"
                value={to}
                min={from || undefined}
                aria-invalid={invalidRange}
                onChange={(event) => {
                  setTo(event.target.value);
                  changed();
                }}
              ></Input>
            </label>
            <CashierSelect
              label="Payment method"
              value={method}
              onChange={(value) => {
                setMethod(value);
                changed();
              }}
              options={[
                { value: "all", label: "All methods" },
                ...["Cash", "UPI", "Other"].map((value) => ({ value, label: value })),
              ]}
            />
            <CashierSelect
              label="Cashier"
              value={cashier}
              onChange={(value) => {
                setCashier(value);
                changed();
              }}
              options={[
                { value: "all", label: "All cashiers" },
                ...[...new Set(history.map((row) => row.cashier))].map((value) => ({
                  value,
                  label: value,
                })),
              ]}
            />
            <CashierSelect
              label="Payment status"
              value={status}
              onChange={(value) => {
                setStatus(value);
                changed();
              }}
              options={[
                { value: "all", label: "All statuses" },
                ...["Completed", "Pending", "Failed", "Refunded"].map((value) => ({
                  value,
                  label: value,
                })),
              ]}
            />
            <div className="flex items-end">
              <Button onClick={reset} variant={"ghost"}>
                Clear filters · All dates
              </Button>
            </div>
          </div>
          {invalidRange && (
            <p id="history-date-error" role="alert" className="mt-3 text-sm text-destructive">
              Choose an end date on or after the start date.
            </p>
          )}
          <dl className="my-6 grid grid-cols-1 gap-4 rounded-md bg-muted p-5 sm:grid-cols-3">
            {[
              ["Gross receipts", totals.gross],
              ["Refunds", totals.refunds],
              ["Net collections", totals.net],
            ].map(([label, amount]) => (
              <div key={label}>
                <dt className="text-sm text-muted-foreground">{label}</dt>
                <dd className="mt-2 text-headline-small font-bold">
                  <CashierValue value={Number(amount)} money />
                </dd>
              </div>
            ))}
          </dl>
          <p className="mb-5 text-xs/6 text-muted-foreground">
            Totals cover all filtered records across pages. Pending and failed attempts are
            excluded. Refund rows subtract from gross receipts on the refund date.
          </p>
          <div className="overflow-hidden rounded-md border border-border bg-card">
            <div className={styles.head} aria-hidden="true">
              <span>Receipt & time</span>
              <span>Table & visit</span>
              <span>Method</span>
              <span>Amount</span>
              <span>Status & details</span>
            </div>
            <ul className="divide-y divide-border">
              {visible.map((row) => (
                <li key={row.id} className={styles.receipt}>
                  <div>
                    <h3 className="text-sm font-bold">{row.id}</h3>
                    <p className="mt-1 text-xs/6 text-muted-foreground">
                      {row.date} · {row.time}
                    </p>
                    <CashierActivityBadge id={`receipt:${row.id}`} />
                  </div>
                  <div className={styles.context}>
                    <p className="text-sm font-semibold">Table {row.table}</p>
                    <p className="mt-1 text-xs/6 text-muted-foreground">
                      {row.visit}
                      <br />
                      {row.cashier}
                    </p>
                  </div>
                  <p className="text-sm">{row.method}</p>
                  <p className={`${styles.amount} text-lg font-bold tabular-nums`}>
                    <CashierValue value={row.amount} money />
                  </p>
                  <div className={`${styles.action} grid justify-items-start gap-3`}>
                    <PaymentStatus status={row.status} />
                    <Button
                      nativeButton={false}
                      render={
                        <Link
                          href={`/cashier/payment-history?receipt=${encodeURIComponent(row.id)}`}
                        />
                      }
                      onClick={() => acknowledge([`receipt:${row.id}`])}
                      variant={"outline"}
                    >
                      View details
                      <Icon name="arrow_forward" aria-hidden="true" className="size-4" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
            {visible.length === 0 && (
              <CashierEmpty
                title="No matching payments"
                description="Try another date range or clear your filters. Preview payments appear here after recording."
                onReset={reset}
              />
            )}
          </div>
          {filtered.length > 0 && (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
              <p role="status" className="text-sm text-muted-foreground">
                Showing <CashierValue value={(currentPage - 1) * 6 + 1} />–
                <CashierValue value={Math.min(currentPage * 6, filtered.length)} /> of{" "}
                <CashierValue value={filtered.length} /> records
              </p>
              <Pagination aria-label="Payment history pages">
                <PaginationContent>
                  <PaginationItem>
                    <Button
                      disabled={currentPage === 1}
                      onClick={() => {
                        setPage(currentPage - 1);
                        setOpening((n) => n + 1);
                      }}
                      variant={"outline"}
                    >
                      <Icon name="arrow_back" aria-hidden="true" />
                      Previous
                    </Button>
                  </PaginationItem>
                  <PaginationItem>
                    <span className="px-3 text-sm" aria-current="page">
                      Page <CashierValue value={currentPage} /> of{" "}
                      <CashierValue value={pageCount} />
                    </span>
                  </PaginationItem>
                  <PaginationItem>
                    <Button
                      disabled={currentPage === pageCount}
                      onClick={() => {
                        setPage(currentPage + 1);
                        setOpening((n) => n + 1);
                      }}
                      variant={"outline"}
                    >
                      Next
                      <Icon name="arrow_forward" aria-hidden="true" />
                    </Button>
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </div>
          )}
          <section
            className="mt-8 border-t border-border pt-6"
            aria-labelledby="history-methods-heading"
          >
            <h3 id="history-methods-heading" className="text-title-large font-bold">
              Gross receipts by method
            </h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Completed payments in the current filter; refunds are shown separately above.
            </p>
            <dl className="mt-5 grid gap-5 sm:grid-cols-3">
              {["Cash", "UPI", "Other"].map((value) => (
                <div key={value}>
                  <dt className="text-sm text-muted-foreground">{value}</dt>
                  <dd className="mt-2 text-lg font-semibold">
                    <CashierValue
                      value={filtered
                        .filter((row) => row.status === "Completed" && row.method === value)
                        .reduce((sum, row) => sum + row.amount, 0)}
                      money
                    />
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        </section>
      )}
      {message && (
        <p role="status" className="text-sm text-on-secondary-container">
          {message}
        </p>
      )}
      {downloadError && (
        <p role="alert" className="text-sm text-destructive">
          {downloadError}
        </p>
      )}
    </div>
  );
}

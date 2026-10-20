"use client";

import { useState } from "react";
import Link from "next/link";

import { useActivity } from "@workspace/ui/components/activity";
import { AmountBreakdownChart } from "@workspace/ui/components/amount-breakdown-chart";
import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import { Card, CardContent } from "@workspace/ui/components/card";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog";
import { Notice } from "@workspace/ui/components/notice";
import { ArrowRight, Banknote, Clock3, Info, LockKeyhole, ReceiptText, Ticket } from "lucide-react";

import {
  cashierBillRequests as initialBillRequests,
  cashierCounterTokens,
  cashierMoney,
  type CashierPreviewRecord,
  cashierReceipts as initialReceipts,
  cashierRecordTotal,
  cashierSnapshotLabel,
  cashierUnpaidVisits,
} from "@/data/static/cashier-dashboard";

import { CashierActivityBadge } from "./cashier-activity";
import { useCashierPreview } from "./cashier-preview-provider";
import { CashierValue } from "./cashier-value";

export function CashierDashboard() {
  const [selected, setSelected] = useState<CashierPreviewRecord | null>(null);
  const { acknowledge } = useActivity();
  const { settlements, billCount } = useCashierPreview();
  const cashierBillRequests = initialBillRequests.filter(
    (bill) => settlements[bill.id]?.status !== "closed",
  );
  const cashierReceipts = [
    ...initialReceipts,
    ...Object.values(settlements)
      .filter((entry) => entry.status === "paid" || entry.status === "closed")
      .flatMap((entry) => (entry.payment ? [entry.payment] : [])),
  ];
  const cashierCollected = cashierReceipts.reduce((sum, receipt) => sum + receipt.amount, 0);
  const cashierPaymentMix = ["UPI", "Cash", "Other"].map((method) => ({
    label: method,
    amount: cashierReceipts
      .filter((row) => row.method === method)
      .reduce((sum, row) => sum + row.amount, 0),
  }));
  function openRecord(record: CashierPreviewRecord) {
    acknowledge([record.id]);
    setSelected(record);
  }

  const metrics = [
    {
      label: "Bill requests",
      value: billCount,
      detail: "Visits awaiting closure",
      icon: ReceiptText,
      href: "#bill-requests",
      group: "bill-requests",
      surface:
        "border-restaurant-info/20 bg-restaurant-info-soft/55 hover:bg-restaurant-info-soft/75",
      iconStyle: "bg-restaurant-info-soft text-restaurant-info ring-restaurant-info/20",
      countStyle: "text-restaurant-info",
    },
    {
      label: "Counter tokens",
      value: cashierCounterTokens.length,
      detail: "Payment not confirmed",
      icon: Ticket,
      href: "#counter-tokens",
      group: "counter-tokens",
      surface:
        "border-restaurant-warning-ink/20 bg-restaurant-warning-soft/55 hover:bg-restaurant-warning-soft/75",
      iconStyle:
        "bg-restaurant-warning-soft text-restaurant-warning-ink ring-restaurant-warning-ink/20",
      countStyle: "text-restaurant-warning-ink",
    },
    {
      label: "Open unpaid",
      value: cashierUnpaidVisits.length,
      detail: "No bill requested",
      icon: Clock3,
      href: "#unpaid-visits",
      group: "unpaid-visits",
      surface: "border-border bg-muted/45 hover:bg-muted/65",
      iconStyle: "bg-background text-foreground ring-border",
      countStyle: "text-foreground",
    },
    {
      label: "Collected today",
      value: cashierCollected,
      money: true,
      detail: `${cashierReceipts.length} sample payments`,
      icon: Banknote,
      href: "#payment-mix",
      group: undefined,
      surface:
        "border-restaurant-success-ink/20 bg-restaurant-success-soft/55 hover:bg-restaurant-success-soft/75",
      iconStyle:
        "bg-restaurant-success-soft text-restaurant-success-ink ring-restaurant-success-ink/20",
      countStyle: "text-restaurant-success-ink",
    },
  ];

  return (
    <div className="mx-auto max-w-400 space-y-(--space-xl) p-5 sm:p-6 lg:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
        <p className="flex items-center gap-2">
          <Info aria-hidden="true" className="size-4 shrink-0" />
          Design preview · Sample activity
        </p>
        <p className="text-xs">Snapshot at {cashierSnapshotLabel} · Wait times are fixed</p>
      </div>
      <section
        aria-label="Cashier summary"
        className="grid grid-cols-2 gap-(--space-xl) xl:grid-cols-4"
      >
        {metrics.map((metric) => (
          <Button
            key={metric.label}
            variant="outline"
            nativeButton={false}
            render={<a href={metric.href} />}
            className={`h-auto min-h-28 flex-col items-start justify-start gap-3 rounded-card p-4 text-left whitespace-normal sm:p-5 2xl:flex-row 2xl:items-center ${metric.surface}`}
            style={{ borderRadius: "var(--radius-card)" }}
          >
            <span
              aria-hidden="true"
              className={`grid size-11 shrink-0 place-items-center rounded-inset ring-1 ${metric.iconStyle}`}
            >
              <metric.icon className="size-5" strokeWidth={1.8} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-2 text-sm font-semibold text-foreground">
                {metric.label}
                {metric.group && <CashierActivityBadge group={metric.group} />}
              </span>
              <span className="mt-1 block text-xs font-normal text-muted-foreground">
                {metric.detail}
              </span>
            </span>
            <span className={`shrink-0 text-title font-bold tabular-nums ${metric.countStyle}`}>
              <CashierValue value={metric.value} money={metric.money} />
            </span>
          </Button>
        ))}
      </section>

      <div className="grid items-stretch gap-(--space-xl) xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Card
          className="min-w-0 rounded-card ring-border"
          style={{ borderRadius: "var(--radius-card)" }}
        >
          <CardContent>
            <section
              id="bill-requests"
              aria-labelledby="bill-heading"
              className="scroll-mt-56 xl:scroll-mt-36"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 id="bill-heading" className="text-heading font-bold">
                  Bill requests
                </h2>
                <CashierActivityBadge group="bill-requests" interactive />
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                Review the final bill before recording payment.
              </p>
              <div className="mt-5 divide-y divide-border">
                {cashierBillRequests.map((bill) => (
                  <article key={bill.id} className="py-5 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-heading font-bold">Table {bill.table}</h3>
                          <CashierActivityBadge id={bill.id} />
                        </div>
                        <p className="mt-1 text-caption text-muted-foreground">
                          {bill.orders} accepted orders · {bill.visit}
                        </p>
                      </div>
                      <p className="text-heading font-bold tabular-nums">
                        {cashierMoney(cashierRecordTotal(bill))}
                      </p>
                    </div>
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                      <div className="space-y-2">
                        <Badge variant="warning">
                          <ReceiptText aria-hidden="true" className="size-3.5" />
                          {settlements[bill.id]?.status === "paid"
                            ? "Paid · Visit open"
                            : settlements[bill.id]?.status === "pending"
                              ? "Check payment"
                              : "Bill requested"}
                        </Badge>
                        <p className="flex items-center gap-1.5 text-caption text-muted-foreground">
                          <Clock3 aria-hidden="true" className="size-3.5" />
                          Requested {bill.minutes} min ago
                        </p>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        nativeButton={false}
                        render={
                          <Link
                            href={`/cashier/bill-requests?bill=${encodeURIComponent(bill.id)}`}
                          />
                        }
                        aria-label={`Review bill for Table ${bill.table}`}
                        className="w-full sm:w-auto"
                      >
                        Review bill
                        <ArrowRight aria-hidden="true" />
                      </Button>
                    </div>
                  </article>
                ))}
                {!cashierBillRequests.length && (
                  <p className="py-5 text-sm/6 text-muted-foreground">
                    All requested preview visits have been settled and closed.
                  </p>
                )}
              </div>
              <p className="mt-5 flex items-start gap-2 text-caption text-muted-foreground">
                <LockKeyhole aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
                New food ordering is locked on these visits during settlement.
              </p>
            </section>
          </CardContent>
        </Card>
        <Card
          className="min-w-0 rounded-card ring-border"
          style={{ borderRadius: "var(--radius-card)" }}
        >
          <CardContent>
            <section
              id="counter-tokens"
              aria-labelledby="tokens-heading"
              className="scroll-mt-56 xl:scroll-mt-36"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 id="tokens-heading" className="text-heading font-bold">
                  Counter tokens
                </h2>
                <CashierActivityBadge group="counter-tokens" interactive />
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                Waiting for payment verification. Oldest first.
              </p>
              <ul className="mt-4 divide-y divide-border">
                {cashierCounterTokens.map((token) => (
                  <li key={token.id} className="py-2">
                    <button
                      type="button"
                      onClick={() => openRecord(token)}
                      aria-label={`Open token ${token.id} for Table ${token.table}`}
                      className="flex min-h-20 w-full flex-wrap items-center justify-between gap-3 rounded-inset px-2 py-4 text-left outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <span>
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="text-base font-bold tabular-nums">{token.id}</span>
                          <CashierActivityBadge id={token.id} />
                        </span>
                        <span className="mt-1 block text-caption text-muted-foreground">
                          Table {token.table} ·{" "}
                          {token.items.reduce((sum, item) => sum + item.quantity, 0)} items ·{" "}
                          {token.minutes} min
                        </span>
                      </span>
                      <span className="flex items-center gap-3">
                        <span className="text-sm font-semibold tabular-nums">
                          {cashierMoney(cashierRecordTotal(token))}
                        </span>
                        <ArrowRight aria-hidden="true" className="size-4 text-primary" />
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              <p className="mt-3 rounded-inset bg-muted px-3 py-2 text-caption text-muted-foreground">
                Tokens are not kitchen orders until payment is confirmed.
              </p>
            </section>
          </CardContent>
        </Card>
        <Card
          className="min-w-0 rounded-card ring-border"
          style={{ borderRadius: "var(--radius-card)" }}
        >
          <CardContent>
            <section
              id="unpaid-visits"
              aria-labelledby="unpaid-heading"
              className="scroll-mt-56 xl:scroll-mt-36"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 id="unpaid-heading" className="text-heading font-bold">
                  Unpaid visits to review
                </h2>
                <CashierActivityBadge group="unpaid-visits" interactive />
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                Open visits without a bill request. Oldest first.
              </p>
              <ul className="mt-4 divide-y divide-border">
                {cashierUnpaidVisits.map((visit) => (
                  <li key={visit.id}>
                    <button
                      type="button"
                      onClick={() => openRecord(visit)}
                      aria-label={`Review unpaid visit for Table ${visit.table}`}
                      className="flex min-h-20 w-full flex-wrap items-center justify-between gap-3 rounded-inset px-2 py-4 text-left outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <span>
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold">Table {visit.table}</span>
                          <CashierActivityBadge id={visit.id} />
                        </span>
                        <span className="mt-1 block text-caption text-muted-foreground">
                          {visit.orders} accepted {visit.orders === 1 ? "order" : "orders"} · Open{" "}
                          {visit.minutes} min
                        </span>
                      </span>
                      <span className="flex items-center gap-3">
                        <span className="text-sm font-semibold tabular-nums">
                          {cashierMoney(cashierRecordTotal(visit))}
                        </span>
                        <ArrowRight aria-hidden="true" className="size-4 text-primary" />
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          </CardContent>
        </Card>
        <Card
          className="min-w-0 rounded-card ring-border"
          style={{ borderRadius: "var(--radius-card)" }}
        >
          <CardContent>
            <section
              id="payment-mix"
              aria-labelledby="mix-heading"
              className="scroll-mt-56 xl:scroll-mt-36"
            >
              <h2 id="mix-heading" className="text-heading font-bold">
                Today’s payment mix
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">Completed sample payments only.</p>
              <div className="mt-5">
                <AmountBreakdownChart
                  data={cashierPaymentMix}
                  label="Today's collected payments by method"
                />
              </div>
              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4 text-sm">
                <span className="font-semibold">Total collected</span>
                <span className="text-heading font-bold tabular-nums">
                  <CashierValue value={cashierCollected} money />
                </span>
              </div>
            </section>
          </CardContent>
        </Card>
      </div>
      <Notice tone="neutral" icon={<Info className="size-4" />}>
        Payment status stays separate from kitchen status. Verify receipt before recording any
        payment.
      </Notice>

      <Dialog
        open={selected !== null}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      >
        {selected && (
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {selected.kind === "token"
                  ? `Token ${selected.id}`
                  : `Table ${selected.table} · ${selected.kind === "bill" ? "Bill review" : "Unpaid visit"}`}
              </DialogTitle>
              <DialogDescription>
                {selected.kind === "token"
                  ? `Table ${selected.table} · Not sent to kitchen`
                  : selected.visit}
              </DialogDescription>
            </DialogHeader>
            <Notice
              tone={selected.kind === "bill" ? "warning" : "neutral"}
              icon={<Info className="size-4" />}
            >
              {selected.note}
            </Notice>
            <ul className="divide-y divide-border">
              {selected.items.map((item) => (
                <li key={item.name} className="flex justify-between gap-4 py-3 text-sm">
                  <span>
                    {item.name} × {item.quantity}
                  </span>
                  <span className="shrink-0 font-semibold tabular-nums">
                    {cashierMoney(item.amount)}
                  </span>
                </li>
              ))}
            </ul>
            <div className="space-y-3 border-t border-border pt-4">
              {selected.charges > 0 && (
                <p className="flex justify-between gap-4 text-sm text-muted-foreground">
                  <span>Taxes & charges</span>
                  <span className="tabular-nums">{cashierMoney(selected.charges)}</span>
                </p>
              )}
              <p className="flex justify-between gap-4 text-heading font-bold">
                <span>{selected.kind === "unpaid" ? "Running bill" : "Total"}</span>
                <span className="tabular-nums">{cashierMoney(cashierRecordTotal(selected))}</span>
              </p>
            </div>
            <p className="text-caption text-muted-foreground">
              Read-only design preview. Payment recording and visit closure will be designed in Bill
              Settlement.
            </p>
            <DialogFooter>
              <DialogClose render={<Button variant="outline" />}>Back to dashboard</DialogClose>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}

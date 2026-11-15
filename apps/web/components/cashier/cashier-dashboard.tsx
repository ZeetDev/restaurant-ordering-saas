"use client";

import { useRef, useState } from "react";
import Image from "next/image";

import { useActivity } from "@workspace/ui/behavior/activity";
import { AmountBreakdownChart } from "@workspace/ui/behavior/amount-breakdown-chart";
import {
  Alert as NativeM3Alert,
  AlertDescription as NativeM3AlertDescription,
} from "@workspace/ui/components/m3e/alert";
import { Badge } from "@workspace/ui/components/m3e/badge";
import { Button } from "@workspace/ui/components/m3e/button";
import { Card, CardContent } from "@workspace/ui/components/m3e/card";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/m3e/dialog";
// @icons confirmation_number payments receipt_long schedule
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Input } from "@workspace/ui/components/m3e/input";
import { Item as NativeM3Item } from "@workspace/ui/components/m3e/item";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@workspace/ui/components/m3e/tabs";
import { useStickyColumns } from "@workspace/ui/hooks/use-sticky-columns";

import { cashierBalance, sortCashierByWait } from "@/lib/cashier-bills";
import { tokenBill } from "@/lib/cashier-counter-tokens";
import { cashierItemLabel } from "@/lib/cashier-receipts";

import { PreviewReference } from "@/components/preview-reference";
import { DedicatedWorkspaceLink as Link } from "@/components/service/dedicated-workspace-link";

import {
  cashierMoney,
  type CashierPreviewRecord,
  cashierRecordTotal,
  cashierSnapshotLabel,
  cashierTokenFoodImages,
} from "@/data/static/cashier-dashboard";

import { CashierActivityBadge } from "./cashier-activity";
import { useCashierPreview } from "./cashier-preview-provider";
import { CashierValue } from "./cashier-value";

export function CashierDashboard() {
  const leftRef = useRef<HTMLDivElement>(null);
  const rightRef = useRef<HTMLElement>(null);
  const stickyColumn = useStickyColumns(leftRef, rightRef);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("bills");
  const [tokensExpanded, setTokensExpanded] = useState(false);
  const { acknowledge } = useActivity();
  const {
    session,
    settlements,
    billCount,
    tokenResults,
    tokenCancellations,
    tokenDrafts,
    bills: initialBillRequests,
    openVisits: cashierUnpaidVisits,
    history,
    tokens: initialCounterTokens,
  } = useCashierPreview();
  const selected =
    [...initialBillRequests, ...cashierUnpaidVisits, ...initialCounterTokens].find(
      (record) => record.id === selectedId,
    ) ?? null;
  const cashierCounterTokens = initialCounterTokens
    .filter((token) => !tokenCancellations[token.id] && tokenResults[token.id]?.status !== "sent")
    .map((token) => {
      const draft = tokenDrafts[token.id];
      return draft ? tokenBill(token, draft) : token;
    });
  const cashierBillRequests = initialBillRequests.filter(
    (bill) => settlements[bill.id]?.status !== "closed",
  );
  const filteredBills = sortCashierByWait(cashierBillRequests).filter((bill) => {
    const query = search
      .trim()
      .toLowerCase()
      .replace(/^table\s*/, "");
    return !query || String(bill.table).includes(query) || bill.visit.toLowerCase().includes(query);
  });
  const filteredVisits = sortCashierByWait(cashierUnpaidVisits, "visitMinutes").filter((visit) => {
    const query = search
      .trim()
      .toLowerCase()
      .replace(/^table\s*/, "");
    return (
      !query || String(visit.table).includes(query) || visit.visit.toLowerCase().includes(query)
    );
  });
  const cashierReceipts = history.filter(
    (row) => row.date === "2026-10-18" && row.status === "Completed",
  );
  const cashierCollected = cashierReceipts.reduce((sum, receipt) => sum + receipt.amount, 0);
  const cashierPaymentMix = ["UPI", "Cash", "Other"].map((method) => ({
    label: method,
    amount: cashierReceipts
      .filter((row) => row.method === method)
      .reduce((sum, row) => sum + row.amount, 0),
  }));
  function openRecord(record: CashierPreviewRecord) {
    acknowledge([record.id]);
    setSelectedId(record.id);
  }

  const renderBillCards = () =>
    filteredBills.map((bill) => {
      const status = settlements[bill.id]?.status ?? "unpaid";
      return (
        <Link
          key={bill.id}
          href={`/cashier/bill-requests?bill=${encodeURIComponent(bill.id)}`}
          onClick={() => acknowledge([bill.id])}
          aria-label={`Review bill for Table ${bill.table}`}
          className="group flex min-w-0 flex-col overflow-hidden rounded-md border border-border bg-card text-card-foreground outline-none hover:border-primary/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 pt-4 sm:px-5 sm:pt-5">
            <div className="min-w-0">
              <h3 className="flex flex-wrap items-center gap-2 text-lg font-bold tracking-tight">
                Table {bill.table}
                <CashierActivityBadge id={bill.id} />
              </h3>
              <p className="mt-1 text-xs/5 text-muted-foreground">{bill.visit}</p>
            </div>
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
                status === "paid" ? "success" : status === "pending" ? "warning" : "info",
              )}
            >
              <Icon name="receipt_long" aria-hidden="true" className="size-3.5" />
              {status === "paid"
                ? "Paid · Visit open"
                : status === "pending"
                  ? "Check payment"
                  : "Bill requested"}
            </Badge>
          </div>
          <dl className="my-4 grid grid-cols-3 divide-x divide-border px-4 text-sm sm:px-5">
            <div>
              <dt className="text-xs/5 text-muted-foreground">Accepted orders</dt>
              <dd className="mt-1 text-base font-semibold tabular-nums">
                <CashierValue value={bill.orders} />
              </dd>
            </div>
            <div className="px-3">
              <dt className="text-xs/5 text-muted-foreground">Requested</dt>
              <dd className="mt-1 text-base font-semibold tabular-nums">{bill.minutes} min</dd>
            </div>
            <div className="pl-3">
              <dt className="text-xs/5 text-muted-foreground">Items</dt>
              <dd className="mt-1 text-base font-semibold tabular-nums">
                {bill.items.reduce((sum, item) => sum + item.quantity, 0)}
              </dd>
            </div>
          </dl>
          <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3 sm:px-5">
            <div>
              <p className="text-xs/5 text-muted-foreground">Balance due</p>
              <p className="text-xl font-bold tabular-nums">
                <CashierValue value={status === "paid" ? 0 : cashierBalance(bill)} money />
              </p>
            </div>
            <span className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold group-hover:underline">
              Review bill
              <Icon name="arrow_forward" aria-hidden="true" className="size-4" />
            </span>
          </div>
        </Link>
      );
    });
  const renderVisitCards = () =>
    filteredVisits.map((visit) => (
      <NativeM3Item
        key={visit.id}
        render={
          <button
            type="button"
            onClick={() => openRecord(visit)}
            aria-label={`Review unpaid visit for Table ${visit.table}`}
          />
        }
      >
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 pt-4 sm:px-5 sm:pt-5">
          <div className="min-w-0">
            <h3 className="flex flex-wrap items-center gap-2 text-lg font-bold tracking-tight">
              Table {visit.table}
              <CashierActivityBadge id={visit.id} />
            </h3>
            <p className="mt-1 text-xs/5 text-muted-foreground">{visit.visit}</p>
          </div>
          <Badge variant={"outline"}>
            <Icon name="schedule" aria-hidden="true" className="size-3.5" />
            {visit.billRequested ? "Bill requested · Floor review" : "Visit open"}
          </Badge>
        </div>
        <dl className="my-4 grid w-full grid-cols-3 divide-x divide-border px-4 text-sm sm:px-5">
          <div>
            <dt className="text-xs/5 text-muted-foreground">Accepted orders</dt>
            <dd className="mt-1 text-base font-semibold tabular-nums">
              <CashierValue value={visit.orders} />
            </dd>
          </div>
          <div className="px-3">
            <dt className="text-xs/5 text-muted-foreground">Open for</dt>
            <dd className="mt-1 text-base font-semibold tabular-nums">{visit.minutes} min</dd>
          </div>
          <div className="pl-3">
            <dt className="text-xs/5 text-muted-foreground">Items</dt>
            <dd className="mt-1 text-base font-semibold tabular-nums">
              {visit.items.reduce((sum, item) => sum + item.quantity, 0)}
            </dd>
          </div>
        </dl>
        <div className="mt-auto flex w-full flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3 sm:px-5">
          <div>
            <p className="text-xs/5 text-muted-foreground">Balance due</p>
            <p className="text-xl font-bold tabular-nums">
              <CashierValue value={cashierBalance(visit)} money />
            </p>
          </div>
          <span className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold group-hover:underline">
            Review visit
            <Icon name="arrow_forward" aria-hidden="true" className="size-4" />
          </span>
        </div>
      </NativeM3Item>
    ));

  const metrics = [
    {
      label: "Bill requests",
      value: billCount,
      detail: "Visits awaiting closure",
      icon: "receipt_long",
      href: "#tables-bills",
      group: "bill-requests",
      surface: "border-secondary/20 bg-secondary-container/55 hover:bg-secondary-container/75",
      iconStyle: "bg-secondary-container text-secondary ring-secondary/20",
      countStyle: "text-secondary",
    },
    {
      label: "Counter tokens",
      value: cashierCounterTokens.length,
      detail: "Payment not confirmed",
      icon: "confirmation_number",
      href: "#counter-tokens",
      group: "counter-tokens",
      surface:
        "border-on-tertiary-container/20 bg-tertiary-container/55 hover:bg-tertiary-container/75",
      iconStyle: "bg-tertiary-container text-on-tertiary-container ring-on-tertiary-container/20",
      countStyle: "text-on-tertiary-container",
    },
    {
      label: "Before settlement",
      value: cashierUnpaidVisits.length,
      detail: "Includes visits with no orders",
      icon: "schedule",
      href: "#tables-bills",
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
      icon: "payments",
      href: "#payment-mix",
      group: undefined,
      surface:
        "border-on-secondary-container/20 bg-secondary-container/55 hover:bg-secondary-container/75",
      iconStyle:
        "bg-secondary-container text-on-secondary-container ring-on-secondary-container/20",
      countStyle: "text-on-secondary-container",
    },
  ];

  return (
    <div className="@container mx-auto max-w-400 space-y-6 p-5 sm:p-6 lg:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
        <p className="flex items-center gap-2">
          <Icon name="info" aria-hidden="true" className="size-4 shrink-0" />
          Design preview · Sample activity
        </p>
        <p className="text-xs">Snapshot at {cashierSnapshotLabel} · Wait times are fixed</p>
      </div>
      <section
        aria-label="Cashier summary"
        className="grid grid-cols-1 gap-3 sm:gap-6 @min-[19rem]:grid-cols-2 @min-[56rem]:grid-cols-4"
      >
        {metrics.map((metric) => (
          <Button
            key={metric.label}
            nativeButton={false}
            render={<a href={metric.href} />}
            onClick={() => {
              if (metric.group === "bill-requests" || metric.group === "unpaid-visits") {
                setActiveTab(metric.group === "bill-requests" ? "bills" : "visits");
                setSearch("");
                acknowledge(
                  (metric.group === "bill-requests"
                    ? cashierBillRequests
                    : cashierUnpaidVisits
                  ).map((record) => record.id),
                );
              }
            }}
            variant={"outline"}
          >
            <span
              aria-hidden="true"
              className={`hidden size-11 shrink-0 place-items-center rounded-md ring-1 sm:grid ${metric.iconStyle}`}
            >
              <Icon name={metric.icon} className="size-5" />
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
            <span
              className={`text-title-large font-bold tabular-nums sm:col-span-2 sm:text-headline-small ${metric.countStyle}`}
            >
              <CashierValue value={metric.value} money={metric.money} />
            </span>
          </Button>
        ))}
      </section>

      <div className="grid items-start gap-6 @min-[64rem]:grid-cols-4">
        <div
          ref={leftRef}
          className="min-w-0 space-y-6 @min-[64rem]:col-span-3"
          style={stickyColumn === "left" ? { position: "sticky", top: 120 } : undefined}
        >
          <Card>
            <CardContent>
              <section
                id="tables-bills"
                aria-labelledby="tables-bills-heading"
                className="scroll-mt-56 xl:scroll-mt-36"
              >
                <h2 id="tables-bills-heading" className="text-title-large font-bold">
                  Tables & bills
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Settle requested bills or review open table visits.
                </p>
                <Tabs
                  value={activeTab}
                  onValueChange={(value) => {
                    setActiveTab(String(value));
                    acknowledge(
                      (value === "all"
                        ? [...filteredBills, ...filteredVisits]
                        : value === "bills"
                          ? filteredBills
                          : filteredVisits
                      ).map((record) => record.id),
                    );
                  }}
                >
                  <TabsList
                    aria-label="Tables and bills"
                    activateOnFocus={false}
                    variant={"segmented"}
                  >
                    <TabsTrigger value="all">
                      All tables
                      <Badge variant={"outline"}>
                        <CashierValue
                          value={cashierBillRequests.length + cashierUnpaidVisits.length}
                        />
                      </Badge>
                    </TabsTrigger>
                    <TabsTrigger value="bills">
                      Bill requests
                      <Badge variant={"secondary"}>
                        <CashierValue value={cashierBillRequests.length} />
                      </Badge>
                      <CashierActivityBadge group="bill-requests" />
                    </TabsTrigger>
                    <TabsTrigger value="visits">
                      Open visits
                      <Badge variant={"outline"}>
                        <CashierValue value={cashierUnpaidVisits.length} />
                      </Badge>
                      <CashierActivityBadge group="unpaid-visits" />
                    </TabsTrigger>
                  </TabsList>
                  <div className="relative">
                    <label className="sr-only" htmlFor="cashier-dashboard-search">
                      Search table or visit
                    </label>
                    <Icon
                      name="search"
                      aria-hidden="true"
                      className="pointer-events-none absolute top-3.5 left-4 size-5 text-muted-foreground"
                    />
                    <Input
                      id="cashier-dashboard-search"
                      type="search"
                      placeholder="Search table or visit…"
                      value={search}
                      onChange={(event) => {
                        setSearch(event.target.value);
                      }}
                    ></Input>
                    {search && (
                      <Button
                        aria-label="Clear bill search"
                        onClick={() => {
                          setSearch("");
                        }}
                        variant={"ghost"}
                        size={"icon"}
                      >
                        <Icon name="close" aria-hidden="true" className="size-4" />
                      </Button>
                    )}
                  </div>
                  <p role="status" className="text-xs text-muted-foreground">
                    <CashierValue
                      value={
                        activeTab === "all"
                          ? filteredBills.length + filteredVisits.length
                          : activeTab === "bills"
                            ? filteredBills.length
                            : filteredVisits.length
                      }
                    />{" "}
                    {activeTab === "all" ? "tables" : activeTab === "bills" ? "bills" : "visits"}{" "}
                    shown · {activeTab === "all" ? "Bill requests first" : "Oldest first"}
                  </p>
                  <TabsContent value="all">
                    <div className="grid gap-5 sm:grid-cols-2">
                      {renderBillCards()}
                      {renderVisitCards()}
                    </div>
                    {filteredBills.length + filteredVisits.length === 0 && (
                      <div className="rounded-md bg-muted p-6 text-center">
                        <p className="font-semibold">
                          {search ? "No matching tables or visits" : "No tables to review"}
                        </p>
                        {search && (
                          <Button onClick={() => setSearch("")} variant={"outline"}>
                            Clear search
                          </Button>
                        )}
                      </div>
                    )}
                  </TabsContent>
                  <TabsContent value="bills">
                    <div id="cashier-dashboard-bills" className="grid gap-5 sm:grid-cols-2">
                      {renderBillCards()}
                    </div>
                    {!filteredBills.length && (
                      <div className="rounded-md bg-muted p-6 text-center">
                        <Icon
                          name="search"
                          aria-hidden="true"
                          className="mx-auto mb-3 size-6 text-muted-foreground"
                        />
                        <h3 className="font-semibold">
                          {search
                            ? "No matching tables or visits"
                            : activeTab === "bills"
                              ? "No bills awaiting closure"
                              : "No open visits to review"}
                        </h3>
                        <p className="mt-2 text-sm text-muted-foreground">
                          {search
                            ? "Try another table or visit, or clear your search."
                            : activeTab === "bills"
                              ? "Requested bills will appear here when ready for settlement."
                              : "Visits without a bill request will appear here."}
                        </p>
                        {search && (
                          <Button onClick={() => setSearch("")} variant={"outline"}>
                            Clear search
                          </Button>
                        )}
                      </div>
                    )}
                    {filteredBills.length > 0 && (
                      <p className="mt-5 flex items-start gap-2 text-body-small text-muted-foreground">
                        <Icon name="lock" aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
                        New food ordering is locked on these visits during settlement.
                      </p>
                    )}
                  </TabsContent>
                  <TabsContent value="visits">
                    <p className="mb-4 text-sm text-muted-foreground">
                      Open visits without a bill request. Review with floor staff before settlement.
                    </p>
                    <div id="cashier-dashboard-unpaid" className="mt-4 grid gap-5 sm:grid-cols-2">
                      {renderVisitCards()}
                    </div>
                    {!filteredVisits.length && (
                      <div className="rounded-md bg-muted p-6 text-center">
                        <Icon
                          name="search"
                          aria-hidden="true"
                          className="mx-auto mb-3 size-6 text-muted-foreground"
                        />
                        <h3 className="font-semibold">
                          {search
                            ? "No matching tables or visits"
                            : activeTab === "bills"
                              ? "No bills awaiting closure"
                              : "No open visits to review"}
                        </h3>
                        <p className="mt-2 text-sm text-muted-foreground">
                          {search
                            ? "Try another table or visit, or clear your search."
                            : activeTab === "bills"
                              ? "Requested bills will appear here when ready for settlement."
                              : "Visits without a bill request will appear here."}
                        </p>
                        {search && (
                          <Button onClick={() => setSearch("")} variant={"outline"}>
                            Clear search
                          </Button>
                        )}
                      </div>
                    )}
                  </TabsContent>
                </Tabs>
              </section>
            </CardContent>
          </Card>
        </div>
        <aside
          aria-label="Counter tokens and collections"
          ref={rightRef}
          className="min-w-0 space-y-6 @min-[64rem]:col-span-1"
          style={stickyColumn === "right" ? { position: "sticky", top: 120 } : undefined}
        >
          <Card>
            <CardContent>
              <section
                id="counter-tokens"
                aria-labelledby="tokens-heading"
                className="scroll-mt-56 xl:scroll-mt-36"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 id="tokens-heading" className="text-title-large font-bold">
                    Counter tokens
                  </h2>
                  <CashierActivityBadge group="counter-tokens" interactive />
                </div>
                <p className="mt-1 text-sm text-muted-foreground">
                  Waiting for payment verification. Oldest first.
                </p>
                <ul id="cashier-dashboard-tokens" className="mt-5 divide-y divide-border">
                  {cashierCounterTokens
                    .slice(0, tokensExpanded ? cashierCounterTokens.length : 1)
                    .map((token) => (
                      <li key={token.id} className="space-y-4 py-5 first:pt-0 last:pb-0">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-semibold">
                          <span>Table {token.table}</span>
                          <span className="flex items-center gap-2">
                            <PreviewReference id={token.id} />
                            <CashierActivityBadge id={token.id} />
                          </span>
                        </div>
                        <ul className="space-y-3" aria-label={`Items for token ${token.id}`}>
                          {token.items.map((item, itemIndex) => (
                            <li
                              key={item.lineId ?? `${item.name}:${itemIndex}`}
                              className="flex flex-wrap items-center justify-between gap-3 text-sm"
                            >
                              <span className="flex min-w-0 flex-1 items-center gap-2.5">
                                {cashierTokenFoodImages[item.name]?.position ? (
                                  <span
                                    aria-hidden="true"
                                    className="size-9 shrink-0 bg-no-repeat"
                                    style={{
                                      backgroundImage: `url(${cashierTokenFoodImages[item.name]!.src})`,
                                      backgroundSize: "200% 200%",
                                      backgroundPosition:
                                        cashierTokenFoodImages[item.name]!.position,
                                    }}
                                  />
                                ) : cashierTokenFoodImages[item.name] ? (
                                  <Image
                                    src={cashierTokenFoodImages[item.name]!.src}
                                    alt=""
                                    width={36}
                                    height={36}
                                    sizes="36px"
                                    draggable={false}
                                    className="pointer-events-none size-9 shrink-0 object-contain select-none"
                                  />
                                ) : null}
                                <span className="min-w-0 font-semibold wrap-anywhere">
                                  {cashierItemLabel(item)}
                                </span>
                              </span>
                              <Badge variant={"outline"}>
                                × <CashierValue value={item.quantity} />
                              </Badge>
                            </li>
                          ))}
                        </ul>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                            <Icon name="schedule" aria-hidden="true" className="size-3.5" />
                            Waiting {token.minutes} min
                          </p>
                          <p className="text-sm font-semibold tabular-nums">
                            <CashierValue value={cashierRecordTotal(token)} money />
                          </p>
                        </div>
                        <Button
                          render={<Link href={`/cashier/counter-tokens?token=${token.id}`} />}
                          onClick={() => acknowledge([token.id])}
                          variant={"outline"}
                        >
                          Review token
                          <Icon name="arrow_forward" aria-hidden="true" className="size-4" />
                        </Button>
                      </li>
                    ))}
                </ul>
                <p className="mt-3 rounded-md bg-muted px-3 py-2 text-body-small text-muted-foreground">
                  Tokens are not kitchen orders until payment is confirmed.
                </p>
              </section>
            </CardContent>
            {cashierCounterTokens.length > 1 && (
              <div className="border-t border-border px-5 py-3 sm:px-6">
                <Button
                  aria-controls="cashier-dashboard-tokens"
                  aria-expanded={tokensExpanded}
                  onClick={() => setTokensExpanded((expanded) => !expanded)}
                  variant={"link"}
                >
                  {tokensExpanded ? "Hide" : "Show all tokens"}
                  <Icon
                    name="arrow_downward"
                    aria-hidden="true"
                    className={tokensExpanded ? "size-4 rotate-180" : "size-4"}
                  />
                  {!tokensExpanded && (
                    <Badge variant={"tertiary"}>
                      <CashierValue value={cashierCounterTokens.length - 1} />
                    </Badge>
                  )}
                </Button>
              </div>
            )}
          </Card>
          <Card>
            <CardContent>
              <section
                id="payment-mix"
                aria-labelledby="mix-heading"
                className="scroll-mt-56 xl:scroll-mt-36"
              >
                <h2 id="mix-heading" className="text-title-large font-bold">
                  Today’s payment mix
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Completed sample payments only.
                </p>
                <div className="mt-5">
                  <AmountBreakdownChart
                    data={cashierPaymentMix.map((method) => ({
                      ...method,
                      icon: (
                        <Image
                          src={`/images/payments/${method.label.toLowerCase()}.png`}
                          alt=""
                          width={36}
                          height={36}
                          sizes="36px"
                          className="size-9 object-contain"
                        />
                      ),
                    }))}
                    label="Today's collected payments by method"
                  />
                </div>
                <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4 text-sm">
                  <span className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Icon name="receipt_long" aria-hidden="true" className="size-4" />
                    <CashierValue value={cashierReceipts.length} /> completed sample payments
                  </span>
                </div>
              </section>
            </CardContent>
          </Card>
        </aside>
      </div>
      <NativeM3Alert variant={"default"} role={"status"}>
        {<Icon name="info" className="size-4" />}
        <NativeM3AlertDescription>
          Payment status stays separate from kitchen status. Verify receipt before recording any
          payment.
        </NativeM3AlertDescription>
      </NativeM3Alert>

      <Dialog
        open={selected !== null && session === "active"}
        onOpenChange={(open) => {
          if (!open) setSelectedId(null);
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
            <NativeM3Alert variant={"default"} role={"status"}>
              {<Icon name="info" className="size-4" />}
              <NativeM3AlertDescription>{selected.note}</NativeM3AlertDescription>
            </NativeM3Alert>
            <ul className="divide-y divide-border">
              {selected.items.map((item, index) => (
                <li
                  key={`${selected.id}:${index}`}
                  className="flex justify-between gap-4 py-3 text-sm"
                >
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
              <p className="flex justify-between gap-4 text-title-large font-bold">
                <span>{selected.kind === "token" ? "Total" : "Balance due"}</span>
                <span className="tabular-nums">
                  {cashierMoney(
                    selected.kind === "token"
                      ? cashierRecordTotal(selected)
                      : cashierBalance(selected),
                  )}
                </span>
              </p>
            </div>
            <p className="text-body-small text-muted-foreground">
              Read-only design preview. Use Bill Requests to record a preview payment and close a
              visit.
            </p>
            <DialogFooter>
              <Button
                nativeButton={false}
                render={
                  <Link href={`/cashier/unpaid-visits?visit=${encodeURIComponent(selected.id)}`} />
                }
              >
                Open visit review
              </Button>
              <DialogClose render={<Button variant={"outline"}></Button>}>
                Back to dashboard
              </DialogClose>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}

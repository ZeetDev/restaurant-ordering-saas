"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { useActivity, useActivityOpened } from "@workspace/ui/behavior/activity";
import {
  Alert as NativeM3Alert,
  AlertDescription as NativeM3AlertDescription,
  AlertTitle as NativeM3AlertTitle,
} from "@workspace/ui/components/m3e/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@workspace/ui/components/m3e/alert-dialog";
import { Badge } from "@workspace/ui/components/m3e/badge";
import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Input } from "@workspace/ui/components/m3e/input";
import { Tabs, TabsList, TabsTrigger } from "@workspace/ui/components/m3e/tabs";

import { cashierBalance } from "@/lib/cashier-bills";

import Link from "@/components/service/operation-navigation";
import { useOperationHref } from "@/components/service/operation-navigation";

import { CashierActivityBadge } from "./cashier-activity";
import { CashierEmpty, CashierPreviewNotice, CashierSelect } from "./cashier-controls";
import { CashierPendingCheckouts } from "./cashier-pending-checkouts";
import { useCashierPreview } from "./cashier-preview-provider";
import { CashierValue } from "./cashier-value";
import styles from "./cashier-workspace.module.css";

export function CashierUnpaidVisits({ initialVisitId }: { initialVisitId?: string }) {
  const preview = useCashierPreview();
  const router = useRouter();
  const operationHref = useOperationHref();
  const { acknowledge } = useActivity();
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState("all");
  const [sort, setSort] = useState("oldest");
  const [opening, setOpening] = useState(0);
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState("");
  const [offline, setOffline] = useState(false);
  const records = [
    ...preview.openVisits,
    ...preview.bills.filter(
      (bill) => !["paid", "closed"].includes(preview.settlements[bill.id]?.status ?? "unpaid"),
    ),
  ];
  const isWithCashier = (id: string) => preview.bills.some((bill) => bill.id === id);
  const isRequested = (id: string) =>
    isWithCashier(id) || !!preview.openVisits.find((visit) => visit.id === id)?.billRequested;
  const openVisits = records.filter((visit) => !isRequested(visit.id));
  const requestedVisits = records.filter((visit) => isRequested(visit.id));
  const oldest = records.reduce<(typeof records)[number] | undefined>(
    (previous, visit) =>
      !previous ||
      (visit.visitMinutes ?? visit.minutes) > (previous.visitMinutes ?? previous.minutes)
        ? visit
        : previous,
    undefined,
  );
  const visible = records
    .filter(
      (visit) =>
        (tab === "all" || isRequested(visit.id) === (tab === "requested")) &&
        `table ${visit.table} ${visit.visit}`.toLowerCase().includes(query.trim().toLowerCase()),
    )
    .sort((a, b) =>
      sort === "balance"
        ? cashierBalance(b) - cashierBalance(a)
        : (b.visitMinutes ?? b.minutes) - (a.visitMinutes ?? a.minutes),
    );
  const selected = records.find((visit) => visit.id === initialVisitId);
  const emptyVisit = !!selected && preview.emptyVisitIds.includes(selected.id);
  const emptyVisitIssue = selected && emptyVisit ? preview.emptyVisitIssue(selected.id) : null;
  useActivityOpened(
    selected ? [selected.id] : initialVisitId ? [] : visible.map((visit) => visit.id),
    `unpaid:${initialVisitId ?? "queue"}:${tab}:${opening}`,
  );
  function clear() {
    setQuery("");
    setTab("all");
    setOpening((value) => value + 1);
  }

  return (
    <div className="mx-auto max-w-400 space-y-6 p-5 sm:p-6 lg:p-8">
      <CashierPreviewNotice />
      <CashierPendingCheckouts />
      {initialVisitId ? (
        selected ? (
          <>
            <Button
              nativeButton={false}
              render={<Link href="/cashier/unpaid-visits" />}
              variant={"outline"}
            >
              <Icon name="arrow_back" aria-hidden="true" />
              Back to visits
            </Button>
            <div className={styles.details}>
              <section className={styles.section} aria-labelledby="unpaid-detail-heading">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 id="unpaid-detail-heading" className="text-headline-small font-bold">
                      Table {selected.table}
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">{selected.visit}</p>
                  </div>
                  <CashierActivityBadge id={selected.id} interactive />
                </div>
                <p className="mt-5 text-sm/6 text-muted-foreground">{selected.note}</p>
                <ul className="mt-6 divide-y divide-border">
                  {selected.items.map((item, index) => (
                    <li
                      key={`${selected.visit}:${index}`}
                      className="flex justify-between gap-4 py-4 text-sm"
                    >
                      <span>
                        {item.name} × {item.quantity}
                      </span>
                      <strong className="shrink-0 tabular-nums">
                        <CashierValue value={item.amount} money />
                      </strong>
                    </li>
                  ))}
                </ul>
                <dl className="space-y-3 border-t border-dashed border-border pt-5">
                  <div className="flex justify-between text-sm">
                    <dt>Taxes & charges</dt>
                    <dd>
                      <CashierValue value={selected.charges} money />
                    </dd>
                  </div>
                  <div className="flex justify-between text-title-large font-bold">
                    <dt>Balance due</dt>
                    <dd>
                      <CashierValue value={cashierBalance(selected)} money />
                    </dd>
                  </div>
                </dl>
              </section>
              <section className={styles.section} aria-labelledby="unpaid-next-heading">
                <h2 id="unpaid-next-heading" className="text-title-large font-bold">
                  {emptyVisit
                    ? "Close this unused visit?"
                    : isWithCashier(selected.id)
                      ? "Continue settlement"
                      : "Ready for the final bill?"}
                </h2>
                <p className="mt-3 text-sm/6 text-muted-foreground">
                  {emptyVisit
                    ? "No food orders or payment were recorded. Confirm the guests have left; Cashier can close the unused visit and free this table without recording a payment."
                    : isWithCashier(selected.id)
                      ? "Review the locked bill and any existing payment outcome before taking payment."
                      : "Confirm with the guest and floor staff that all orders are included before starting settlement. The visit stays open until payment and separate closure."}
                </p>
                <NativeM3Alert variant={"tertiary"} role={"status"}>
                  {<Icon name="lock" className="size-4" />}
                  <NativeM3AlertDescription>
                    {emptyVisit
                      ? (emptyVisitIssue ??
                        "Closing this visit does not create a payment or mark food as served.")
                      : "Starting settlement locks new food ordering. Time spent at a table never closes a visit."}
                  </NativeM3AlertDescription>
                </NativeM3Alert>
                {error && (
                  <p role="alert" className="mt-4 text-sm text-destructive">
                    {error}
                  </p>
                )}
                {isWithCashier(selected.id) ? (
                  <Button
                    nativeButton={false}
                    render={
                      <Link
                        href={`/cashier/bill-requests?bill=${encodeURIComponent(selected.id)}`}
                      />
                    }
                  >
                    Review settlement
                    <Icon name="arrow_forward" aria-hidden="true" />
                  </Button>
                ) : (
                  <Button disabled={offline || !!emptyVisitIssue} onClick={() => setConfirm(true)}>
                    {emptyVisit ? "Close unused visit" : "Start bill settlement"}
                    <Icon name="arrow_forward" aria-hidden="true" />
                  </Button>
                )}
                {offline && (
                  <p role="status" className="mt-3 text-sm text-muted-foreground">
                    Preview connection lost. Restore it to start settlement.
                  </p>
                )}
              </section>
            </div>
            <AlertDialog open={confirm && preview.session === "active"} onOpenChange={setConfirm}>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>
                    {emptyVisit ? "Close unused visit" : "Start settlement"} for Table{" "}
                    {selected.table}?
                  </AlertDialogTitle>
                  <AlertDialogDescription>
                    {emptyVisit
                      ? "Confirm the guests have left and all service work is finished. This closes the unused visit and frees the table. No payment or food order is created."
                      : "Confirm all orders with floor staff. New food ordering will be locked in this preview. No payment is recorded and the visit stays open."}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Keep reviewing</AlertDialogCancel>
                  <AlertDialogAction
                    disabled={offline || !!emptyVisitIssue}
                    onClick={() => {
                      acknowledge([selected.id]);
                      const message = emptyVisit
                        ? preview.closeEmptyVisit(selected.id)
                        : preview.startSettlement(selected.id);
                      setError(message ?? "");
                      if (!message)
                        router.push(
                          operationHref(
                            emptyVisit
                              ? "/cashier/unpaid-visits"
                              : `/cashier/bill-requests?bill=${encodeURIComponent(selected.id)}`,
                          ),
                        );
                    }}
                  >
                    {emptyVisit ? "Confirm & close unused visit" : "Confirm & review bill"}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </>
        ) : (
          <NativeM3Alert variant={"tertiary"} role={"status"}>
            <NativeM3AlertTitle>{"Visit no longer in the unpaid queue"}</NativeM3AlertTitle>
            <NativeM3AlertDescription>
              It may already be paid or closed.{" "}
              <Link href="/cashier/unpaid-visits" className="underline">
                Return to visits
              </Link>{" "}
              or{" "}
              <Link href="/cashier/payment-history" className="underline">
                check payment history
              </Link>
              .
            </NativeM3AlertDescription>
          </NativeM3Alert>
        )
      ) : (
        <section className={styles.surface} aria-label="Unpaid visits">
          <div className="mb-6 space-y-4">
            <p className="text-sm text-muted-foreground">
              Across all unpaid visits · Use the summaries to open a queue.
            </p>
            <div className="grid gap-3 sm:grid-cols-3">
              {[
                { value: "open", label: "No bill requested", visits: openVisits },
                { value: "requested", label: "Bill requested", visits: requestedVisits },
                { value: "all", label: "All unpaid", visits: records },
              ].map((summary) => (
                <Button
                  key={summary.value}
                  aria-pressed={tab === summary.value && !query}
                  onClick={() => {
                    setTab(summary.value);
                    setQuery("");
                    setOpening((value) => value + 1);
                  }}
                  variant={"outline"}
                >
                  <span className="flex flex-wrap items-center gap-2 text-sm">
                    <span>{summary.label}</span>
                    <CashierActivityBadge ids={summary.visits.map((visit) => visit.id)} />
                  </span>
                  <span className="text-headline-small font-bold">
                    <CashierValue value={summary.visits.length} />
                  </span>
                  <span className="text-xs font-normal text-muted-foreground">
                    <CashierValue
                      value={summary.visits.reduce((sum, visit) => sum + cashierBalance(visit), 0)}
                      money
                    />{" "}
                    outstanding
                  </span>
                </Button>
              ))}
            </div>
            {oldest && (
              <NativeM3Alert variant={"tertiary"} role={"status"}>
                {<Icon name="schedule" className="size-4" />}
                <NativeM3AlertTitle>{"Oldest unpaid visit"}</NativeM3AlertTitle>
                <NativeM3AlertDescription>
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="font-semibold">
                        Table <CashierValue value={oldest.table} /> · Open{" "}
                        <CashierValue value={oldest.visitMinutes ?? oldest.minutes} /> min ·{" "}
                        <CashierValue value={cashierBalance(oldest)} money /> due
                      </p>
                      <p className="mt-1">
                        {oldest.visit} ·{" "}
                        {isRequested(oldest.id) ? "Bill requested" : "No bill requested"}. Verify
                        with floor staff; elapsed time never marks a visit Paid or closes it.
                      </p>
                      <CashierActivityBadge id={oldest.id} />
                    </div>
                    <Button
                      nativeButton={false}
                      render={
                        <Link
                          href={`/cashier/unpaid-visits?visit=${encodeURIComponent(oldest.id)}`}
                        />
                      }
                      onClick={() => acknowledge([oldest.id])}
                      variant={"outline"}
                    >
                      Review oldest visit
                      <Icon name="arrow_forward" aria-hidden="true" />
                    </Button>
                  </div>
                </NativeM3AlertDescription>
              </NativeM3Alert>
            )}
          </div>
          <div className={styles.toolbar}>
            <Tabs
              value={tab}
              onValueChange={(value) => {
                setTab(String(value));
                setOpening((n) => n + 1);
              }}
            >
              <TabsList aria-label="Visit status" variant={"segmented"}>
                {[
                  ["all", "All unpaid"],
                  ["open", "No bill requested"],
                  ["requested", "Bill requested"],
                ].map(([value, label]) => (
                  <TabsTrigger key={value} value={value!}>
                    {label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Icon name="schedule" className="size-4" aria-hidden="true" />
              Fixed sample wait times
            </p>
          </div>
          <div className="mb-6 grid gap-4 sm:grid-cols-[1fr_14rem]">
            <label className="grid gap-2 text-xs font-semibold text-muted-foreground">
              Search table or visit
              <Input
                value={query}
                leftIcon={<Icon name="search" />}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") setOpening((n) => n + 1);
                }}
                placeholder="Search table or visit…"
                type="search"
              ></Input>
            </label>
            <CashierSelect
              label="Sort visits"
              value={sort}
              onChange={setSort}
              options={[
                { value: "oldest", label: "Oldest first" },
                { value: "balance", label: "Highest balance" },
              ]}
            />
          </div>
          <p role="status" className="mb-4 text-sm text-muted-foreground">
            <CashierValue value={visible.length} /> unpaid visits ·{" "}
            <CashierValue
              value={visible.reduce((sum, visit) => sum + cashierBalance(visit), 0)}
              money
            />{" "}
            outstanding in this view
          </p>
          <div className="overflow-hidden rounded-md border border-border bg-card">
            <div className={styles.head} aria-hidden="true">
              <span>Table & visit</span>
              <span>Status</span>
              <span>Open for</span>
              <span>Balance due</span>
              <span>Next action</span>
            </div>
            <ul className="divide-y divide-border">
              {visible.map((visit) => (
                <li key={visit.id} className={styles.visit}>
                  <div>
                    <h3 className="text-lg font-bold">Table {visit.table}</h3>
                    <p className="mt-1 text-xs text-muted-foreground">{visit.visit}</p>
                    <div className="mt-2">
                      <CashierActivityBadge id={visit.id} />
                    </div>
                  </div>
                  <div className={styles.context}>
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
                                : "default")(isRequested(visit.id) ? "info" : "neutral")}
                    >
                      <Icon name="receipt_long" className="size-4" aria-hidden="true" />
                      {isRequested(visit.id) ? "Bill requested" : "Visit open"}
                    </Badge>
                    <p className="mt-2 text-xs text-muted-foreground">
                      <CashierValue value={visit.orders} /> accepted orders
                    </p>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    <CashierValue value={visit.visitMinutes ?? visit.minutes} /> min
                  </p>
                  <p className={`${styles.amount} text-lg font-bold tabular-nums`}>
                    <CashierValue value={cashierBalance(visit)} money />
                  </p>
                  <Button
                    nativeButton={false}
                    render={
                      <Link href={`/cashier/unpaid-visits?visit=${encodeURIComponent(visit.id)}`} />
                    }
                    onClick={() => acknowledge([visit.id])}
                    variant={"outline"}
                  >
                    Review visit
                    <Icon name="arrow_forward" className="size-4" aria-hidden="true" />
                  </Button>
                </li>
              ))}
            </ul>
            {visible.length === 0 && (
              <CashierEmpty
                title={records.length ? "No matching visits" : "All visits settled"}
                description="Try another table or clear your filters. Paid visits remain available in payment history."
                onReset={records.length ? clear : undefined}
              />
            )}
          </div>
        </section>
      )}
      <details className="border-t border-border pt-3 text-sm text-muted-foreground">
        <summary className="min-h-11 cursor-pointer py-3">Design preview controls</summary>
        <Button onClick={() => setOffline(!offline)} variant={"outline"}>
          {offline ? "Restore preview connection" : "Preview connection lost"}
        </Button>
      </details>
    </div>
  );
}

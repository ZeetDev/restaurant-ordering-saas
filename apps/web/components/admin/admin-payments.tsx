"use client";

import { ActivityRecord, useActivity, useActivityOpened } from "@workspace/ui/behavior/activity";
import {
  Alert as NativeM3Alert,
  AlertDescription as NativeM3AlertDescription,
  AlertTitle as NativeM3AlertTitle,
} from "@workspace/ui/components/m3e/alert";
import { Button } from "@workspace/ui/components/m3e/button";
import {
  Card as NativeM3Card,
  CardContent as NativeM3CardContent,
} from "@workspace/ui/components/m3e/card";
import { Icon } from "@workspace/ui/components/m3e/icon";

import { adminDashboardSummary } from "@/lib/admin-dashboard";
import { adminPaymentSummary, buildAdminPayments, filterAdminPayments } from "@/lib/admin-records";
import { cashierCollectionTotals, cashierHistoryCsv } from "@/lib/cashier-history";
import { useRestaurantPreview, useRestaurantPreviewReady } from "@/lib/use-restaurant-preview";

import { DedicatedWorkspaceLink as Link } from "@/components/service/dedicated-workspace-link";

import {
  adminPaymentStatuses,
  type AdminRecordFilters,
  adminRecordFilterSeed,
  adminRecordPageSize,
} from "@/data/static/admin-records";

import { AdminActivityBadge } from "./admin-activity";
import { useAdminEdits } from "./admin-preview-provider";
import {
  AdminExportButton,
  AdminRecordFilterBar,
  AdminRecordsEmpty,
  AdminRecordsLoading,
  AdminRecordsNotice,
  AdminRecordsPager,
  AdminRecordStatus,
} from "./admin-record-controls";
import { AdminPanelHeading, AdminSelect, AdminValue } from "./admin-ui";

export function AdminPayments({ initialReceiptId }: { initialReceiptId?: string }) {
  const state = useRestaurantPreview();
  const ready = useRestaurantPreviewReady();
  const { acknowledge } = useActivity();
  const { recordFilters, setRecordFilters } = useAdminEdits();
  const filters = recordFilters.payments;
  const all = buildAdminPayments(state);
  const rows = filterAdminPayments(all, filters);
  const pages = Math.max(1, Math.ceil(rows.length / adminRecordPageSize));
  const page = Math.min(filters.page, pages);
  const visible = rows.slice((page - 1) * adminRecordPageSize, page * adminRecordPageSize);
  const selected = all.find((row) => row.id === initialReceiptId);
  const totals = cashierCollectionTotals(rows);
  const paymentSummary = adminPaymentSummary(rows);
  const summary = adminDashboardSummary(state);
  const billIds = summary.billRequests.map((bill) => `bill:${bill.visit}`);
  useActivityOpened(
    ready
      ? initialReceiptId
        ? selected
          ? [`receipt:${selected.id}`]
          : []
        : visible.map((row) => `receipt:${row.id}`)
      : [],
    `admin-payments:${ready}:${initialReceiptId ?? "list"}:${JSON.stringify(filters)}`,
  );
  const change = (patch: Partial<AdminRecordFilters>) =>
    setRecordFilters("payments", { ...filters, ...patch, page: patch.page ?? 1 });
  const reset = () => setRecordFilters("payments", { ...adminRecordFilterSeed, from: "", to: "" });
  if (!ready) return <AdminRecordsLoading />;
  if (initialReceiptId)
    return (
      <div className="grid min-w-0 gap-6">
        <div>
          <Button nativeButton={false} render={<Link href="/admin/payments" />} variant={"outline"}>
            <Icon name="arrow_back" aria-hidden="true" />
            Back to payments
          </Button>
        </div>
        {selected ? (
          <NativeM3Card variant={"outlined"}>
            <NativeM3CardContent>
              <AdminPanelHeading
                title={selected.id}
                description="Read-only payment record · Not a new collection"
              >
                <AdminRecordStatus status={selected.status} />
              </AdminPanelHeading>
              <AdminActivityBadge ids={[`receipt:${selected.id}`]} interactive />
              <dl className="mt-6 grid gap-5 border-y border-border py-5 sm:grid-cols-2">
                {[
                  ["Table", `Table ${selected.table}`],
                  ["Visit", selected.visit],
                  ["Date / time", `${selected.date} · ${selected.time}`],
                  ["Method", selected.method],
                  ["Recorded by", selected.cashier],
                  ["Reference", selected.reference || "No reference recorded"],
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-body-small text-muted-foreground">{label}</dt>
                    <dd className="mt-2 text-body-medium font-semibold wrap-anywhere">{value}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-6 text-body-medium text-muted-foreground">
                {selected.status === "Refunded"
                  ? "Refund amount"
                  : selected.status === "Completed"
                    ? "Amount collected"
                    : "Attempted amount · excluded from collections"}
              </p>
              <p className="mt-2 text-headline-small font-bold">
                <AdminValue value={selected.amount} money />
              </p>
              <p className="mt-5 text-body-medium wrap-anywhere whitespace-pre-wrap">
                {selected.note}
              </p>
              {!!selected.preparationNotes?.length && (
                <section className="mt-6">
                  <h3 className="text-title-large font-bold">Recorded preparation notes</h3>
                  <ul className="mt-3 grid gap-2 text-body-medium">
                    {selected.preparationNotes.map((note, index) => (
                      <li key={index}>{note}</li>
                    ))}
                  </ul>
                </section>
              )}
              {selected.status === "Pending" && (
                <NativeM3Alert variant={"tertiary"} role={"status"}>
                  <NativeM3AlertTitle>{"Verify the existing payment"}</NativeM3AlertTitle>
                  <NativeM3AlertDescription>
                    This outcome is uncertain. Cashier must resolve the existing attempt before
                    collecting again. Admin cannot mark it paid or issue a refund.
                  </NativeM3AlertDescription>
                </NativeM3Alert>
              )}
              <div className="mt-6 flex flex-wrap gap-3">
                <Button
                  nativeButton={false}
                  render={
                    <Link
                      href={`/cashier/payment-history?receipt=${encodeURIComponent(selected.id)}`}
                    />
                  }
                  variant={"outline"}
                >
                  Open Cashier receipt
                  <Icon name="arrow_forward" aria-hidden="true" />
                </Button>
                {selected.resourceId && (
                  <Button
                    nativeButton={false}
                    render={
                      <Link
                        href={
                          state.tokens.some((token) => token.id === selected.resourceId)
                            ? `/cashier/counter-tokens?token=${encodeURIComponent(selected.resourceId)}`
                            : `/cashier/bill-requests?bill=${encodeURIComponent(selected.resourceId)}`
                        }
                      />
                    }
                    variant={"outline"}
                  >
                    Review source in Cashier
                  </Button>
                )}
              </div>
              <NativeM3Alert variant={"info"} role={"status"}>
                <NativeM3AlertDescription>
                  Order preparation and payment are separate. Corrections and refunds need
                  authorized commands and an audit reason; this Admin preview offers no financial
                  actions.
                </NativeM3AlertDescription>
              </NativeM3Alert>
            </NativeM3CardContent>
          </NativeM3Card>
        ) : (
          <NativeM3Alert variant={"tertiary"} role={"status"}>
            <NativeM3AlertTitle>{"Payment record not found"}</NativeM3AlertTitle>
            <NativeM3AlertDescription>
              This record is not available in the current preview. Return to Payments and choose
              another receipt.
            </NativeM3AlertDescription>
          </NativeM3Alert>
        )}
      </div>
    );
  return (
    <div className="grid min-w-0 gap-6">
      <AdminRecordsNotice />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-body-medium text-muted-foreground">
          Recorded collections, payment attempts and refund history.
        </p>
        <Button
          nativeButton={false}
          render={<Link href="/admin/settings/payments" />}
          variant={"outline"}
        >
          <Icon name="settings" aria-hidden="true" />
          Payment & bill settings
          <AdminActivityBadge ids={["config:billing"]} />
        </Button>
      </div>
      <NativeM3Card variant={"outlined"}>
        <NativeM3CardContent>
          <AdminPanelHeading
            title="Payments"
            description="Totals cover every filtered record across pages."
          >
            <AdminExportButton
              text={cashierHistoryCsv(rows)}
              filename="admin-preview-payments.csv"
              disabled={!rows.length}
            />
          </AdminPanelHeading>
          <AdminRecordFilterBar filters={filters} onChange={change}>
            <AdminSelect
              label="Payment method"
              value={filters.method}
              onChange={(method) => change({ method })}
              options={[
                { value: "all", label: "All methods" },
                ...[...new Set(all.map((row) => row.method))].map((value) => ({
                  value,
                  label: value,
                })),
              ]}
            />
            <AdminSelect
              label="Outcome"
              value={filters.status}
              onChange={(status) => change({ status })}
              options={[
                { value: "all", label: "All outcomes" },
                ...adminPaymentStatuses.map((value) => ({ value, label: value })),
              ]}
            />
            <AdminSelect
              label="Recorded by"
              value={filters.actor}
              onChange={(actor) => change({ actor })}
              options={[
                { value: "all", label: "All cashiers / online" },
                ...[...new Set(all.map((row) => row.cashier))].map((value) => ({
                  value,
                  label: value,
                })),
              ]}
            />
          </AdminRecordFilterBar>
          <Button onClick={reset} variant={"ghost"}>
            Clear filters · All dates
          </Button>
          <dl className="my-6 grid gap-4 border-y border-border py-5 sm:grid-cols-3">
            {[
              ["Gross collections", totals.gross],
              ["Refunds", totals.refunds],
              ["Net collections", totals.net],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-body-medium text-muted-foreground">{label}</dt>
                <dd className="mt-2 text-headline-small font-bold">
                  <AdminValue value={Number(value)} money />
                </dd>
              </div>
            ))}
          </dl>
          <p className="mb-5 max-w-prose text-body-medium text-muted-foreground">
            Pending and failed attempts do not count as collections. Refunds subtract on the refund
            date. These are payment totals, not order sales.
          </p>
          <section className="mb-6 border-y border-border py-5" aria-labelledby="payment-mix-title">
            <h3 id="payment-mix-title" className="text-title-large font-bold">
              Payment methods & paid visits
            </h3>
            <p className="mt-3 text-body-medium">
              Average collected per fully paid visit:{" "}
              <AdminValue value={Math.round(paymentSummary.average * 100) / 100} money /> ·{" "}
              <AdminValue value={paymentSummary.visits} /> paid visits
            </p>
            <p className="mt-2 text-body-small text-muted-foreground">
              The average includes only fully settled visits in this filter. Method totals also
              include prepayments on open visits. Refunds are shown separately above.
            </p>
            <dl className="mt-4 divide-y divide-border">
              {paymentSummary.methods.map((row) => (
                <div
                  key={row.method}
                  className="flex flex-wrap justify-between gap-3 py-3 text-body-medium"
                >
                  <dt>{row.method}</dt>
                  <dd>
                    <AdminValue value={row.amount} money /> · <AdminValue value={row.percent} />%
                  </dd>
                </div>
              ))}
            </dl>
            {!paymentSummary.methods.length && (
              <p className="mt-3 text-body-medium text-muted-foreground">
                No completed collections in this range.
              </p>
            )}
          </section>
          <ul className="divide-y divide-border">
            {visible.map((row) => (
              <li key={row.id} className="py-5 first:pt-0">
                <ActivityRecord ids={[`receipt:${row.id}`]}>
                  <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 basis-56">
                      <h3 className="text-title-large font-bold wrap-anywhere">{row.id}</h3>
                      <p className="mt-2 text-body-medium">
                        Table {row.table} · {row.method}
                      </p>
                      <p className="mt-1 text-body-small wrap-anywhere text-muted-foreground">
                        {row.visit} · {row.date} {row.time}
                      </p>
                      <p className="mt-1 text-body-small text-muted-foreground">{row.cashier}</p>
                    </div>
                    <div className="grid justify-items-start gap-2">
                      <AdminRecordStatus status={row.status} />
                      <AdminActivityBadge ids={[`receipt:${row.id}`]} />
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                    <p className="text-title-large font-bold">
                      <AdminValue value={row.amount} money />
                    </p>
                    <Button
                      nativeButton={false}
                      render={
                        <Link
                          href={`/admin/payments?receipt=${encodeURIComponent(row.id)}`}
                          onClick={() => acknowledge([`receipt:${row.id}`])}
                        />
                      }
                      variant={"outline"}
                    >
                      View payment
                      <Icon name="arrow_forward" aria-hidden="true" />
                    </Button>
                  </div>
                </ActivityRecord>
              </li>
            ))}
          </ul>
          {!rows.length && <AdminRecordsEmpty onReset={reset} />}
          <AdminRecordsPager
            page={page}
            pages={pages}
            total={rows.length}
            onChange={(page) => change({ page })}
          />
        </NativeM3CardContent>
      </NativeM3Card>
      <NativeM3Card variant={"outlined"}>
        <NativeM3CardContent>
          <AdminPanelHeading
            title="Current service handoff"
            description="Current unpaid visits are separate from the filtered payment history."
          />
          <p className="text-body-medium">
            <AdminValue value={summary.unpaid.length} /> visits have an outstanding balance in the
            current preview.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button
              nativeButton={false}
              render={<Link href="/cashier/unpaid-visits" />}
              variant={"outline"}
            >
              Review visits before settlement
            </Button>
            <Button
              nativeButton={false}
              render={<Link href="/cashier/bill-requests" onClick={() => acknowledge(billIds)} />}
              variant={"outline"}
            >
              Review bill handoffs
              <AdminActivityBadge ids={billIds} />
            </Button>
          </div>
        </NativeM3CardContent>
      </NativeM3Card>
    </div>
  );
}

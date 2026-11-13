"use client";

import { IconArrowLeft, IconArrowRight, IconSettings } from "@tabler/icons-react";
import { ActivityRecord, useActivity, useActivityOpened } from "@workspace/ui/components/activity";
import { Button } from "@workspace/ui/components/button";
import { Notice } from "@workspace/ui/components/notice";
import { Surface } from "@workspace/ui/components/surface";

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
          <Button variant="outline" nativeButton={false} render={<Link href="/admin/payments" />}>
            <IconArrowLeft aria-hidden="true" />
            Back to payments
          </Button>
        </div>
        {selected ? (
          <Surface variant="flat" className="mx-auto w-full max-w-4xl min-w-0">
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
                  <dt className="text-caption text-muted-foreground">{label}</dt>
                  <dd className="mt-2 text-body font-semibold wrap-anywhere">{value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-6 text-body text-muted-foreground">
              {selected.status === "Refunded"
                ? "Refund amount"
                : selected.status === "Completed"
                  ? "Amount collected"
                  : "Attempted amount · excluded from collections"}
            </p>
            <p className="mt-2 text-title font-bold">
              <AdminValue value={selected.amount} money />
            </p>
            <p className="mt-5 text-body wrap-anywhere whitespace-pre-wrap">{selected.note}</p>
            {!!selected.preparationNotes?.length && (
              <section className="mt-6">
                <h3 className="text-heading font-bold">Recorded preparation notes</h3>
                <ul className="mt-3 grid gap-2 text-body">
                  {selected.preparationNotes.map((note, index) => (
                    <li key={index}>{note}</li>
                  ))}
                </ul>
              </section>
            )}
            {selected.status === "Pending" && (
              <Notice className="mt-5" tone="warning" title="Verify the existing payment">
                This outcome is uncertain. Cashier must resolve the existing attempt before
                collecting again. Admin cannot mark it paid or issue a refund.
              </Notice>
            )}
            <div className="mt-6 flex flex-wrap gap-3">
              <Button
                variant="outline"
                nativeButton={false}
                render={
                  <Link
                    href={`/cashier/payment-history?receipt=${encodeURIComponent(selected.id)}`}
                  />
                }
              >
                Open Cashier receipt
                <IconArrowRight aria-hidden="true" />
              </Button>
              {selected.resourceId && (
                <Button
                  variant="outline"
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
                >
                  Review source in Cashier
                </Button>
              )}
            </div>
            <Notice className="mt-5" tone="info">
              Order preparation and payment are separate. Corrections and refunds need authorized
              commands and an audit reason; this Admin preview offers no financial actions.
            </Notice>
          </Surface>
        ) : (
          <Notice tone="warning" title="Payment record not found">
            This record is not available in the current preview. Return to Payments and choose
            another receipt.
          </Notice>
        )}
      </div>
    );
  return (
    <div className="grid min-w-0 gap-6">
      <AdminRecordsNotice />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-body text-muted-foreground">
          Recorded collections, payment attempts and refund history.
        </p>
        <Button
          variant="outline"
          nativeButton={false}
          render={<Link href="/admin/settings/payments" />}
        >
          <IconSettings aria-hidden="true" />
          Payment & bill settings
          <AdminActivityBadge ids={["config:billing"]} />
        </Button>
      </div>
      <Surface variant="flat" className="min-w-0">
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
        <Button variant="ghost" className="mt-3" onClick={reset}>
          Clear filters · All dates
        </Button>
        <dl className="my-6 grid gap-4 border-y border-border py-5 sm:grid-cols-3">
          {[
            ["Gross collections", totals.gross],
            ["Refunds", totals.refunds],
            ["Net collections", totals.net],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="text-body text-muted-foreground">{label}</dt>
              <dd className="mt-2 text-title font-bold">
                <AdminValue value={Number(value)} money />
              </dd>
            </div>
          ))}
        </dl>
        <p className="mb-5 max-w-prose text-body text-muted-foreground">
          Pending and failed attempts do not count as collections. Refunds subtract on the refund
          date. These are payment totals, not order sales.
        </p>
        <section className="mb-6 border-y border-border py-5" aria-labelledby="payment-mix-title">
          <h3 id="payment-mix-title" className="text-heading font-bold">
            Payment methods & paid visits
          </h3>
          <p className="mt-3 text-body">
            Average collected per fully paid visit:{" "}
            <AdminValue value={Math.round(paymentSummary.average * 100) / 100} money /> ·{" "}
            <AdminValue value={paymentSummary.visits} /> paid visits
          </p>
          <p className="mt-2 text-caption text-muted-foreground">
            The average includes only fully settled visits in this filter. Method totals also
            include prepayments on open visits. Refunds are shown separately above.
          </p>
          <dl className="mt-4 divide-y divide-border">
            {paymentSummary.methods.map((row) => (
              <div key={row.method} className="flex flex-wrap justify-between gap-3 py-3 text-body">
                <dt>{row.method}</dt>
                <dd>
                  <AdminValue value={row.amount} money /> · <AdminValue value={row.percent} />%
                </dd>
              </div>
            ))}
          </dl>
          {!paymentSummary.methods.length && (
            <p className="mt-3 text-body text-muted-foreground">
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
                    <h3 className="text-heading font-bold wrap-anywhere">{row.id}</h3>
                    <p className="mt-2 text-body">
                      Table {row.table} · {row.method}
                    </p>
                    <p className="mt-1 text-caption wrap-anywhere text-muted-foreground">
                      {row.visit} · {row.date} {row.time}
                    </p>
                    <p className="mt-1 text-caption text-muted-foreground">{row.cashier}</p>
                  </div>
                  <div className="grid justify-items-start gap-2">
                    <AdminRecordStatus status={row.status} />
                    <AdminActivityBadge ids={[`receipt:${row.id}`]} />
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-heading font-bold">
                    <AdminValue value={row.amount} money />
                  </p>
                  <Button
                    variant="outline"
                    nativeButton={false}
                    render={
                      <Link
                        href={`/admin/payments?receipt=${encodeURIComponent(row.id)}`}
                        onClick={() => acknowledge([`receipt:${row.id}`])}
                      />
                    }
                  >
                    View payment
                    <IconArrowRight aria-hidden="true" />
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
      </Surface>
      <Surface variant="flat">
        <AdminPanelHeading
          title="Current service handoff"
          description="Current unpaid visits are separate from the filtered payment history."
        />
        <p className="text-body">
          <AdminValue value={summary.unpaid.length} /> visits have an outstanding balance in the
          current preview.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link href="/cashier/unpaid-visits" />}
          >
            Review visits before settlement
          </Button>
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link href="/cashier/bill-requests" onClick={() => acknowledge(billIds)} />}
          >
            Review bill handoffs
            <AdminActivityBadge ids={billIds} />
          </Button>
        </div>
      </Surface>
    </div>
  );
}

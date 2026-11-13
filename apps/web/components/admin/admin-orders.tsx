"use client";
import { IconArrowLeft, IconArrowRight } from "@tabler/icons-react";
import { ActivityRecord, useActivity, useActivityOpened } from "@workspace/ui/components/activity";
import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import { Notice } from "@workspace/ui/components/notice";
import { Surface } from "@workspace/ui/components/surface";

import { adminOrdersCsv, buildAdminOrders, filterAdminOrders } from "@/lib/admin-records";
import { previewReference } from "@/lib/preview-reference";
import { useRestaurantPreview, useRestaurantPreviewReady } from "@/lib/use-restaurant-preview";

import { FullPreviewReference, PreviewReference } from "@/components/preview-reference";
import { DedicatedWorkspaceLink as Link } from "@/components/service/dedicated-workspace-link";

import {
  adminOrderPayments,
  adminOrderStatuses,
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

export function AdminOrders({ initialOrderKey }: { initialOrderKey?: string }) {
  const state = useRestaurantPreview();
  const ready = useRestaurantPreviewReady();
  const { acknowledge } = useActivity();
  const { recordFilters, setRecordFilters } = useAdminEdits();
  const filters = recordFilters.orders;
  const all = buildAdminOrders(state);
  const rows = filterAdminOrders(all, filters);
  const pages = Math.max(1, Math.ceil(rows.length / adminRecordPageSize));
  const page = Math.min(filters.page, pages);
  const visible = rows.slice((page - 1) * adminRecordPageSize, page * adminRecordPageSize);
  const selected = all.find((row) => row.key === initialOrderKey);
  useActivityOpened(
    ready
      ? initialOrderKey
        ? selected
          ? [selected.activityId]
          : []
        : visible.map((row) => row.activityId)
      : [],
    `admin-orders:${ready}:${initialOrderKey ?? "list"}:${JSON.stringify(filters)}`,
  );
  const change = (patch: Partial<AdminRecordFilters>) =>
    setRecordFilters("orders", { ...filters, ...patch, page: patch.page ?? 1 });
  const reset = () => setRecordFilters("orders", { ...adminRecordFilterSeed, from: "", to: "" });
  const back = (
    <Button variant="outline" nativeButton={false} render={<Link href="/admin/orders" />}>
      <IconArrowLeft aria-hidden="true" />
      Back to orders
    </Button>
  );
  if (!ready) return <AdminRecordsLoading />;
  if (initialOrderKey)
    return (
      <div className="grid min-w-0 gap-6">
        {back}
        {selected ? (
          <Surface variant="flat" className="mx-auto w-full max-w-4xl min-w-0">
            <AdminPanelHeading
              title={previewReference(selected.id)}
              description={`Table ${selected.table} · ${selected.visit}`}
            >
              <AdminRecordStatus status={selected.status} />
            </AdminPanelHeading>
            <FullPreviewReference id={selected.id} />
            <div className="flex flex-wrap items-center gap-3">
              <Badge variant="neutral">{selected.date}</Badge>
              <Badge variant="neutral">{selected.source}</Badge>
              <AdminActivityBadge ids={[selected.activityId]} interactive />
            </div>
            <dl className="my-6 grid gap-5 border-y border-border py-5 sm:grid-cols-2">
              <div>
                <dt className="text-caption text-muted-foreground">Payment context</dt>
                <dd className="mt-2">
                  <AdminRecordStatus status={selected.payment} />
                </dd>
              </div>
              <div>
                <dt className="text-caption text-muted-foreground">Order snapshot amount</dt>
                <dd className="mt-2 text-title font-bold">
                  <AdminValue value={selected.total} money />
                </dd>
              </div>
            </dl>
            <h3 className="text-heading font-bold">Recorded items</h3>
            {selected.lines.length ? (
              <ul className="mt-3 divide-y divide-border">
                {selected.lines.map((line, index) => (
                  <li key={index} className="grid gap-2 py-4">
                    <div className="flex flex-wrap justify-between gap-3 text-body">
                      <span className="min-w-0 flex-1 wrap-anywhere">
                        <AdminValue value={line.quantity} /> × {line.name}
                      </span>
                      <span className="font-semibold">
                        <AdminValue value={line.amount} money />
                      </span>
                    </div>
                    {line.instructions && (
                      <p className="text-body text-muted-foreground">Note: {line.instructions}</p>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-body text-muted-foreground">{selected.summary}</p>
            )}
            {selected.subtotal !== undefined && (
              <dl className="mt-5 grid gap-3 border-t border-border pt-5">
                {[
                  ["Subtotal", selected.subtotal],
                  ["Service fee", selected.serviceFee ?? 0],
                  ["Taxes", selected.taxes ?? 0],
                  ...(selected.roundOff ? [["Round off", selected.roundOff]] : []),
                ].map(([label, value]) => (
                  <div key={label} className="flex flex-wrap justify-between gap-3 text-body">
                    <dt>{label}</dt>
                    <dd>
                      <AdminValue value={Number(value)} money />
                    </dd>
                  </div>
                ))}
              </dl>
            )}
            {selected.note && (
              <section className="mt-6">
                <h3 className="text-heading font-bold">Order / service note</h3>
                <p className="mt-2 text-body wrap-anywhere whitespace-pre-wrap">{selected.note}</p>
              </section>
            )}
            {selected.reason && (
              <Notice className="mt-5" tone="warning" title="Rejection or cancellation context">
                {selected.reason}
              </Notice>
            )}
            <ul className="mt-5 grid gap-2 text-body text-muted-foreground">
              {selected.details.map((detail) => (
                <li key={detail}>{detail}</li>
              ))}
            </ul>
            <Notice className="mt-5" tone="info">
              Order status does not prove payment. Historical records with no payment link remain
              “Not recorded”. Admin history cannot prepare, reject, serve or settle an order.
            </Notice>
            {!selected.historical && (
              <div className="mt-5 flex flex-wrap gap-3">
                {state.tables.some((table) => table.visitId === selected.visit) && (
                  <Button
                    variant="outline"
                    nativeButton={false}
                    render={<Link href={`/floor-staff/tables/${selected.table}`} />}
                  >
                    Open active table visit
                  </Button>
                )}
                <Button
                  variant="outline"
                  nativeButton={false}
                  render={<Link href="/admin/payments" />}
                >
                  Look up payments
                </Button>
              </div>
            )}
          </Surface>
        ) : (
          <Notice tone="warning" title="Order record not found">
            This record is not available in the current preview. Return to the directory to select
            another order.
          </Notice>
        )}
      </div>
    );
  return (
    <div className="grid min-w-0 gap-6">
      <AdminRecordsNotice />
      <Surface variant="flat" className="min-w-0">
        <AdminPanelHeading
          title="Orders & history"
          description="Search current service orders and saved Floor history. Inspect snapshots without changing workflow status."
        >
          <AdminExportButton
            text={adminOrdersCsv(rows)}
            filename="admin-preview-orders.csv"
            disabled={!rows.length}
          />
        </AdminPanelHeading>
        <AdminRecordFilterBar filters={filters} onChange={change}>
          <AdminSelect
            label="Order status"
            value={filters.status}
            onChange={(status) => change({ status })}
            options={[
              { value: "all", label: "All statuses" },
              ...adminOrderStatuses.map((value) => ({ value, label: value })),
            ]}
          />
          <AdminSelect
            label="Source"
            value={filters.source}
            onChange={(source) => change({ source })}
            options={[
              { value: "all", label: "All sources" },
              ...[...new Set(all.map((row) => row.source))].map((value) => ({
                value,
                label: value,
              })),
            ]}
          />
          <AdminSelect
            label="Payment context"
            value={filters.payment}
            onChange={(payment) => change({ payment })}
            options={[
              { value: "all", label: "All payment contexts" },
              ...adminOrderPayments.map((value) => ({ value, label: value })),
            ]}
          />
        </AdminRecordFilterBar>
        <Button variant="ghost" className="mt-3" onClick={reset}>
          Clear filters · All dates
        </Button>
        <dl className="my-6 grid grid-cols-2 gap-4 border-y border-border py-5 xl:grid-cols-4">
          {[
            ["Filtered orders", rows.length],
            [
              "Accepted / preparing",
              rows.filter((row) => ["Accepted", "Preparing"].includes(row.status)).length,
            ],
            [
              "Ready / in delivery",
              rows.filter((row) => ["Ready", "Picked up"].includes(row.status)).length,
            ],
            ["Served", rows.filter((row) => row.status === "Served").length],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="text-body text-muted-foreground">{label}</dt>
              <dd className="mt-2 text-title font-bold">
                <AdminValue value={Number(value)} />
              </dd>
            </div>
          ))}
        </dl>
        <ul className="divide-y divide-border">
          {visible.map((row) => (
            <li key={row.key} className="py-5 first:pt-0">
              <ActivityRecord ids={[row.activityId]}>
                <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1 basis-56">
                    <h3 className="text-heading font-bold wrap-anywhere">
                      <PreviewReference id={row.id} /> · Table {row.table}
                    </h3>
                    <p className="mt-1 text-caption text-muted-foreground">
                      {row.date} · {row.source}
                    </p>
                    <p className="mt-2 text-body wrap-anywhere">{row.summary}</p>
                    <p className="mt-2 text-caption wrap-anywhere text-muted-foreground">
                      {row.visit}
                    </p>
                  </div>
                  <div className="grid justify-items-start gap-2">
                    <AdminRecordStatus status={row.status} />
                    <AdminRecordStatus status={row.payment} />
                    <AdminActivityBadge ids={[row.activityId]} />
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-heading font-bold">
                    <AdminValue value={row.total} money />
                  </p>
                  <Button
                    variant="outline"
                    nativeButton={false}
                    render={
                      <Link
                        href={`/admin/orders?order=${encodeURIComponent(row.key)}`}
                        onClick={() => acknowledge([row.activityId])}
                      />
                    }
                  >
                    View order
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
    </div>
  );
}

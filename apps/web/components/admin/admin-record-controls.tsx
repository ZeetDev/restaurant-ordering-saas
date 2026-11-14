"use client";

import { type ReactNode, useState } from "react";

import {
  IconAlertCircle,
  IconCheck,
  IconClockHour3,
  IconDownload,
  IconInfoCircle,
} from "@tabler/icons-react";
import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/m3e/input";
import { Skeleton } from "@workspace/ui/components/m3e/skeleton";
import { Notice } from "@workspace/ui/components/notice";

import { invalidRecordRange } from "@/lib/admin-records";

import type { AdminRecordFilters } from "@/data/static/admin-records";

import { AdminValue } from "./admin-ui";

export function AdminRecordsNotice() {
  return (
    <Notice tone="info" title="Shared service preview" icon={<IconInfoCircle className="size-5" />}>
      Orders and payments come from the same preview used by Kitchen, Floor Staff and Cashier. This
      is read-only oversight. The sample service date is 18 October 2026.
    </Notice>
  );
}
export function AdminRecordFilterBar({
  filters,
  onChange,
  children,
}: {
  filters: AdminRecordFilters;
  onChange: (patch: Partial<AdminRecordFilters>) => void;
  children: ReactNode;
}) {
  const invalid = invalidRecordRange(filters);
  return (
    <div>
      <div className="grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <label className="grid min-w-0 gap-2 text-label font-semibold">
          Search records
          <Input
            type="search"
            value={filters.query}
            onChange={(event) => onChange({ query: event.target.value })}
            placeholder="Order / receipt, table or visit"
          />
        </label>
        <label className="grid min-w-0 gap-2 text-label font-semibold">
          From date
          <Input
            type="date"
            value={filters.from}
            max={filters.to || undefined}
            aria-invalid={invalid || undefined}
            aria-describedby={invalid ? "admin-record-date-error" : undefined}
            onChange={(event) => onChange({ from: event.target.value })}
          />
        </label>
        <label className="grid min-w-0 gap-2 text-label font-semibold">
          To date
          <Input
            type="date"
            value={filters.to}
            min={filters.from || undefined}
            aria-invalid={invalid || undefined}
            aria-describedby={invalid ? "admin-record-date-error" : undefined}
            onChange={(event) => onChange({ to: event.target.value })}
          />
        </label>
        {children}
      </div>
      {invalid && (
        <p
          id="admin-record-date-error"
          role="alert"
          className="mt-3 text-body text-restaurant-error-ink"
        >
          Choose an end date on or after the start date.
        </p>
      )}
    </div>
  );
}
export function AdminRecordStatus({ status }: { status: string }) {
  const positive = ["Completed", "Paid", "Served", "Refunded"].includes(status);
  const negative = ["Rejected", "Canceled", "Failed"].includes(status);
  const waiting = ["New", "Pending", "Refund review", "Due at settlement"].includes(status);
  const Icon = positive
    ? IconCheck
    : negative
      ? IconAlertCircle
      : waiting
        ? IconClockHour3
        : IconInfoCircle;
  return (
    <Badge
      variant={positive ? "success" : negative ? "destructive" : waiting ? "warning" : "neutral"}
    >
      <Icon aria-hidden="true" className="size-4" />
      {status}
    </Badge>
  );
}
export function AdminRecordsLoading() {
  return (
    <div role="status" aria-label="Loading preview records" className="grid gap-4">
      <Skeleton className="h-24" />
      <Skeleton className="h-24" />
      <Skeleton className="h-24" />
    </div>
  );
}
export function AdminRecordsEmpty({ onReset }: { onReset: () => void }) {
  return (
    <div className="grid justify-items-start gap-3 py-8">
      <h3 className="text-heading font-bold">No matching records</h3>
      <p className="text-body text-muted-foreground">
        Try a different search or clear the filters to include all sample dates.
      </p>
      <Button variant="outline" onClick={onReset}>
        Clear filters · All dates
      </Button>
    </div>
  );
}
export function AdminRecordsPager({
  page,
  pages,
  total,
  onChange,
}: {
  page: number;
  pages: number;
  total: number;
  onChange: (page: number) => void;
}) {
  return total > 0 ? (
    <nav
      aria-label="Record pages"
      className="mt-5 flex flex-wrap items-center justify-between gap-4"
    >
      <p role="status" className="text-body text-muted-foreground">
        Page <AdminValue value={page} /> of <AdminValue value={pages} /> ·{" "}
        <AdminValue value={total} /> records
      </p>
      <div className="flex gap-2">
        <Button variant="outline" disabled={page <= 1} onClick={() => onChange(page - 1)}>
          Previous
        </Button>
        <Button variant="outline" disabled={page >= pages} onClick={() => onChange(page + 1)}>
          Next
        </Button>
      </div>
    </nav>
  ) : null;
}
export function AdminExportButton({
  text,
  filename,
  disabled,
}: {
  text: string;
  filename: string;
  disabled?: boolean;
}) {
  const [message, setMessage] = useState("");
  return (
    <div className="grid justify-items-start gap-2">
      <Button
        variant="outline"
        disabled={disabled}
        onClick={() => {
          try {
            const url = URL.createObjectURL(
              new Blob(["\uFEFF", text], { type: "text/csv;charset=utf-8" }),
            );
            const link = document.createElement("a");
            link.href = url;
            link.download = filename;
            link.click();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
            setMessage("Filtered preview CSV downloaded.");
          } catch {
            setMessage("Download failed. Your records and filters are preserved. Try again.");
          }
        }}
      >
        <IconDownload aria-hidden="true" />
        Export filtered CSV
      </Button>
      {message && (
        <p role="status" className="max-w-prose text-caption text-muted-foreground">
          {message}
        </p>
      )}
    </div>
  );
}

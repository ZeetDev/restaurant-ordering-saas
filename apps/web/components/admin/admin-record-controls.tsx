"use client";

import { type ReactNode, useState } from "react";

import {
  IconAlertCircle,
  IconCheck,
  IconClockHour3,
  IconDownload,
  IconInfoCircle,
} from "@tabler/icons-react";
import {
  Alert as NativeM3Alert,
  AlertDescription as NativeM3AlertDescription,
  AlertTitle as NativeM3AlertTitle,
} from "@workspace/ui/components/m3e/alert";
import { Badge } from "@workspace/ui/components/m3e/badge";
import { Button } from "@workspace/ui/components/m3e/button";
import { Input } from "@workspace/ui/components/m3e/input";
import { Skeleton } from "@workspace/ui/components/m3e/skeleton";

import { invalidRecordRange } from "@/lib/admin-records";

import { type AdminRecordFilters } from "@/data/static/admin-records";

import { AdminValue } from "./admin-ui";

export function AdminRecordsNotice() {
  return (
    <NativeM3Alert variant={"info"} role={"status"}>
      {<IconInfoCircle className="size-5" />}
      <NativeM3AlertTitle>{"Shared service preview"}</NativeM3AlertTitle>
      <NativeM3AlertDescription>
        Orders and payments come from the same preview used by Kitchen, Floor Staff and Cashier.
        This is read-only oversight. The sample service date is 18 October 2026.
      </NativeM3AlertDescription>
    </NativeM3Alert>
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
        <label className="grid min-w-0 gap-2 text-label-large font-semibold">
          Search records
          <Input
            type="search"
            value={filters.query}
            onChange={(event) => onChange({ query: event.target.value })}
            placeholder="Order / receipt, table or visit"
          ></Input>
        </label>
        <label className="grid min-w-0 gap-2 text-label-large font-semibold">
          From date
          <Input
            type="date"
            value={filters.from}
            max={filters.to || undefined}
            aria-invalid={invalid || undefined}
            aria-describedby={invalid ? "admin-record-date-error" : undefined}
            onChange={(event) => onChange({ from: event.target.value })}
          ></Input>
        </label>
        <label className="grid min-w-0 gap-2 text-label-large font-semibold">
          To date
          <Input
            type="date"
            value={filters.to}
            min={filters.from || undefined}
            aria-invalid={invalid || undefined}
            aria-describedby={invalid ? "admin-record-date-error" : undefined}
            onChange={(event) => onChange({ to: event.target.value })}
          ></Input>
        </label>
        {children}
      </div>
      {invalid && (
        <p
          id="admin-record-date-error"
          role="alert"
          className="mt-3 text-body-medium text-on-error-container"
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
        positive ? "success" : negative ? "destructive" : waiting ? "warning" : "neutral",
      )}
    >
      <Icon aria-hidden="true" className="size-4" />
      {status}
    </Badge>
  );
}
export function AdminRecordsLoading() {
  return (
    <div role="status" aria-label="Loading preview records" className="grid gap-4">
      <Skeleton></Skeleton>
      <Skeleton></Skeleton>
      <Skeleton></Skeleton>
    </div>
  );
}
export function AdminRecordsEmpty({ onReset }: { onReset: () => void }) {
  return (
    <div className="grid justify-items-start gap-3 py-8">
      <h3 className="text-title-large font-bold">No matching records</h3>
      <p className="text-body-medium text-muted-foreground">
        Try a different search or clear the filters to include all sample dates.
      </p>
      <Button onClick={onReset} variant={"outline"}>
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
      <p role="status" className="text-body-medium text-muted-foreground">
        Page <AdminValue value={page} /> of <AdminValue value={pages} /> ·{" "}
        <AdminValue value={total} /> records
      </p>
      <div className="flex gap-2">
        <Button disabled={page <= 1} onClick={() => onChange(page - 1)} variant={"outline"}>
          Previous
        </Button>
        <Button disabled={page >= pages} onClick={() => onChange(page + 1)} variant={"outline"}>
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
        variant={"outline"}
      >
        <IconDownload aria-hidden="true" />
        Export filtered CSV
      </Button>
      {message && (
        <p role="status" className="max-w-prose text-body-small text-muted-foreground">
          {message}
        </p>
      )}
    </div>
  );
}

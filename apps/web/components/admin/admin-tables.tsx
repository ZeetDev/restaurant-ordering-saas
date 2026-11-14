"use client";

import { useState } from "react";

import { IconInfoCircle, IconPencil, IconPlus, IconPrinter, IconQrcode } from "@tabler/icons-react";
import { ActivityRecord, useActivity, useActivityOpened } from "@workspace/ui/components/activity";
import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import { Checkbox } from "@workspace/ui/components/m3e/checkbox";
import { Input } from "@workspace/ui/components/m3e/input";
import { Skeleton } from "@workspace/ui/components/m3e/skeleton";
import { Notice } from "@workspace/ui/components/notice";
import { Surface } from "@workspace/ui/components/surface";

import { tableName } from "@/lib/admin-access";
import { tableQrPath } from "@/lib/admin-setup";
import { useRestaurantPreview, useRestaurantPreviewReady } from "@/lib/use-restaurant-preview";

import { DedicatedWorkspaceLink as Link } from "@/components/service/dedicated-workspace-link";

import { adminTableAreas } from "@/data/static/admin-setup";

import { AdminActivityBadge } from "./admin-activity";
import { AdminTableQr } from "./admin-table-qr";
import { AdminPanelHeading, AdminSelect, AdminValue } from "./admin-ui";

export function AdminTables() {
  const { acknowledge } = useActivity();
  const state = useRestaurantPreview();
  const ready = useRestaurantPreviewReady();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [area, setArea] = useState("all");
  const [selected, setSelected] = useState(7);
  const [printSelection, setPrintSelection] = useState<number[]>([]);
  const table = state.tables.find((entry) => entry.number === selected);
  const active = state.tables.filter((entry) => entry.visitId).length;
  const available = state.tables.filter(
    (entry) => !entry.visitId && entry.enabled !== false,
  ).length;
  const areas = [
    ...new Set([...adminTableAreas, ...state.tables.map((entry) => entry.area ?? "Indoor")]),
  ];
  const visible = state.tables
    .filter(
      (entry) =>
        (area === "all" || (entry.area ?? "Indoor") === area) &&
        (status === "all" ||
          (status === "free"
            ? !entry.visitId && entry.enabled !== false
            : status === "disabled"
              ? entry.enabled === false
              : status === "active"
                ? !!entry.visitId
                : !!entry.visitId && entry.bill !== "open")) &&
        `${entry.number} ${tableName(entry)} ${entry.internalLabel ?? ""} ${entry.area ?? "Indoor"}`
          .toLowerCase()
          .includes(search.trim().toLowerCase()),
    )
    .sort((a, b) => a.number - b.number);
  const removed = Object.values(state.removedTables).sort((a, b) => a.number - b.number);
  const selectedPrintNumbers = printSelection.filter((number) =>
    state.tables.some((entry) => entry.number === number),
  );
  useActivityOpened(
    ready ? [...visible, ...removed].map((entry) => `table-setup:${entry.number}`) : [],
    `tables:${ready}:${search}:${area}:${status}`,
  );
  function openTable(number: number) {
    acknowledge([`table-setup:${number}`]);
    setSelected(number);
  }
  return (
    <div className="grid min-w-0 gap-6">
      <Notice
        tone="info"
        title="Permanent table identity"
        icon={<IconInfoCircle className="size-5" />}
      >
        A QR identifies the restaurant and table only. Preview codes cannot start a visit or order.
        Table setup keeps existing visits, service and settlement intact.
      </Notice>
      <dl className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {[
          ["Tables", state.tables.length],
          ["Active visits", active],
          ["Available tables", available],
          ["Disabled tables", state.tables.filter((entry) => entry.enabled === false).length],
        ].map(([label, count]) => (
          <Surface key={label} variant="flat">
            <dt className="text-body text-muted-foreground">{label}</dt>
            <dd className="mt-2 text-title font-bold">
              <AdminValue value={Number(count)} />
            </dd>
          </Surface>
        ))}
      </dl>
      <div className="flex min-w-0 flex-wrap items-end gap-4">
        <label className="grid min-w-0 flex-1 basis-56 gap-2 text-label font-semibold">
          Search tables
          <Input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Number, name, label or area"
          />
        </label>
        <AdminSelect
          label="Visit / setup status"
          value={status}
          onChange={setStatus}
          options={[
            { value: "all", label: "All tables" },
            { value: "free", label: "Available" },
            { value: "active", label: "Active visits" },
            { value: "bills", label: "Bill requested / settling" },
            { value: "disabled", label: "Disabled" },
          ]}
        />
        <AdminSelect
          label="Area"
          value={area}
          onChange={setArea}
          options={[
            { value: "all", label: "All areas" },
            ...areas.map((label) => ({ value: label, label })),
          ]}
        />
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link href="/admin/tables/print" />}
          >
            <IconPrinter aria-hidden="true" />
            Print all QRs
          </Button>
          <Button nativeButton={false} render={<Link href="/admin/tables/new" />} disabled={!ready}>
            <IconPlus aria-hidden="true" />
            Add table
          </Button>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3 border-y border-border py-3">
        <p className="mr-auto text-body">
          <AdminValue value={selectedPrintNumbers.length} /> tables selected for print
        </p>
        <Button
          variant="ghost"
          size="sm"
          disabled={!visible.length || !ready}
          onClick={() =>
            setPrintSelection((previous) => [
              ...new Set([...previous, ...visible.map((entry) => entry.number)]),
            ])
          }
        >
          Select displayed tables
        </Button>
        <Button
          variant="ghost"
          size="sm"
          disabled={!printSelection.length}
          onClick={() => setPrintSelection([])}
        >
          Clear selection
        </Button>
        <Button
          variant="outline"
          nativeButton={false}
          disabled={!selectedPrintNumbers.length}
          render={<Link href={`/admin/tables/print?tables=${selectedPrintNumbers.join(",")}`} />}
        >
          <IconPrinter aria-hidden="true" />
          Print selected
        </Button>
        <p className="w-full text-caption text-muted-foreground">
          Selections stay selected when filtered out. Print selected includes every selected table.
        </p>
      </div>
      <div className="grid min-w-0 items-start gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(18rem,1fr)]">
        <Surface variant="flat" className="min-w-0">
          <AdminPanelHeading
            title="Tables"
            description="Open a QR or use Edit setup for names, seats and table status."
          />
          {!ready ? (
            <div className="grid gap-3" role="status" aria-label="Loading tables">
              <Skeleton className="h-32" />
              <Skeleton className="h-32" />
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 2xl:grid-cols-3">
              {visible.map((entry) => (
                <ActivityRecord key={entry.number} ids={[`table-setup:${entry.number}`]}>
                  <article
                    className={`h-full rounded-inset border p-4 ${entry.number === selected ? "border-primary bg-secondary-container" : "border-border"}`}
                  >
                    <button
                      type="button"
                      className="flex min-h-12 w-full flex-wrap items-start justify-between gap-2 rounded-sm text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      aria-pressed={entry.number === selected}
                      onClick={() => openTable(entry.number)}
                    >
                      <span className="text-label font-semibold wrap-anywhere">
                        {tableName(entry)}
                      </span>
                      <Badge
                        variant={
                          entry.visitId ? (entry.bill !== "open" ? "warning" : "info") : "neutral"
                        }
                      >
                        {entry.visitId
                          ? entry.bill === "settling"
                            ? "Settling"
                            : entry.bill === "requested"
                              ? "Bill requested"
                              : "Active"
                          : entry.enabled === false
                            ? "Disabled"
                            : "Available"}
                      </Badge>
                    </button>
                    <p className="mt-2 text-caption text-muted-foreground">
                      ID {entry.number} · {entry.area ?? "Indoor"} ·{" "}
                      <AdminValue value={entry.seats} /> seats
                    </p>
                    {entry.internalLabel && (
                      <p className="mt-1 text-body wrap-anywhere text-muted-foreground">
                        {entry.internalLabel}
                      </p>
                    )}
                    {entry.visitId && entry.enabled === false && (
                      <p className="mt-2 text-caption text-muted-foreground">New visits disabled</p>
                    )}
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        nativeButton={false}
                        render={
                          <Link
                            href={`/admin/tables/${entry.number}`}
                            onClick={() => acknowledge([`table-setup:${entry.number}`])}
                          />
                        }
                        aria-label={`Edit ${tableName(entry)} setup`}
                      >
                        <IconPencil aria-hidden="true" />
                        Edit setup
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openTable(entry.number)}
                        aria-label={`View QR for ${tableName(entry)}`}
                      >
                        <IconQrcode aria-hidden="true" />
                        QR
                      </Button>
                      <AdminActivityBadge ids={[`table-setup:${entry.number}`]} interactive />
                    </div>
                    <label className="mt-2 flex min-h-11 cursor-pointer items-center gap-3 text-body">
                      <Checkbox
                        checked={selectedPrintNumbers.includes(entry.number)}
                        onCheckedChange={(checked) =>
                          setPrintSelection((previous) =>
                            checked
                              ? [...new Set([...previous, entry.number])]
                              : previous.filter((number) => number !== entry.number),
                          )
                        }
                      />
                      Select for print
                    </label>
                  </article>
                </ActivityRecord>
              ))}
            </div>
          )}
          {ready && !visible.length && (
            <div className="grid justify-items-start gap-3 py-8">
              <h3 className="text-heading font-bold">No matching tables</h3>
              <p className="text-body text-muted-foreground">
                Try another number, name, status or area.
              </p>
              <Button
                variant="outline"
                onClick={() => {
                  setSearch("");
                  setArea("all");
                  setStatus("all");
                }}
              >
                Clear filters
              </Button>
            </div>
          )}
        </Surface>
        <Surface variant="flat" className="min-w-0">
          <AdminPanelHeading
            title={table ? `${tableName(table)} QR` : "Select a table"}
            description="No visit, guest or payment details are encoded."
          />
          {ready && table && (
            <>
              <AdminTableQr
                key={table.number}
                number={table.number}
                name={tableName(table)}
                downloadable
              />
              <div className="mt-5 grid gap-3">
                <Button
                  variant="outline"
                  nativeButton={false}
                  render={
                    <Link
                      href={tableQrPath(table.number)}
                      target="_blank"
                      rel="noopener noreferrer"
                    />
                  }
                >
                  Test QR link
                </Button>
                <Button
                  variant="outline"
                  nativeButton={false}
                  render={<Link href={`/admin/tables/print?table=${table.number}`} />}
                >
                  <IconPrinter aria-hidden="true" />
                  Print this QR
                </Button>
                <Button
                  nativeButton={false}
                  render={
                    <Link
                      href={`/admin/tables/${table.number}`}
                      onClick={() => acknowledge([`table-setup:${table.number}`])}
                    />
                  }
                >
                  Edit table setup
                </Button>
              </div>
            </>
          )}
        </Surface>
      </div>
      {removed.length > 0 && (
        <Surface variant="flat">
          <AdminPanelHeading
            title="Removed tables"
            description="Original table identities are reserved. Restore a table before using its QR again."
          />
          <ul className="grid gap-3">
            {removed.map((entry) => (
              <li key={entry.number} className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-body wrap-anywhere">
                  {tableName(entry)} · ID {entry.number}
                </span>
                <AdminActivityBadge ids={[`table-setup:${entry.number}`]} />
                <Button
                  variant="outline"
                  nativeButton={false}
                  render={
                    <Link
                      href={`/admin/tables/${entry.number}`}
                      onClick={() => acknowledge([`table-setup:${entry.number}`])}
                    />
                  }
                >
                  Review / restore
                </Button>
              </li>
            ))}
          </ul>
        </Surface>
      )}
    </div>
  );
}

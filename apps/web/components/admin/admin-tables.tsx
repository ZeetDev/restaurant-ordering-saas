"use client";

import { useState } from "react";

import { ActivityRecord, useActivity, useActivityOpened } from "@workspace/ui/behavior/activity";
import {
  Alert as NativeM3Alert,
  AlertDescription as NativeM3AlertDescription,
  AlertTitle as NativeM3AlertTitle,
} from "@workspace/ui/components/m3e/alert";
import { Badge } from "@workspace/ui/components/m3e/badge";
import { Button } from "@workspace/ui/components/m3e/button";
import {
  Card as NativeM3Card,
  CardContent as NativeM3CardContent,
} from "@workspace/ui/components/m3e/card";
import { Checkbox } from "@workspace/ui/components/m3e/checkbox";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Input } from "@workspace/ui/components/m3e/input";
import { Item as NativeM3Item } from "@workspace/ui/components/m3e/item";
import { Skeleton } from "@workspace/ui/components/m3e/skeleton";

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
      <NativeM3Alert variant={"info"} role={"status"}>
        {<Icon name="info" className="size-5" />}
        <NativeM3AlertTitle>{"Permanent table identity"}</NativeM3AlertTitle>
        <NativeM3AlertDescription>
          A QR identifies the restaurant and table only. Preview codes cannot start a visit or
          order. Table setup keeps existing visits, service and settlement intact.
        </NativeM3AlertDescription>
      </NativeM3Alert>
      <dl className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {[
          ["Tables", state.tables.length],
          ["Active visits", active],
          ["Available tables", available],
          ["Disabled tables", state.tables.filter((entry) => entry.enabled === false).length],
        ].map(([label, count]) => (
          <NativeM3Card key={label} variant={"outlined"}>
            <NativeM3CardContent>
              <dt className="text-body-medium text-muted-foreground">{label}</dt>
              <dd className="mt-2 text-headline-small font-bold">
                <AdminValue value={Number(count)} />
              </dd>
            </NativeM3CardContent>
          </NativeM3Card>
        ))}
      </dl>
      <div className="flex min-w-0 flex-wrap items-end gap-4">
        <label className="grid min-w-0 flex-1 basis-56 gap-2 text-label-large font-semibold">
          Search tables
          <Input
            type="search"
            leftIcon={<Icon name="search" />}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Number, name, label or area"
          ></Input>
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
            nativeButton={false}
            render={<Link href="/admin/tables/print" />}
            variant={"outline"}
          >
            <Icon name="print" aria-hidden="true" />
            Print all QRs
          </Button>
          <Button nativeButton={false} render={<Link href="/admin/tables/new" />} disabled={!ready}>
            <Icon name="add" aria-hidden="true" />
            Add table
          </Button>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3 border-y border-border py-3">
        <p className="mr-auto text-body-medium">
          <AdminValue value={selectedPrintNumbers.length} /> tables selected for print
        </p>
        <Button
          disabled={!visible.length || !ready}
          onClick={() =>
            setPrintSelection((previous) => [
              ...new Set([...previous, ...visible.map((entry) => entry.number)]),
            ])
          }
          variant={"ghost"}
        >
          Select displayed tables
        </Button>
        <Button
          disabled={!printSelection.length}
          onClick={() => setPrintSelection([])}
          variant={"ghost"}
        >
          Clear selection
        </Button>
        <Button
          nativeButton={false}
          disabled={!selectedPrintNumbers.length}
          render={<Link href={`/admin/tables/print?tables=${selectedPrintNumbers.join(",")}`} />}
          variant={"outline"}
        >
          <Icon name="print" aria-hidden="true" />
          Print selected
        </Button>
        <p className="w-full text-body-small text-muted-foreground">
          Selections stay selected when filtered out. Print selected includes every selected table.
        </p>
      </div>
      <div className="grid min-w-0 items-start gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(18rem,1fr)]">
        <NativeM3Card variant={"outlined"}>
          <NativeM3CardContent>
            <AdminPanelHeading
              title="Tables"
              description="Open a QR or use Edit setup for names, seats and table status."
            />
            {!ready ? (
              <div className="grid gap-3" role="status" aria-label="Loading tables">
                <Skeleton></Skeleton>
                <Skeleton></Skeleton>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 2xl:grid-cols-3">
                {visible.map((entry) => (
                  <ActivityRecord key={entry.number} ids={[`table-setup:${entry.number}`]}>
                    <article
                      className={`h-full rounded-md border p-4 ${entry.number === selected ? "border-primary bg-secondary-container" : "border-border"}`}
                    >
                      <NativeM3Item
                        render={
                          <button
                            type="button"
                            aria-pressed={entry.number === selected}
                            onClick={() => openTable(entry.number)}
                          />
                        }
                      >
                        <span className="text-label-large font-semibold wrap-anywhere">
                          {tableName(entry)}
                        </span>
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
                            entry.visitId
                              ? entry.bill !== "open"
                                ? "warning"
                                : "info"
                              : "neutral",
                          )}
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
                      </NativeM3Item>
                      <p className="mt-2 text-body-small text-muted-foreground">
                        ID {entry.number} · {entry.area ?? "Indoor"} ·{" "}
                        <AdminValue value={entry.seats} /> seats
                      </p>
                      {entry.internalLabel && (
                        <p className="mt-1 text-body-medium wrap-anywhere text-muted-foreground">
                          {entry.internalLabel}
                        </p>
                      )}
                      {entry.visitId && entry.enabled === false && (
                        <p className="mt-2 text-body-small text-muted-foreground">
                          New visits disabled
                        </p>
                      )}
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <Button
                          nativeButton={false}
                          render={
                            <Link
                              href={`/admin/tables/${entry.number}`}
                              onClick={() => acknowledge([`table-setup:${entry.number}`])}
                            />
                          }
                          aria-label={`Edit ${tableName(entry)} setup`}
                          variant={"ghost"}
                        >
                          <Icon name="edit" aria-hidden="true" />
                          Edit setup
                        </Button>
                        <Button
                          onClick={() => openTable(entry.number)}
                          aria-label={`View QR for ${tableName(entry)}`}
                          variant={"ghost"}
                        >
                          <Icon name="qr_code_2" aria-hidden="true" />
                          QR
                        </Button>
                        <AdminActivityBadge ids={[`table-setup:${entry.number}`]} interactive />
                      </div>
                      <label className="mt-2 flex min-h-11 cursor-pointer items-center gap-3 text-body-medium">
                        <Checkbox
                          checked={selectedPrintNumbers.includes(entry.number)}
                          onCheckedChange={(checked) =>
                            setPrintSelection((previous) =>
                              checked
                                ? [...new Set([...previous, entry.number])]
                                : previous.filter((number) => number !== entry.number),
                            )
                          }
                        ></Checkbox>
                        Select for print
                      </label>
                    </article>
                  </ActivityRecord>
                ))}
              </div>
            )}
            {ready && !visible.length && (
              <div className="grid justify-items-start gap-3 py-8">
                <h3 className="text-title-large font-bold">No matching tables</h3>
                <p className="text-body-medium text-muted-foreground">
                  Try another number, name, status or area.
                </p>
                <Button
                  onClick={() => {
                    setSearch("");
                    setArea("all");
                    setStatus("all");
                  }}
                  variant={"outline"}
                >
                  Clear filters
                </Button>
              </div>
            )}
          </NativeM3CardContent>
        </NativeM3Card>
        <NativeM3Card variant={"outlined"}>
          <NativeM3CardContent>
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
                    nativeButton={false}
                    render={
                      <Link
                        href={tableQrPath(table.number)}
                        target="_blank"
                        rel="noopener noreferrer"
                      />
                    }
                    variant={"outline"}
                  >
                    Test QR link
                  </Button>
                  <Button
                    nativeButton={false}
                    render={<Link href={`/admin/tables/print?table=${table.number}`} />}
                    variant={"outline"}
                  >
                    <Icon name="print" aria-hidden="true" />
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
          </NativeM3CardContent>
        </NativeM3Card>
      </div>
      {removed.length > 0 && (
        <NativeM3Card variant={"outlined"}>
          <NativeM3CardContent>
            <AdminPanelHeading
              title="Removed tables"
              description="Original table identities are reserved. Restore a table before using its QR again."
            />
            <ul className="grid gap-3">
              {removed.map((entry) => (
                <li
                  key={entry.number}
                  className="flex flex-wrap items-center justify-between gap-3"
                >
                  <span className="text-body-medium wrap-anywhere">
                    {tableName(entry)} · ID {entry.number}
                  </span>
                  <AdminActivityBadge ids={[`table-setup:${entry.number}`]} />
                  <Button
                    nativeButton={false}
                    render={
                      <Link
                        href={`/admin/tables/${entry.number}`}
                        onClick={() => acknowledge([`table-setup:${entry.number}`])}
                      />
                    }
                    variant={"outline"}
                  >
                    Review / restore
                  </Button>
                </li>
              ))}
            </ul>
          </NativeM3CardContent>
        </NativeM3Card>
      )}
    </div>
  );
}

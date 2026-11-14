"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { IconArrowLeft, IconInfoCircle, IconPrinter } from "@tabler/icons-react";
import { useActivity, useActivityOpened } from "@workspace/ui/behavior/activity";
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
import { Input } from "@workspace/ui/components/m3e/input";
import { Skeleton } from "@workspace/ui/components/m3e/skeleton";

import { tableName, tableRemovalIssue, validateTableDetails } from "@/lib/admin-access";
import { tableQrPath, validateTableSetup } from "@/lib/admin-setup";
import { restaurantPreview } from "@/lib/restaurant-preview";
import { useRestaurantPreview, useRestaurantPreviewReady } from "@/lib/use-restaurant-preview";

import { DedicatedWorkspaceLink as Link } from "@/components/service/dedicated-workspace-link";
import { useOperationHref } from "@/components/service/operation-navigation";

import { AdminActivityBadge } from "./admin-activity";
import { AdminConfirm } from "./admin-confirm";
import { type AdminTableSession, useAdminEdits } from "./admin-preview-provider";
import { AdminTableQr } from "./admin-table-qr";
import { AdminPanelHeading, AdminRule } from "./admin-ui";

export function AdminTableEditor({ number }: { number?: number }) {
  const router = useRouter();
  const operationHref = useOperationHref();
  const state = useRestaurantPreview();
  const ready = useRestaurantPreviewReady();
  const { acknowledge } = useActivity();
  const { tableEdits, setTableEdit, setFeedback } = useAdminEdits();
  const key = number === undefined ? "new" : String(number);
  const table = state.tables.find((entry) => entry.number === number);
  const removed = number === undefined ? undefined : state.removedTables[number];
  const suggestedNumber =
    Array.from({ length: 999 }, (_, index) => index + 1).find(
      (candidate) =>
        !state.tables.some((entry) => entry.number === candidate) &&
        !state.removedTables[candidate],
    ) ?? 999;
  const session = tableEdits[key];
  const edit: AdminTableSession = session ?? {
    number: String(number ?? suggestedNumber),
    name: table ? tableName(table) : `Table ${suggestedNumber}`,
    internalLabel: table?.internalLabel ?? "",
    seats: String(table?.seats ?? 4),
    area: table?.area ?? "Indoor",
    enabled: table?.enabled ?? true,
    revision: table?.setupRevision ?? 0,
  };
  const changedElsewhere = !!table && edit.revision !== (table.setupRevision ?? 0);
  const qrNumber = Number(edit.number);
  const qrValid = Number.isInteger(qrNumber) && qrNumber >= 1 && qrNumber <= 999;
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState<"save" | "delete" | "reload" | null>(null);
  const [deleteRevision, setDeleteRevision] = useState(0);
  useActivityOpened(
    ready && (table || removed) ? [`table-setup:${number}`] : [],
    `table-editor:${number}:${ready}`,
  );
  function update(patch: Partial<AdminTableSession>) {
    setTableEdit(key, { ...edit, ...patch });
    setError("");
  }
  function save() {
    try {
      restaurantPreview.dispatch({
        type: "adminTable",
        number: qrNumber,
        seats: Number(edit.seats),
        area: edit.area,
        name: edit.name,
        internalLabel: edit.internalLabel,
        enabled: edit.enabled,
        create: number === undefined,
        expectedRevision: edit.revision,
      });
      acknowledge([`table-setup:${qrNumber}`]);
      setTableEdit(key, null);
      setError("");
      setConfirm(null);
      setFeedback(
        `${edit.name.trim()} setup saved. Its QR identity and existing visit are preserved.`,
      );
      if (number === undefined) router.replace(operationHref(`/admin/tables/${qrNumber}`));
    } catch (cause) {
      setConfirm(null);
      setError(cause instanceof Error ? cause.message : "Unable to save. Your form is preserved.");
    }
  }
  function submit() {
    try {
      validateTableSetup(state.tables, qrNumber, Number(edit.seats), edit.area, edit.revision);
      validateTableDetails(edit.name, edit.internalLabel, edit.enabled);
      if (table && (table.enabled ?? true) !== edit.enabled) setConfirm("save");
      else save();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Review the table details.");
    }
  }
  if (!ready)
    return (
      <div className="grid gap-5" role="status" aria-label="Loading table setup">
        <Skeleton></Skeleton>
        <Skeleton></Skeleton>
      </div>
    );
  if (number !== undefined && !table)
    return (
      <NativeM3Card variant={"outlined"}>
        <NativeM3CardContent>
          <AdminPanelHeading
            title={removed ? "Table removed from setup" : "Table not found"}
            description={
              removed
                ? "The original QR identity is retained. Restore this table disabled, then review it before enabling new visits."
                : "Return to the table directory to choose an existing table."
            }
          />
          {error && (
            <NativeM3Alert variant={"destructive"} role={"alert"}>
              <NativeM3AlertDescription>{error}</NativeM3AlertDescription>
            </NativeM3Alert>
          )}
          <div className="flex flex-wrap gap-3">
            <Button nativeButton={false} render={<Link href="/admin/tables" />} variant={"outline"}>
              Back to tables
            </Button>
            {removed && (
              <Button
                onClick={() => {
                  try {
                    restaurantPreview.dispatch({
                      type: "adminTableRestore",
                      number,
                      expectedRevision: removed.setupRevision ?? 0,
                    });
                    acknowledge([`table-setup:${number}`]);
                    setConfirm(null);
                    setError("");
                    setFeedback(
                      "Table restored disabled. Review its setup before enabling new visits.",
                    );
                  } catch (cause) {
                    setError(
                      cause instanceof Error ? cause.message : "Unable to restore. Try again.",
                    );
                  }
                }}
              >
                Restore original table
              </Button>
            )}
          </div>
        </NativeM3CardContent>
      </NativeM3Card>
    );
  const removalIssue = table ? tableRemovalIssue(state, table) : "";
  return (
    <div className="grid min-w-0 gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button nativeButton={false} render={<Link href="/admin/tables" />} variant={"ghost"}>
          <IconArrowLeft aria-hidden="true" />
          Back to tables
        </Button>
        {table && <AdminActivityBadge ids={[`table-setup:${table.number}`]} interactive />}
      </div>
      <NativeM3Alert variant={"info"} role={"status"}>
        {<IconInfoCircle className="size-5" />}
        <NativeM3AlertTitle>{"Permanent restaurant + table identity"}</NativeM3AlertTitle>
        <NativeM3AlertDescription>
          Rename or disable a physical table without changing its QR. These codes open an isolated
          design preview and cannot start a visit or order.
        </NativeM3AlertDescription>
      </NativeM3Alert>
      {error && (
        <NativeM3Alert variant={"destructive"} role={"alert"}>
          <NativeM3AlertTitle>{"Table was not saved"}</NativeM3AlertTitle>
          <NativeM3AlertDescription>{error}</NativeM3AlertDescription>
        </NativeM3Alert>
      )}
      {changedElsewhere && (
        <NativeM3Alert variant={"tertiary"} role={"status"}>
          <NativeM3AlertTitle>{"This setup changed elsewhere"}</NativeM3AlertTitle>
          <NativeM3AlertDescription>
            Your form is preserved. Load the latest setup before saving.
            <div className="mt-3">
              <Button onClick={() => setConfirm("reload")} variant={"outline"}>
                Load latest setup
              </Button>
            </div>
          </NativeM3AlertDescription>
        </NativeM3Alert>
      )}
      <div className="grid min-w-0 items-start gap-6 xl:grid-cols-2">
        <NativeM3Card variant={"outlined"}>
          <NativeM3CardContent>
            <AdminPanelHeading
              title={table ? "Edit table" : "Add table"}
              description="Physical details only. Visit and payment records stay separate."
            >
              <Badge variant={"outline"}>{table ? "Existing table" : "New table"}</Badge>
            </AdminPanelHeading>
            <form
              noValidate
              onSubmit={(event) => {
                event.preventDefault();
                submit();
              }}
              className="grid gap-5"
            >
              <label className="grid gap-2 text-label-large font-semibold">
                Permanent table number
                <Input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={999}
                  required
                  disabled={number !== undefined}
                  value={edit.number}
                  onChange={(event) => update({ number: event.target.value })}
                ></Input>
                <span className="text-body-small font-normal text-muted-foreground">
                  Set once. This number is part of the printed QR.
                </span>
              </label>
              <label className="grid gap-2 text-label-large font-semibold">
                Table name
                <Input
                  required
                  maxLength={60}
                  value={edit.name}
                  onChange={(event) => update({ name: event.target.value })}
                ></Input>
              </label>
              <label className="grid gap-2 text-label-large font-semibold">
                Internal label{" "}
                <span className="text-body-small font-normal text-muted-foreground">
                  Optional · for setup and staff reference
                </span>
                <Input
                  maxLength={60}
                  value={edit.internalLabel}
                  placeholder="For example, Outdoor 1"
                  onChange={(event) => update({ internalLabel: event.target.value })}
                ></Input>
              </label>
              <div className="grid min-w-0 gap-5 sm:grid-cols-2">
                <label className="grid gap-2 text-label-large font-semibold">
                  Area / section
                  <Input
                    required
                    maxLength={40}
                    value={edit.area}
                    onChange={(event) => update({ area: event.target.value })}
                  ></Input>
                </label>
                <label className="grid gap-2 text-label-large font-semibold">
                  Seats
                  <Input
                    type="number"
                    inputMode="numeric"
                    required
                    min={Math.max(1, table?.guests ?? 1)}
                    max={30}
                    value={edit.seats}
                    onChange={(event) => update({ seats: event.target.value })}
                  ></Input>
                </label>
              </div>
              <AdminRule
                label={edit.enabled ? "Table enabled" : "Table disabled"}
                description="Disabled tables cannot start new preview visits. Existing visits can finish service and settlement."
                checked={edit.enabled}
                onChange={(enabled) => update({ enabled })}
              />
              <NativeM3Alert variant={"default"} role={"status"}>
                <NativeM3AlertTitle>
                  {table?.visitId ? "Active visit preserved" : "No active visit"}
                </NativeM3AlertTitle>
                <NativeM3AlertDescription>
                  {table?.visitId
                    ? "You can change setup or disable future visits. Existing orders, guests and the bill remain with Floor Staff and Cashier."
                    : "This table has no active visit. Deletion also checks open orders, service requests and counter tokens."}
                </NativeM3AlertDescription>
              </NativeM3Alert>
              <div className="flex flex-wrap gap-3 border-t border-border pt-5">
                <Button type="submit" disabled={changedElsewhere}>
                  Save table
                </Button>
                {session && (
                  <Button type="button" onClick={() => setConfirm("reload")} variant={"outline"}>
                    Discard form changes
                  </Button>
                )}
              </div>
            </form>
            {table && (
              <section className="mt-6 border-t border-border pt-5">
                <h3 className="text-label-large font-semibold">Remove table</h3>
                <p className="mt-2 text-body-medium text-muted-foreground">
                  Remove an unused table from the directory. Its original identity stays reserved
                  and can be restored.
                </p>
                <Button
                  disabled={!!removalIssue || !!session || changedElsewhere}
                  onClick={() => {
                    setDeleteRevision(table.setupRevision ?? 0);
                    setConfirm("delete");
                  }}
                  variant={"destructive"}
                >
                  Delete table
                </Button>
                {(removalIssue || session) && (
                  <p className="mt-2 text-body-small text-muted-foreground">
                    {removalIssue || "Save or discard form changes before deleting."}
                  </p>
                )}
              </section>
            )}
          </NativeM3CardContent>
        </NativeM3Card>
        <NativeM3Card variant={"outlined"}>
          <NativeM3CardContent>
            <AdminPanelHeading
              title="Table QR preview"
              description="The code contains restaurant and permanent table identity only."
            />
            {qrValid ? (
              <AdminTableQr
                key={qrNumber}
                number={qrNumber}
                name={edit.name || `Table ${qrNumber}`}
                downloadable
                tools
              />
            ) : (
              <NativeM3Alert variant={"default"} role={"status"}>
                <NativeM3AlertDescription>
                  Enter a table number from 1–999 to preview its QR.
                </NativeM3AlertDescription>
              </NativeM3Alert>
            )}
            {session && (
              <p className="mt-3 text-body-small text-muted-foreground">
                The label above includes unsaved form changes.
              </p>
            )}
            {table && (
              <div className="mt-5 flex flex-wrap gap-3">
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
                  <IconPrinter aria-hidden="true" />
                  Print this QR
                </Button>
              </div>
            )}
            <section className="mt-6 border-t border-border pt-5">
              <h3 className="text-title-large font-bold">A4 print sheet</h3>
              <p className="mt-2 text-body-medium text-muted-foreground">
                Choose several tables in the directory for a labeled sheet. Downloaded codes and
                printouts remain marked as previews.
              </p>
              <Button
                nativeButton={false}
                render={<Link href="/admin/tables" />}
                variant={"outline"}
              >
                Select tables to print
              </Button>
              <p className="mt-4 text-body-small text-muted-foreground">
                Use high contrast and a matte finish. Verify the public restaurant domain before
                printing codes for real service.
              </p>
            </section>
          </NativeM3CardContent>
        </NativeM3Card>
      </div>
      <AdminConfirm
        open={confirm !== null}
        onOpenChange={(open) => {
          if (!open) setConfirm(null);
        }}
        title={
          confirm === "delete"
            ? "Delete this table from setup?"
            : confirm === "reload"
              ? "Discard this form’s changes?"
              : `${edit.enabled ? "Enable" : "Disable"} this table?`
        }
        description={
          confirm === "delete"
            ? "Deletion is blocked if a visit, bill or service work remains. Historical records and the permanent QR identity are retained. You can restore the original table later."
            : confirm === "reload"
              ? "Discard unsaved edits and load the latest saved table details."
              : edit.enabled
                ? "Allow new preview visits on this table. The QR identity remains unchanged."
                : "Block new preview visits. Keep the current visit, food orders and payment workflow intact."
        }
        action={
          confirm === "delete"
            ? "Delete table"
            : confirm === "reload"
              ? "Discard and load latest"
              : "Save table status"
        }
        destructive={confirm === "delete"}
        onConfirm={() => {
          if (confirm === "reload") {
            setTableEdit(key, null);
            setError("");
            setConfirm(null);
          } else if (confirm === "delete" && table) {
            try {
              restaurantPreview.dispatch({
                type: "adminTableRemove",
                number: table.number,
                expectedRevision: deleteRevision,
              });
              acknowledge([`table-setup:${table.number}`]);
              setFeedback(
                `${tableName(table)} removed. Its original identity can be restored from Tables.`,
              );
              setError("");
            } catch (cause) {
              setError(
                cause instanceof Error
                  ? cause.message
                  : "Unable to remove. Review the current table.",
              );
            }
            setConfirm(null);
          } else save();
        }}
      />
    </div>
  );
}

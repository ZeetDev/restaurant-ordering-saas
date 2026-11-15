"use client";

import { useId, useRef, useState } from "react";

import { TextareaField } from "@workspace/ui/behavior/textarea-field";
import {
  Alert as NativeM3Alert,
  AlertDescription as NativeM3AlertDescription,
} from "@workspace/ui/components/m3e/alert";
import { Button } from "@workspace/ui/components/m3e/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@workspace/ui/components/m3e/collapsible";
import { Icon } from "@workspace/ui/components/m3e/icon";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/m3e/select";

import Link from "@/components/service/operation-navigation";

import {
  floorRequestMessageLimit,
  floorStaffRequestTypes,
} from "@/data/static/floor-staff-requests";

import { useFloorStaffPreview } from "./floor-staff-preview-provider";

export function FloorStaffRequestComposer({
  tableNumber,
  onCreated,
}: {
  tableNumber?: number;
  onCreated?: () => void;
}) {
  const { tables, online, requestDrafts, setRequestDraft, addRequest } = useFloorStaffPreview();
  const [selectedTable, setSelectedTable] = useState<number | null>(null);
  const table = tables.find((entry) => entry.number === (tableNumber ?? selectedTable));
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const inputId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  if (tableNumber !== undefined && !table?.visitId) return null;
  const visitId = table?.visitId ?? "";
  const draft = requestDrafts[visitId] ?? { typeId: "staff", message: "" };
  function closeForm() {
    setOpen(false);
    triggerRef.current?.focus();
  }
  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <CollapsibleTrigger ref={triggerRef} render={<Button variant={"outline"}></Button>}>
        <Icon name="add" aria-hidden="true" />
        Add service request
      </CollapsibleTrigger>
      <CollapsibleContent>
        <form
          className="space-y-4 rounded-md border border-border bg-card p-5"
          onKeyDown={(event) => {
            if (event.key === "Escape" && !event.defaultPrevented) {
              event.stopPropagation();
              closeForm();
            }
          }}
          onSubmit={(event) => {
            event.preventDefault();
            if (!table?.visitId) {
              setError("Choose an active table visit first.");
              return;
            }
            const result = addRequest(table.number, draft);
            if (!result.ok) {
              setError(result.message);
              return;
            }
            setError("");
            setSuccess(true);
            onCreated?.();
          }}
        >
          <h3 className="flex items-center gap-2 text-base font-bold">
            <Icon name="notifications_active" aria-hidden="true" className="size-4" />
            {table ? `Help for Table ${table.number}` : "New service request"}
          </h3>
          <p className="text-sm/6 text-muted-foreground">
            Record what the guest needs. Service requests stay separate from kitchen orders.
          </p>
          {tableNumber === undefined && (
            <div>
              <label htmlFor={`${inputId}-table`} className="mb-2 block text-sm font-semibold">
                Table visit
              </label>
              <Select
                value={selectedTable === null ? null : String(selectedTable)}
                onValueChange={(value) => {
                  setSelectedTable(value ? Number(value) : null);
                  setError("");
                  setSuccess(false);
                }}
              >
                <SelectTrigger id={`${inputId}-table`}>
                  <SelectValue placeholder="Choose an active table">
                    {table ? `Table ${table.number} · ${table.visitId}` : undefined}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {tables
                    .filter((entry) => entry.visitId)
                    .map((entry) => (
                      <SelectItem key={entry.number} value={String(entry.number)}>
                        Table {entry.number} · {entry.visitId}
                        {entry.bill === "settling" ? " · With cashier" : ""}
                      </SelectItem>
                    ))}
                  {!tables.some((entry) => entry.visitId) && (
                    <p className="p-3 text-sm text-muted-foreground">No active table visits</p>
                  )}
                </SelectContent>
              </Select>
              {!tables.some((entry) => entry.visitId) && (
                <p className="mt-2 text-sm text-muted-foreground">
                  Start a visit in{" "}
                  <Link
                    href="/floor-staff"
                    className="underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    Floor Service
                  </Link>{" "}
                  first.
                </p>
              )}
            </div>
          )}
          {success && (
            <NativeM3Alert variant={"default"} role={"status"}>
              {<Icon name="check" aria-hidden="true" className="size-4" />}
              <NativeM3AlertDescription>
                Preview request added to this visit and Service Requests. No real request was sent.
              </NativeM3AlertDescription>
            </NativeM3Alert>
          )}
          <div>
            <label htmlFor={inputId} className="mb-2 block text-sm font-semibold">
              Request type
            </label>
            <Select
              disabled={!visitId}
              value={draft.typeId}
              onValueChange={(value) => {
                if (value) setRequestDraft(visitId, { ...draft, typeId: value });
                setSuccess(false);
                setError("");
              }}
            >
              <SelectTrigger id={inputId}>
                <SelectValue>
                  {floorStaffRequestTypes.find((type) => type.id === draft.typeId)?.label}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {floorStaffRequestTypes.map((type) => (
                  <SelectItem key={type.id} value={type.id}>
                    {type.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <TextareaField
            disabled={!visitId}
            label="Guest request"
            value={draft.message}
            maxLength={floorRequestMessageLimit}
            placeholder="For example, two spoons and an extra plate"
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${inputId}-error` : undefined}
            onChange={(event) => {
              setRequestDraft(visitId, { ...draft, message: event.target.value });
              setSuccess(false);
              setError("");
            }}
          ></TextareaField>
          {error && (
            <p id={`${inputId}-error`} role="alert" className="text-sm text-on-error-container">
              {error}
            </p>
          )}
          {!online && (
            <p className="text-sm/6 text-muted-foreground">
              Reconnect to add this request. Your draft is preserved.
            </p>
          )}
          <div className="flex flex-wrap gap-3">
            <Button type="button" onClick={closeForm} variant={"outline"}>
              Close
            </Button>
            <Button type="submit" disabled={!online || !visitId || !draft.message.trim()}>
              <Icon name="add" aria-hidden="true" />
              Add preview request
            </Button>
          </div>
        </form>
      </CollapsibleContent>
    </Collapsible>
  );
}

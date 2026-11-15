"use client";

import {
  Alert as NativeM3Alert,
  AlertDescription as NativeM3AlertDescription,
  AlertTitle as NativeM3AlertTitle,
} from "@workspace/ui/components/m3e/alert";
import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";

import { type BusinessTableDraft } from "@/lib/business-setup";

import { OwnerField, SetupValue } from "./owner-setup-fields";

export function BusinessTableEditor({
  rows,
  onChange,
  errors,
  disabled,
}: {
  rows: BusinessTableDraft[];
  onChange: (rows: BusinessTableDraft[]) => void;
  errors: Record<string, string>;
  disabled: boolean;
}) {
  function add() {
    const used = new Set(rows.map((row) => Number(row.number)));
    let number = 1;
    while (used.has(number)) number++;
    onChange([...rows, { id: crypto.randomUUID(), number: String(number), seats: "2" }]);
  }
  function change(index: number, key: "number" | "seats", value: string) {
    onChange(rows.map((row, i) => (i === index ? { ...row, [key]: value } : row)));
  }
  return (
    <div className="grid gap-6">
      <NativeM3Alert variant={"default"} role={"status"}>
        <NativeM3AlertTitle>{"Your numbers, your layout"}</NativeM3AlertTitle>
        <NativeM3AlertDescription>
          Table 2 can seat two guests while Table 18 seats six. Numbers do not need to be
          consecutive.
        </NativeM3AlertDescription>
      </NativeM3Alert>
      {rows.length ? (
        <>
          <p className="text-body-medium text-muted-foreground">
            <SetupValue value={rows.length} /> tables ·{" "}
            <SetupValue
              value={rows.reduce(
                (sum, row) => sum + (/^\d+$/.test(row.seats) ? Number(row.seats) : 0),
                0,
              )}
            />{" "}
            total seats
          </p>
          <ul className="divide-y divide-border border-y border-border">
            {rows.map((row, index) => (
              <li
                key={row.id}
                className="grid min-w-0 grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-start gap-3 py-5 sm:gap-5"
              >
                <OwnerField
                  id={`setup-table-${index}-number`}
                  label="Table number"
                  inputMode="numeric"
                  required
                  maxLength={4}
                  value={row.number}
                  error={errors[`table-${index}-number`]}
                  onChange={(event) => change(index, "number", event.target.value)}
                />
                <OwnerField
                  id={`setup-table-${index}-seats`}
                  label="Capacity"
                  hint="Guests seated"
                  inputMode="numeric"
                  required
                  maxLength={3}
                  value={row.seats}
                  error={errors[`table-${index}-seats`]}
                  onChange={(event) => change(index, "seats", event.target.value)}
                />
                <Button
                  type="button"
                  disabled={disabled}
                  aria-label={`Remove table ${row.number || index + 1}`}
                  onClick={() => onChange(rows.filter((entry) => entry.id !== row.id))}
                  variant={"ghost"}
                  size={"icon"}
                >
                  <Icon name="delete" aria-hidden="true" />
                </Button>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <div className="grid justify-items-start gap-4 rounded-md border border-dashed border-border p-6 sm:p-8">
          <Icon name="table_restaurant" aria-hidden="true" className="size-8 text-primary" />
          <h2 className="text-title-large font-bold">Start with your first table</h2>
          <p className="max-w-prose text-body-medium text-muted-foreground">
            Add only the tables you use. If you serve from a counter, stall or takeaway window, you
            can continue without tables.
          </p>
        </div>
      )}
      <Button
        type="button"
        disabled={disabled || rows.length >= 100}
        onClick={add}
        variant={"outline"}
      >
        <Icon name="add" aria-hidden="true" />
        Add a table
      </Button>
      {errors.tables && (
        <p role="alert" className="text-body-medium text-on-error-container">
          {errors.tables}
        </p>
      )}
    </div>
  );
}

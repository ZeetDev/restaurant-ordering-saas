"use client";

import { useRef } from "react";

import { Button } from "@workspace/ui/components/m3e/button";
import { Checkbox } from "@workspace/ui/components/m3e/checkbox";
import { Field, FieldError } from "@workspace/ui/components/m3e/field";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Input } from "@workspace/ui/components/m3e/input";
import { Typography } from "@workspace/ui/components/m3e/typography";

import {
  availableBusinessTableNumbers,
  type BusinessTableDraft,
  duplicateBusinessTableNumbers,
} from "@/lib/business-setup";
import type { TableListGroup } from "@/lib/manual-table-list";

import { type ChangeTableList, ManualTableList, type TableSelection } from "./manual-table-list";
import { SetupValue } from "./owner-setup-fields";

const tableFields = [
  {
    key: "number",
    label: "Table number",
    icon: "table_restaurant",
    placeholder: "12",
    maxLength: 4,
  },
  { key: "seats", label: "Capacity", icon: "group", placeholder: "4", maxLength: 3 },
] as const;

export function BusinessTableEditor({
  rows,
  onChange,
  errors,
  disabled,
  onBulkChange,
  viewRevision,
  onFixNumbers,
  onPreviewQr,
}: {
  rows: BusinessTableDraft[];
  onChange: (rows: BusinessTableDraft[]) => void;
  errors: Record<string, string>;
  disabled: boolean;
  onBulkChange?: ChangeTableList;
  viewRevision?: number;
  onFixNumbers?: () => void;
  onPreviewQr?: (row: BusinessTableDraft, trigger: HTMLButtonElement) => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  function add() {
    const [number] = availableBusinessTableNumbers(rows, 1);
    onChange([...rows, { id: crypto.randomUUID(), number: number!, seats: "2" }]);
  }
  function change(index: number, key: "number" | "seats", value: string) {
    onChange(rows.map((row, i) => (i === index ? { ...row, [key]: value } : row)));
  }
  const header = (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <Typography as="h2" variant="S1" ref={heading} tabIndex={-1}>
          Your tables
        </Typography>
        <Typography variant="Caption" tone="muted" role="status" className="mt-1">
          <SetupValue value={rows.length} /> {rows.length === 1 ? "table" : "tables"} ·{" "}
          <SetupValue
            value={rows.reduce(
              (sum, row) => sum + (/^\d+$/.test(row.seats) ? Number(row.seats) : 0),
              0,
            )}
          />{" "}
          total seats
        </Typography>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {onFixNumbers && duplicateBusinessTableNumbers(rows).size > 0 && (
          <Button
            type="button"
            disabled={disabled}
            variant="tonal"
            onClick={() => {
              onFixNumbers();
              heading.current?.focus({ preventScroll: true });
            }}
          >
            <Icon name="edit" aria-hidden="true" />
            Fix table numbers
          </Button>
        )}
        <Button
          type="button"
          disabled={disabled || rows.length >= 100}
          onClick={add}
          variant="outline"
        >
          <Icon name="add" aria-hidden="true" />
          Add a table
        </Button>
      </div>
    </div>
  );

  function renderRows(
    groups: TableListGroup[],
    selection?: TableSelection,
    onEditing?: (row: BusinessTableDraft | null) => void,
  ) {
    return groups.map(({ label, entries }) => {
      const ids = entries.map(({ row }) => row.id);
      const checkedCount = selection ? ids.filter((id) => selection.ids.has(id)).length : 0;
      return (
        <div
          key={label ?? "tables"}
          className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] gap-x-2 sm:gap-x-4"
        >
          {label && (
            <div className="col-span-full mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-surface-container px-3 py-2">
              <Typography as="h3" variant="S3">
                {label}
              </Typography>
              <div className="flex items-center gap-3 text-label-medium text-on-surface-variant">
                <Typography as="span" variant="B2">
                  <SetupValue value={entries.length} /> {entries.length === 1 ? "table" : "tables"}
                </Typography>
                {selection && (
                  <Checkbox
                    aria-label={`Select tables in ${label}`}
                    checked={checkedCount === entries.length}
                    indeterminate={checkedCount > 0 && checkedCount < entries.length}
                    disabled={disabled}
                    onCheckedChange={(next) => selection.onChange(ids, next)}
                  />
                )}
              </div>
            </div>
          )}
          <Typography
            as="div"
            variant="Caption"
            tone="muted"
            aria-hidden="true"
            className="col-span-full grid grid-cols-subgrid items-end pb-2"
          >
            {tableFields.map(({ key, label }) => (
              <Typography as="span" variant="B2" key={key}>
                {label}
              </Typography>
            ))}
          </Typography>
          <ul
            role="list"
            className="col-span-full grid grid-cols-subgrid divide-y divide-outline-variant border-y border-outline-variant"
          >
            {entries.map(({ row, index }) => (
              <li
                key={row.id}
                data-selected={selection?.ids.has(row.id) || undefined}
                className="col-span-full grid min-w-0 grid-cols-subgrid items-start py-2.5 data-selected:bg-secondary-container/30"
              >
                {tableFields.map(({ key, label, icon, placeholder, maxLength }) => {
                  const field = `table-${index}-${key}`;
                  const id = `setup-${field}`;
                  const error = errors[field];
                  return (
                    <Field key={key} className="min-w-0" data-invalid={!!error}>
                      <Input
                        id={id}
                        aria-label={`${label}, row ${index + 1}`}
                        aria-invalid={!!error}
                        aria-describedby={error ? `${id}-error` : undefined}
                        placeholder={placeholder}
                        leftIcon={<Icon name={icon} />}
                        inputMode="numeric"
                        required
                        disabled={disabled}
                        maxLength={maxLength}
                        value={row[key]}
                        onFocus={() => onEditing?.(row)}
                        onBlur={() => onEditing?.(null)}
                        onChange={(event) => change(index, key, event.currentTarget.value)}
                      />
                      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
                    </Field>
                  );
                })}
                {selection ? (
                  <div className="mt-2 grid min-h-10 place-items-center px-3">
                    <Checkbox
                      checked={selection.ids.has(row.id)}
                      aria-label={
                        row.number
                          ? `Select table ${row.number}, row ${index + 1}`
                          : `Select row ${index + 1}`
                      }
                      disabled={disabled}
                      onCheckedChange={(next) => selection.onChange([row.id], next)}
                    />
                  </div>
                ) : (
                  <div className="mt-2 flex items-center gap-1">
                    {onPreviewQr && (
                      <Button
                        type="button"
                        size="icon"
                        variant="tonal"
                        disabled={disabled}
                        aria-haspopup="dialog"
                        aria-label={
                          row.number
                            ? `QR code for table ${row.number}`
                            : `QR code for row ${index + 1}`
                        }
                        onClick={(event) => onPreviewQr(row, event.currentTarget)}
                      >
                        <Icon name="qr_code" aria-hidden="true" />
                      </Button>
                    )}
                    <Button
                      type="button"
                      disabled={disabled}
                      aria-label={
                        row.number ? `Remove table ${row.number}` : `Remove row ${index + 1}`
                      }
                      onClick={() => onChange(rows.filter((entry) => entry.id !== row.id))}
                      variant={onPreviewQr ? "tonal" : "ghost"}
                      size="icon"
                    >
                      <Icon name="delete" size={onPreviewQr ? 26 : undefined} aria-hidden="true" />
                    </Button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      );
    });
  }

  return (
    <section aria-label="Your tables" className="grid gap-4">
      {header}
      {onBulkChange ? (
        <ManualTableList
          key={viewRevision}
          rows={rows}
          disabled={disabled}
          onBulkChange={onBulkChange}
          focusAfterEdit={heading}
          renderRows={renderRows}
        />
      ) : rows.length > 0 ? (
        renderRows([{ entries: rows.map((row, index) => ({ row, index })) }])
      ) : null}
      {rows.length === 0 && (
        <Typography variant="B2" tone="muted" className="rounded-xl bg-surface-container-low p-4">
          No tables yet.
        </Typography>
      )}
      {errors.tables && (
        <Typography variant="B2" tone="error" role="alert">
          {errors.tables}
        </Typography>
      )}
    </section>
  );
}

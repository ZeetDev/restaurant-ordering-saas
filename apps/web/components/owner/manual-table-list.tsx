"use client";

import { type ReactNode, type RefObject, useId, useRef, useState } from "react";

import { useHaptics } from "@workspace/ui/behavior/haptics";
import { Button } from "@workspace/ui/components/m3e/button";
import { Checkbox } from "@workspace/ui/components/m3e/checkbox";
import { FilterChip } from "@workspace/ui/components/m3e/chip";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/m3e/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@workspace/ui/components/m3e/dropdown-menu";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Input } from "@workspace/ui/components/m3e/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/m3e/select";
import { Typography } from "@workspace/ui/components/m3e/typography";

import { type BusinessTableDraft, parseBusinessTableCapacity } from "@/lib/business-setup";
import {
  tableCapacityLabel,
  type TableListGroup,
  tableListGroups,
  tableListResults,
  type TableSort,
  tableSortOptions,
} from "@/lib/manual-table-list";

import { authSnackbar } from "@/components/auth/auth-snackbar";

import { OwnerField, SetupValue } from "./owner-setup-fields";

export type TableSelection = {
  ids: ReadonlySet<string>;
  onChange: (ids: string[], selected: boolean) => void;
};

export type ChangeTableList = (
  change: (rows: BusinessTableDraft[]) => BusinessTableDraft[],
) => void;

export function ManualTableList({
  rows,
  disabled,
  onBulkChange,
  focusAfterEdit,
  renderRows,
}: {
  rows: BusinessTableDraft[];
  disabled: boolean;
  onBulkChange: ChangeTableList;
  focusAfterEdit: RefObject<HTMLElement | null>;
  renderRows: (
    groups: TableListGroup[],
    selection: TableSelection | undefined,
    onEditing: (row: BusinessTableDraft | null) => void,
  ) => ReactNode;
}) {
  const [query, setQuery] = useState("");
  const [capacity, setCapacity] = useState<number | null>(null);
  const [needsAttention, setNeedsAttention] = useState(false);
  const [sort, setSort] = useState<TableSort>("added");
  const [grouped, setGrouped] = useState(false);
  const [editingRow, setEditingRow] = useState<BusinessTableDraft | null>(null);
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [pending, setPending] = useState<{
    action: "capacity" | "remove";
    ids: Set<string>;
  } | null>(null);
  const [seats, setSeats] = useState("");
  const [seatError, setSeatError] = useState("");
  const formId = useId();
  const bulkTrigger = useRef<HTMLButtonElement>(null);
  const { feedback } = useHaptics();

  const capacities = new Set(rows.map((row) => parseBusinessTableCapacity(row.seats)));
  capacities.add(capacity);
  const capacityOptions = [...capacities].filter((value) => value !== null).sort((a, b) => a - b);
  // Keep the focused row in place while its number or capacity is being edited.
  const displayedRows = editingRow
    ? rows.map((row) => (row.id === editingRow.id ? editingRow : row))
    : rows;
  const visibleRows = tableListResults(displayedRows, { query, capacity, needsAttention, sort });
  const groups = grouped
    ? tableListGroups(visibleRows, sort === "capacity-desc")
    : [{ entries: visibleRows }];
  const currentGroups = groups.map((group) => ({
    ...group,
    entries: group.entries.map(({ index }) => ({ row: rows[index]!, index })),
  }));
  const visibleIds = visibleRows.map(({ row }) => row.id);
  const checked = new Set(visibleIds.filter((id) => selected.has(id)));
  const filtered = !!query.trim() || capacity !== null || needsAttention;
  const pendingCount = pending ? rows.filter(({ id }) => pending.ids.has(id)).length : 0;

  function select(ids: string[], next: boolean) {
    setSelected((previous) => {
      const result = new Set(previous);
      for (const id of ids) {
        if (next) result.add(id);
        else result.delete(id);
      }
      return result;
    });
    feedback("selection");
  }

  function openAction(action: "capacity" | "remove") {
    if (!checked.size) return;
    setSeats("");
    setSeatError("");
    setPending({ action, ids: checked });
    feedback("tap");
  }

  function applyAction() {
    if (!pending || !pendingCount || disabled) return;
    const { action, ids } = pending;
    const next = parseBusinessTableCapacity(seats);
    if (action === "capacity" && next === null) {
      setSeatError("Use a capacity from 1–100 guests.");
      feedback("error");
      return;
    }
    onBulkChange((current) =>
      action === "remove"
        ? current.filter(({ id }) => !ids.has(id))
        : current.map((row) => (ids.has(row.id) ? { ...row, seats: String(next) } : row)),
    );
    setPending(null);
    setSelecting(false);
    setSelected(new Set());
    feedback("success");
    authSnackbar(
      action === "remove" ? "Selected tables removed." : "Table capacities updated.",
      "success",
    );
  }

  return (
    <>
      {rows.length > 0 && (
        <>
          <div className="grid gap-3" role="group" aria-label="Table display controls">
            <Input
              type="search"
              aria-label="Search tables by number"
              placeholder="Search table numbers"
              leftIcon={<Icon name="search" />}
              disabled={disabled}
              value={query}
              onChange={(event) => {
                setQuery(event.currentTarget.value);
                setSelected(new Set());
              }}
            />
            <div className="grid gap-2 sm:grid-cols-2">
              <Select
                value={capacity === null ? "all" : String(capacity)}
                disabled={disabled}
                onValueChange={(next) => {
                  if (!next) return;
                  setCapacity(next === "all" ? null : Number(next));
                  setSelected(new Set());
                  feedback("selection");
                }}
              >
                <SelectTrigger
                  className="w-full"
                  size="sm"
                  aria-label="Filter by capacity"
                  leadingIcon={<Icon name="group" />}
                >
                  <SelectValue placeholder="Choose a capacity">
                    {capacity === null ? "All capacities" : tableCapacityLabel(capacity)}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All capacities</SelectItem>
                  {capacityOptions.map((option) => (
                    <SelectItem key={option} value={String(option)}>
                      {tableCapacityLabel(option)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select
                value={sort}
                disabled={disabled}
                onValueChange={(next) => {
                  if (!next) return;
                  setSort(next);
                  feedback("selection");
                }}
              >
                <SelectTrigger
                  className="w-full"
                  size="sm"
                  aria-label="Sort tables"
                  leadingIcon={<Icon name="sort" />}
                >
                  <SelectValue placeholder="Choose a sort order">
                    {tableSortOptions.find(({ value }) => value === sort)?.label}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {tableSortOptions.map(({ value, label }) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <FilterChip
                icon="grid_view"
                pressed={grouped}
                disabled={disabled}
                onPressedChange={(next) => {
                  setGrouped(next);
                  feedback("selection");
                }}
              >
                Group by capacity
              </FilterChip>
              <FilterChip
                icon="error"
                pressed={needsAttention}
                disabled={disabled}
                onPressedChange={(next) => {
                  setNeedsAttention(next);
                  setSelected(new Set());
                  feedback("selection");
                }}
              >
                Needs attention
              </FilterChip>
              {filtered && (
                <Button
                  type="button"
                  variant="text"
                  disabled={disabled}
                  onClick={() => {
                    setQuery("");
                    setCapacity(null);
                    setNeedsAttention(false);
                    setSelected(new Set());
                    feedback("selection");
                  }}
                >
                  Clear filters
                </Button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            {filtered && (
              <Typography variant="Caption" tone="muted" role="status">
                <SetupValue value={visibleRows.length} /> of <SetupValue value={rows.length} />{" "}
                shown
              </Typography>
            )}
            {(visibleRows.length > 0 || selecting) && (
              <Button
                type="button"
                variant="outlined"
                className="ms-auto"
                disabled={disabled}
                onClick={() => {
                  setSelecting(!selecting);
                  setSelected(new Set());
                  feedback("selection");
                }}
              >
                {selecting ? "Done selecting" : "Select tables"}
              </Button>
            )}
          </div>

          {selecting && visibleRows.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-surface-container px-4 py-2">
              <Typography as="label" variant="B2" className="inline-flex items-center gap-3">
                <Checkbox
                  checked={checked.size === visibleRows.length}
                  indeterminate={checked.size > 0 && checked.size < visibleRows.length}
                  disabled={disabled}
                  onCheckedChange={(next) => select(visibleIds, next)}
                />
                Select all shown
              </Typography>
              <div className="flex flex-wrap items-center gap-2">
                <Typography as="span" variant="S3" tone="muted" role="status">
                  <SetupValue value={checked.size} /> selected
                </Typography>
                <DropdownMenu>
                  <DropdownMenuTrigger
                    disabled={!checked.size || disabled}
                    render={<Button ref={bulkTrigger} type="button" variant="tonal" />}
                  >
                    Bulk actions
                    <Icon name="arrow_drop_down" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => openAction("capacity")}>
                      <Icon name="group" />
                      Change capacity
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem variant="destructive" onClick={() => openAction("remove")}>
                      <Icon name="delete" />
                      Remove selected
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          )}

          {visibleRows.length ? (
            renderRows(
              currentGroups,
              selecting ? { ids: checked, onChange: select } : undefined,
              setEditingRow,
            )
          ) : (
            <Typography
              variant="B2"
              tone="muted"
              className="rounded-xl bg-surface-container-low p-4"
            >
              No matching tables.
            </Typography>
          )}
        </>
      )}

      <Dialog
        open={!!pending}
        onOpenChange={(open) => {
          if (!open) setPending(null);
        }}
      >
        <DialogContent finalFocus={() => bulkTrigger.current ?? focusAfterEdit.current}>
          <DialogHeader>
            <DialogTitle>
              {pending?.action === "capacity" ? "Change table capacity" : "Remove selected tables?"}
            </DialogTitle>
            <DialogDescription>
              {pending?.action === "capacity"
                ? "Set the seats per table for your selection."
                : "Remove these tables from your setup."}{" "}
              <SetupValue value={pendingCount} /> {pendingCount === 1 ? "table" : "tables"}{" "}
              selected.
            </DialogDescription>
          </DialogHeader>
          {pending?.action === "capacity" && (
            <form
              id={formId}
              onSubmit={(event) => {
                event.preventDefault();
                applyAction();
              }}
            >
              <OwnerField
                id={`${formId}-seats`}
                label="Seats per table"
                placeholder="4"
                leftIcon={<Icon name="group" />}
                inputMode="numeric"
                maxLength={3}
                value={seats}
                error={seatError}
                onChange={(event) => {
                  setSeats(event.currentTarget.value);
                  setSeatError("");
                }}
              />
            </form>
          )}
          <DialogFooter>
            <DialogClose render={<Button variant="text" />}>Cancel</DialogClose>
            {pending?.action === "capacity" ? (
              <Button type="submit" form={formId} disabled={!pendingCount}>
                Update capacity
              </Button>
            ) : (
              <Button variant="destructive" onClick={applyAction} disabled={!pendingCount}>
                Remove tables
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

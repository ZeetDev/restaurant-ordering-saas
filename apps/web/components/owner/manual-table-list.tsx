"use client";

import { type ReactNode, type RefObject, useId, useRef, useState } from "react";

import { useHaptics } from "@workspace/ui/behavior/haptics";
import {
  type AppliedFilter,
  AppliedFilterChips,
} from "@workspace/ui/components/m3e/applied-filter-chips";
import { BulkActionBar } from "@workspace/ui/components/m3e/bulk-action-bar";
import { BulkSelectionBar } from "@workspace/ui/components/m3e/bulk-selection-bar";
import { Button } from "@workspace/ui/components/m3e/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/m3e/dialog";
import { GroupByControl } from "@workspace/ui/components/m3e/group-by-control";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { ListSearchBar } from "@workspace/ui/components/m3e/list-search-bar";
import { NoResultsState } from "@workspace/ui/components/m3e/no-results-state";
import { QuickFilterChips } from "@workspace/ui/components/m3e/quick-filter-chips";
import { RecordActionsMenu } from "@workspace/ui/components/m3e/record-actions-menu";
import { ResultsCount } from "@workspace/ui/components/m3e/results-count";
import { SingleSelectFilter } from "@workspace/ui/components/m3e/single-select-filter";
import { SortControl } from "@workspace/ui/components/m3e/sort-control";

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
  const searchInput = useRef<HTMLInputElement>(null);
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

  function resetFilters() {
    setQuery("");
    setCapacity(null);
    setNeedsAttention(false);
    setSelected(new Set());
    feedback("selection");
  }

  const appliedFilters: AppliedFilter[] = [];
  if (query.trim())
    appliedFilters.push({
      id: "search",
      label: `Search: ${query.trim()}`,
      onRemove: () => {
        setQuery("");
        setSelected(new Set());
      },
    });
  if (capacity !== null)
    appliedFilters.push({
      id: "capacity",
      label: tableCapacityLabel(capacity),
      onRemove: () => {
        setCapacity(null);
        setSelected(new Set());
      },
    });
  if (needsAttention)
    appliedFilters.push({
      id: "attention",
      label: "Needs attention",
      onRemove: () => {
        setNeedsAttention(false);
        setSelected(new Set());
      },
    });

  return (
    <>
      {rows.length > 0 && (
        <>
          <div className="grid gap-3" role="group" aria-label="Table display controls">
            <ListSearchBar
              ref={searchInput}
              label="Search tables by number"
              placeholder="12"
              disabled={disabled}
              value={query}
              onValueChange={(next) => {
                setQuery(next);
                setSelected(new Set());
              }}
            />
            <div className="flex flex-wrap items-center gap-3">
              <SingleSelectFilter
                label="Filter by capacity"
                icon="group"
                placeholder="Choose a capacity"
                disabled={disabled}
                value={capacity === null ? "all" : String(capacity)}
                options={[
                  { value: "all", label: "All capacities" },
                  ...capacityOptions.map((option) => ({
                    value: String(option),
                    label: tableCapacityLabel(option),
                  })),
                ]}
                onValueChange={(next) => {
                  setCapacity(next === "all" ? null : Number(next));
                  setSelected(new Set());
                }}
              />
              <SortControl
                label="Sort tables"
                disabled={disabled}
                value={sort}
                options={tableSortOptions}
                onValueChange={setSort}
              />
              <GroupByControl
                disabled={disabled}
                value={grouped ? "capacity" : "none"}
                options={[
                  { value: "none", label: "None" },
                  { value: "capacity", label: "Capacity" },
                ]}
                onValueChange={(next) => setGrouped(next === "capacity")}
              />
              <QuickFilterChips
                label="Table quick filters"
                options={[
                  { value: "attention", label: "Needs attention", icon: "error", disabled },
                ]}
                value={needsAttention ? ["attention"] : []}
                onValueChange={(next) => {
                  setNeedsAttention(next.includes("attention"));
                  setSelected(new Set());
                }}
              />
            </div>
            <AppliedFilterChips
              filters={appliedFilters}
              fallbackFocus={searchInput}
              disabled={disabled}
            />
            {filtered && visibleRows.length > 0 && (
              <div>
                <Button variant="text" disabled={disabled} onClick={resetFilters}>
                  Clear filters
                </Button>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <ResultsCount total={visibleRows.length} singular="table" plural="tables" />
            {(visibleRows.length > 0 || selecting) && (
              <Button
                type="button"
                variant="outlined"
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
            <BulkSelectionBar
              label="Select all shown"
              showCount={false}
              disabled={disabled}
              selectedCount={checked.size}
              totalCount={visibleRows.length}
              onSelectAll={(next) => select(visibleIds, next)}
            />
          )}

          {visibleRows.length ? (
            renderRows(
              currentGroups,
              selecting ? { ids: checked, onChange: select } : undefined,
              setEditingRow,
            )
          ) : (
            <NoResultsState
              title="No matching tables"
              description="Try a different table number or clear your filters."
              action={
                <Button
                  variant="outlined"
                  disabled={disabled}
                  onClick={() => {
                    searchInput.current?.focus();
                    resetFilters();
                  }}
                >
                  Clear filters
                </Button>
              }
            />
          )}
        </>
      )}

      <BulkActionBar
        selectedCount={disabled || !selecting ? 0 : checked.size}
        onClearSelection={() => {
          searchInput.current?.focus();
          setSelected(new Set());
        }}
      >
        <RecordActionsMenu
          ref={bulkTrigger}
          label="Table bulk actions"
          finalFocus={() => bulkTrigger.current ?? searchInput.current ?? focusAfterEdit.current}
          trigger={
            <Button type="button" variant="text">
              Bulk actions <Icon name="arrow_drop_down" />
            </Button>
          }
          actions={[
            { label: "Change capacity", icon: "group", onSelect: () => openAction("capacity") },
            {
              label: "Remove selected",
              icon: "delete",
              destructive: true,
              onSelect: () => openAction("remove"),
            },
          ]}
        />
      </BulkActionBar>

      <Dialog
        open={!!pending}
        onOpenChange={(open) => {
          if (!open) setPending(null);
        }}
      >
        <DialogContent
          finalFocus={() => bulkTrigger.current ?? searchInput.current ?? focusAfterEdit.current}
        >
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

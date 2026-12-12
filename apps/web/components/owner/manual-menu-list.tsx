"use client";

import { useRef, useState } from "react";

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
import { RecordActionsMenu } from "@workspace/ui/components/m3e/record-actions-menu";
import { ResultsCount } from "@workspace/ui/components/m3e/results-count";
import { SingleSelectFilter } from "@workspace/ui/components/m3e/single-select-filter";
import { SortControl } from "@workspace/ui/components/m3e/sort-control";
import { Typography } from "@workspace/ui/components/m3e/typography";

import type { BusinessMenuItem } from "@/lib/business-setup";
import {
  editManualMenuItems,
  manualMenuCategories,
  type ManualMenuEdit,
  manualMenuGroups,
  manualMenuResults,
  type ManualMenuSort,
  manualMenuSortOptions,
  type ManualMenuStatus,
  manualMenuStatusOptions,
  reorderManualMenu,
} from "@/lib/manual-menu-list";
import type { ManualSetup } from "@/lib/manual-setup-preview";

import { authSnackbar } from "@/components/auth/auth-snackbar";

import { ManualMenuListRows } from "./manual-menu-list-rows";

export function ManualMenuList({
  value,
  currency,
  update,
  onEdit,
  onRemove,
}: {
  value: ManualSetup;
  currency: string;
  update: (change: (current: ManualSetup) => ManualSetup) => void;
  onEdit: (item: BusinessMenuItem) => void;
  onRemove: (ids: string[]) => void;
}) {
  const searchInput = useRef<HTMLInputElement>(null);
  const bulkTrigger = useRef<HTMLButtonElement>(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const [status, setStatus] = useState<ManualMenuStatus>("all");
  const [sort, setSort] = useState<ManualMenuSort>("menu");
  const [grouped, setGrouped] = useState(false);
  const [selection, setSelection] = useState<ReadonlySet<string>>(new Set());
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [destination, setDestination] = useState<string | null>(null);
  const { feedback } = useHaptics();

  const categories = manualMenuCategories(value);
  const activeCategory = category && categories.includes(category) ? category : null;
  const visible = manualMenuResults(value.menu, { query, category: activeCategory, status, sort });
  const visibleIds = visible.map(({ id }) => id);
  const checked = new Set(visibleIds.filter((id) => selection.has(id)));
  const filtered = !!(query.trim() || activeCategory || status !== "all");
  const groups = grouped
    ? manualMenuGroups(visible, value.menuCategoryOrder)
    : ([[undefined, visible]] as const);

  function select(ids: string[], next: boolean) {
    setSelection((previous) => {
      const nextSelection = new Set(previous);
      for (const id of ids) {
        if (next) nextSelection.add(id);
        else nextSelection.delete(id);
      }
      return nextSelection;
    });
    feedback("selection");
  }

  function applyEdit(edit: ManualMenuEdit, message: string) {
    if (!checked.size) return;
    update((current) => editManualMenuItems(current, checked, edit));
    setSelection(new Set());
    feedback("success");
    authSnackbar(message, "success");
  }

  function resetFilters() {
    setQuery("");
    setCategory(null);
    setStatus("all");
    setSelection(new Set());
    feedback("selection");
  }

  const appliedFilters: AppliedFilter[] = [];
  if (query.trim())
    appliedFilters.push({
      id: "search",
      label: `Search: ${query.trim()}`,
      onRemove: () => {
        setQuery("");
        setSelection(new Set());
      },
    });
  if (activeCategory)
    appliedFilters.push({
      id: "category",
      label: activeCategory,
      onRemove: () => {
        setCategory(null);
        setSelection(new Set());
      },
    });
  if (status !== "all")
    appliedFilters.push({
      id: "status",
      label: manualMenuStatusOptions.find((option) => option.value === status)!.label,
      onRemove: () => {
        setStatus("all");
        setSelection(new Set());
      },
    });

  return (
    <div className="space-y-4">
      <div className="grid gap-3" role="group" aria-label="Menu display controls">
        <ListSearchBar
          ref={searchInput}
          label="Search menu items"
          placeholder="Paneer, starters or vegan"
          value={query}
          onValueChange={(next) => {
            setQuery(next);
            setSelection(new Set());
          }}
        />
        <div className="flex flex-wrap items-center gap-3">
          <SingleSelectFilter
            label="Filter by category"
            icon="grid_view"
            placeholder="Choose a category"
            value={activeCategory ? `category:${activeCategory}` : "all"}
            options={[
              { value: "all", label: "All categories" },
              ...categories.map((name) => ({ value: `category:${name}`, label: name })),
            ]}
            onValueChange={(next) => {
              setCategory(next === "all" ? null : next.slice("category:".length));
              setSelection(new Set());
            }}
          />
          <SingleSelectFilter
            label="Filter by status"
            icon="visibility"
            placeholder="Choose a status"
            value={status}
            options={manualMenuStatusOptions}
            onValueChange={(next) => {
              setStatus(next);
              setSelection(new Set());
            }}
          />
          <SortControl
            label="Sort menu items"
            value={sort}
            options={manualMenuSortOptions}
            onValueChange={setSort}
          />
          <GroupByControl
            value={grouped ? "category" : "none"}
            options={[
              { value: "none", label: "None" },
              { value: "category", label: "Category" },
            ]}
            onValueChange={(next) => setGrouped(next === "category")}
          />
        </div>
        <AppliedFilterChips filters={appliedFilters} fallbackFocus={searchInput} />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <ResultsCount total={visible.length} singular="item" plural="items" />
          {filtered && visible.length > 0 && (
            <Button variant="text" onClick={resetFilters}>
              Clear filters
            </Button>
          )}
        </div>
      </div>

      {visible.length === 0 ? (
        <NoResultsState
          title="No matching items"
          description="Try a different search or clear your filters."
          action={
            <Button
              variant="outlined"
              onClick={() => {
                searchInput.current?.focus();
                resetFilters();
              }}
            >
              Clear filters
            </Button>
          }
        />
      ) : (
        <>
          <BulkSelectionBar
            label="Select all shown"
            showCount={false}
            selectedCount={checked.size}
            totalCount={visible.length}
            onSelectAll={(next) => select(visibleIds, next)}
          >
            <Typography variant="Caption" tone="muted">
              {sort !== "menu"
                ? "Choose Menu order to rearrange items."
                : grouped
                  ? "Drag within a category to reorder."
                  : "Drag rows to set the menu order."}
            </Typography>
          </BulkSelectionBar>

          {groups.map(([name, items]) => (
            <ManualMenuListRows
              key={name ? `category:${name}` : "all"}
              category={name}
              items={items}
              currency={currency}
              checked={checked}
              canReorder={sort === "menu"}
              onSelect={select}
              onSelectionChange={(id, next) => select([id], next)}
              onEdit={onEdit}
              onRemove={(item) => onRemove([item.id])}
              onReorder={(ids) =>
                update((current) => ({ ...current, menu: reorderManualMenu(current.menu, ids) }))
              }
            />
          ))}
        </>
      )}

      <BulkActionBar
        selectedCount={checked.size}
        onClearSelection={() => {
          searchInput.current?.focus();
          setSelection(new Set());
        }}
      >
        <RecordActionsMenu
          ref={bulkTrigger}
          label="Menu bulk actions"
          finalFocus={() => bulkTrigger.current ?? searchInput.current}
          trigger={
            <Button type="button" variant="text">
              Bulk actions <Icon name="arrow_drop_down" />
            </Button>
          }
          actions={[
            {
              label: "Mark available",
              icon: "check_circle",
              onSelect: () => {
                searchInput.current?.focus();
                applyEdit({ available: true }, "Selected items marked available.");
              },
            },
            {
              label: "Mark sold out",
              icon: "inventory_2",
              onSelect: () => {
                searchInput.current?.focus();
                applyEdit({ available: false }, "Selected items marked sold out.");
              },
            },
            {
              label: "Show to guests",
              icon: "visibility",
              onSelect: () => {
                searchInput.current?.focus();
                applyEdit({ visible: true }, "Selected items shown to guests.");
              },
            },
            {
              label: "Hide from guests",
              icon: "visibility_off",
              onSelect: () => {
                searchInput.current?.focus();
                applyEdit({ visible: false }, "Selected items hidden from guests.");
              },
            },
            {
              label: "Change category",
              icon: "grid_view",
              onSelect: () => {
                setDestination(null);
                setCategoryOpen(true);
              },
            },
            {
              label: "Remove selected",
              icon: "delete",
              destructive: true,
              onSelect: () => onRemove([...checked]),
            },
          ]}
        />
      </BulkActionBar>

      <Dialog open={categoryOpen} onOpenChange={setCategoryOpen}>
        <DialogContent finalFocus={() => bulkTrigger.current ?? searchInput.current}>
          <DialogHeader>
            <DialogTitle>Change primary category</DialogTitle>
            <DialogDescription>Move the selected items to an existing category.</DialogDescription>
          </DialogHeader>
          <SingleSelectFilter
            label="Destination category"
            icon="grid_view"
            placeholder="Choose a destination category"
            value={destination}
            options={categories.map((name) => ({ value: name, label: name }))}
            onValueChange={setDestination}
          />
          <DialogFooter>
            <DialogClose render={<Button variant="text" />}>Cancel</DialogClose>
            <Button
              disabled={!destination || !checked.size}
              onClick={() => {
                if (!destination || !categories.includes(destination)) return;
                applyEdit({ category: destination }, "Selected items moved to the new category.");
                setCategoryOpen(false);
              }}
            >
              Move items
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

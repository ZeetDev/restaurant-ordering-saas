"use client";

import { useState } from "react";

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
import { SetupValue } from "./owner-setup-fields";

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

  return (
    <div className="space-y-4">
      <div className="grid gap-3" role="group" aria-label="Menu display controls">
        <Input
          type="search"
          aria-label="Search menu items"
          placeholder="Search names, categories or tags"
          leftIcon={<Icon name="search" />}
          value={query}
          onChange={(event) => {
            setQuery(event.currentTarget.value);
            setSelection(new Set());
          }}
        />
        <div className="grid gap-2 sm:grid-cols-3">
          <Select
            value={activeCategory ? `category:${activeCategory}` : "all"}
            onValueChange={(next) => {
              if (!next) return;
              setCategory(next === "all" ? null : next.slice("category:".length));
              setSelection(new Set());
              feedback("selection");
            }}
          >
            <SelectTrigger
              className="w-full"
              size="sm"
              aria-label="Filter by category"
              leadingIcon={<Icon name="grid_view" />}
            >
              <SelectValue placeholder="Choose a category">
                {activeCategory ?? "All categories"}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              {categories.map((name) => (
                <SelectItem key={name} value={`category:${name}`}>
                  {name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={status}
            onValueChange={(next) => {
              if (!next) return;
              setStatus(next);
              setSelection(new Set());
              feedback("selection");
            }}
          >
            <SelectTrigger
              className="w-full"
              size="sm"
              aria-label="Filter by status"
              leadingIcon={<Icon name="visibility" />}
            >
              <SelectValue placeholder="Choose a status">
                {manualMenuStatusOptions.find((option) => option.value === status)?.label}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {manualMenuStatusOptions.map(({ value: option, label }) => (
                <SelectItem key={option} value={option}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={sort}
            onValueChange={(next) => {
              if (!next) return;
              setSort(next);
              feedback("selection");
            }}
          >
            <SelectTrigger
              className="w-full"
              size="sm"
              aria-label="Sort menu items"
              leadingIcon={<Icon name="sort" />}
            >
              <SelectValue placeholder="Choose a sort order">
                {manualMenuSortOptions.find((option) => option.value === sort)?.label}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {manualMenuSortOptions.map(({ value: option, label }) => (
                <SelectItem key={option} value={option}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <FilterChip
              size="md"
              icon="grid_view"
              pressed={grouped}
              onPressedChange={(next) => {
                setGrouped(next);
                feedback("selection");
              }}
            >
              Group by category
            </FilterChip>
            {filtered && (
              <Button variant="text" onClick={resetFilters}>
                Clear filters
              </Button>
            )}
          </div>
          {filtered && (
            <Typography variant="Caption" tone="muted" role="status">
              <SetupValue value={visible.length} /> of <SetupValue value={value.menu.length} />{" "}
              shown
            </Typography>
          )}
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="rounded-xl bg-surface-container-low p-5">
          <Typography as="h3" variant="S2">
            No matching items
          </Typography>
          <Typography variant="B2" tone="muted" className="mt-1">
            Try a different search or clear your filters.
          </Typography>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-surface-container px-3 py-2">
            <Typography as="label" variant="B2" className="inline-flex min-w-0 items-center gap-2">
              <Checkbox
                checked={checked.size === visible.length}
                indeterminate={checked.size > 0 && checked.size < visible.length}
                onCheckedChange={(next) => select(visibleIds, next)}
              />
              Select all shown
            </Typography>
            {checked.size > 0 ? (
              <div className="flex flex-wrap items-center gap-2">
                <Typography as="span" variant="S3" tone="muted" role="status">
                  <SetupValue value={checked.size} /> selected
                </Typography>
                <DropdownMenu>
                  <DropdownMenuTrigger render={<Button type="button" variant="tonal" />}>
                    Bulk actions
                    <Icon name="arrow_drop_down" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem
                      onClick={() =>
                        applyEdit({ available: true }, "Selected items marked available.")
                      }
                    >
                      Mark available
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() =>
                        applyEdit({ available: false }, "Selected items marked sold out.")
                      }
                    >
                      Mark sold out
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() =>
                        applyEdit({ visible: true }, "Selected items shown to guests.")
                      }
                    >
                      Show to guests
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() =>
                        applyEdit({ visible: false }, "Selected items hidden from guests.")
                      }
                    >
                      Hide from guests
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => {
                        setDestination(null);
                        setCategoryOpen(true);
                        feedback("tap");
                      }}
                    >
                      Change category
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem variant="destructive" onClick={() => onRemove([...checked])}>
                      Remove selected
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            ) : (
              <Typography variant="Caption" tone="muted">
                {sort !== "menu"
                  ? "Choose Menu order to rearrange items."
                  : grouped
                    ? "Drag within a category to reorder."
                    : "Drag rows to set the menu order."}
              </Typography>
            )}
          </div>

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

      <Dialog open={categoryOpen} onOpenChange={setCategoryOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Change primary category</DialogTitle>
            <DialogDescription>Move the selected items to an existing category.</DialogDescription>
          </DialogHeader>
          <Select
            value={destination}
            onValueChange={(next) => {
              setDestination(next);
              feedback("selection");
            }}
          >
            <SelectTrigger
              className="w-full"
              aria-label="Destination category"
              leadingIcon={<Icon name="grid_view" />}
            >
              <SelectValue placeholder="Choose a destination category">{destination}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {categories.map((name) => (
                <SelectItem key={name} value={name}>
                  {name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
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

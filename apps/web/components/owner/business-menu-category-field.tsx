"use client";

import { useId, useRef, useState } from "react";

import { useHaptics } from "@workspace/ui/behavior/haptics";
import { SortableList, useSortableListItem } from "@workspace/ui/behavior/sortable-list";
import { Button } from "@workspace/ui/components/m3e/button";
import {
  Combobox,
  ComboboxCollection,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxInput,
  ComboboxItem,
  ComboboxLabel,
  ComboboxList,
  ComboboxRow,
  ComboboxSeparator,
} from "@workspace/ui/components/m3e/combobox";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { InputGroupAddon } from "@workspace/ui/components/m3e/input-group";
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@workspace/ui/components/m3e/popover";
import { IconTooltip } from "@workspace/ui/components/m3e/tooltip";
import { Typography } from "@workspace/ui/components/m3e/typography";

import { type MenuCategoryChange } from "@/lib/business-setup";

import { OwnerField } from "./owner-setup-fields";

type CategoryGroup = { label: string; items: readonly string[]; custom?: boolean };
type FilteredCategoryGroup = CategoryGroup & { key: string };

function CustomCategoryRow({
  category,
  kind,
  index,
  sortingDisabled,
  onMenuOpen,
  onUpdate,
}: {
  category: string;
  kind: "category" | "service";
  index: number;
  sortingDisabled: boolean;
  onMenuOpen: (open: boolean) => void;
  onUpdate: (category: string, name: string | null) => Promise<string | undefined>;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(category);
  const [error, setError] = useState<string>();
  const [deleteError, setDeleteError] = useState<string>();
  const [saving, setSaving] = useState(false);
  const { ref, handleRef, isDragSource } = useSortableListItem(category, index);
  const id = useId();

  function toggle(next: boolean) {
    setOpen(next);
    onMenuOpen(next);
    if (next) {
      setName(category);
      setError(undefined);
      setDeleteError(undefined);
    }
  }

  async function save(next: string | null) {
    if (saving) return;
    setSaving(true);
    try {
      const issue = await onUpdate(category, next);
      if (next === null) setDeleteError(issue);
      else setError(issue);
      if (!issue) toggle(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <ComboboxRow ref={ref} data-dragging={isDragSource || undefined}>
      <div role="gridcell" onKeyDown={(event) => event.stopPropagation()}>
        <IconTooltip
          icon="drag_indicator"
          label="Drag to reorder"
          render={
            <Button
              ref={handleRef}
              type="button"
              variant="ghost"
              size="icon"
              className="touch-none"
              disabled={sortingDisabled || open}
              aria-label={`Reorder ${category}`}
              aria-describedby={`${id}-drag-help`}
            >
              <Icon name="drag_indicator" aria-hidden="true" />
            </Button>
          }
        />
        <span id={`${id}-drag-help`} className="sr-only">
          Press Space to pick up, use the arrow keys to move, and press Space to drop.
        </span>
      </div>
      <ComboboxItem value={category} className="min-w-0 flex-1">
        <span className="min-w-0 wrap-anywhere">{category}</span>
      </ComboboxItem>
      <div role="gridcell" onKeyDown={(event) => event.stopPropagation()}>
        <Popover open={open} onOpenChange={toggle}>
          <IconTooltip
            icon="edit"
            label={`Edit ${category}`}
            render={
              <PopoverTrigger
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Edit ${category}`}
                  />
                }
              >
                <Icon name="more_horiz" aria-hidden="true" />
              </PopoverTrigger>
            }
          />
          <PopoverContent side="right" align="start" onKeyDown={(event) => event.stopPropagation()}>
            <PopoverTitle>Edit {kind}</PopoverTitle>
            <OwnerField
              id={`${id}-name`}
              label={kind === "service" ? "Service name" : "Category name"}
              placeholder={kind === "service" ? "High chair" : "Lunch specials"}
              leftIcon={<Icon name={kind === "service" ? "room_service" : "grid_view"} />}
              value={name}
              maxLength={60}
              disabled={saving}
              error={error}
              onChange={(event) => {
                setName(event.target.value);
                setError(undefined);
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  void save(name);
                }
              }}
            />
            <Button type="button" variant="text" disabled={saving} onClick={() => void save(name)}>
              Save name
            </Button>
            {kind === "category" && (
              <Typography variant="Caption" tone="muted" id={`${id}-delete-help`}>
                Items with this as their main category will move to Uncategorized.
              </Typography>
            )}
            {deleteError && (
              <Typography variant="B2" tone="error" role="alert">
                {deleteError}
              </Typography>
            )}
            <Button
              type="button"
              variant="destructive"
              disabled={saving}
              aria-describedby={kind === "category" ? `${id}-delete-help` : undefined}
              onClick={() => void save(null)}
            >
              <Icon name="delete" aria-hidden="true" /> Delete {kind}
            </Button>
          </PopoverContent>
        </Popover>
      </div>
    </ComboboxRow>
  );
}

export function BusinessMenuCategoryField({
  id,
  groups,
  value,
  disabled,
  error,
  kind = "category",
  placeholder = "Find or add a category",
  leadingIcon = "grid_view",
  onSelect,
  onChange,
}: {
  id: string;
  groups: CategoryGroup[];
  value: string;
  disabled: boolean;
  error?: string;
  kind?: "category" | "service";
  placeholder?: string;
  leadingIcon?: string | null;
  onSelect: (category: string) => void;
  onChange: (change: MenuCategoryChange) => Promise<boolean>;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const menuOpen = useRef(false);
  const dragging = useRef(false);
  const { feedback } = useHaptics();
  const custom = groups.find((group) => group.custom)?.items ?? [];
  const typed = query?.trim() ?? "";
  const folded = typed.toLowerCase();
  const all = groups.flatMap((group) => group.items);
  const create = typed && !all.some((entry) => entry.toLowerCase() === folded) ? typed : null;
  const items: FilteredCategoryGroup[] = groups
    .map((group) => ({
      ...group,
      key: `group:${group.label}`,
      items: group.items.filter((entry) => entry.toLowerCase().includes(folded)),
    }))
    .filter((group) => group.items.length);
  if (create) items.push({ key: "create", label: "", items: [create] });

  async function update(from: string, raw: string | null) {
    const to = raw === null ? null : raw.trim();
    if (to === "") return `Enter a ${kind} name.`;
    if (to === from) return;
    if (to && all.some((entry) => entry !== from && entry.toLowerCase() === to.toLowerCase()))
      return `A ${kind} with this name already exists.`;
    const order = custom.flatMap((entry) => (entry === from ? (to ? [to] : []) : [entry]));
    if (!(await onChange({ from, to, order }))) return `Couldn’t save the ${kind}. Try again.`;
    setQuery(null);
    if (kind === "service" && to === null) {
      setOpen(false);
      return;
    }
    requestAnimationFrame(() => document.getElementById(id)?.focus());
  }

  return (
    <div
      className="min-w-0"
      onKeyDown={(event) => {
        if (
          event.target instanceof HTMLInputElement &&
          event.key === "Enter" &&
          !event.nativeEvent.isComposing
        )
          event.preventDefault();
      }}
    >
      <Combobox
        grid
        items={items}
        filter={null}
        autoHighlight
        openOnInputClick
        open={open}
        value={value || null}
        inputValue={query ?? value}
        disabled={disabled}
        required
        onInputValueChange={(next, details) => {
          if (details.reason === "input-change") setQuery(next);
        }}
        onOpenChange={(next, details) => {
          if (!next && (menuOpen.current || dragging.current)) {
            details.cancel();
            return;
          }
          setOpen(next);
          if (!next) {
            setQuery(null);
            setNotice("");
          }
        }}
        onValueChange={(next, details) => {
          if (details.reason === "input-clear") {
            details.cancel();
            return;
          }
          if (next !== null && next !== value) onSelect(next);
          setQuery(null);
        }}
      >
        <ComboboxInput
          id={id}
          placeholder={placeholder}
          maxLength={60}
          disabled={disabled}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
          onFocus={(event) => event.currentTarget.select()}
        >
          {leadingIcon && (
            <InputGroupAddon>
              <Icon name={leadingIcon} />
            </InputGroupAddon>
          )}
        </ComboboxInput>
        <SortableList
          onDraggingChange={(next) => {
            dragging.current = next;
          }}
          onMove={async (category, index) => {
            const from = custom.indexOf(category);
            if (typed || disabled || from < 0 || index < 0 || index >= custom.length) return false;
            const order = [...custom];
            order.splice(from, 1);
            order.splice(index, 0, category);
            const saved = await onChange({ order });
            setNotice(
              saved
                ? `Moved ${category} to position ${index + 1}.`
                : `Couldn’t save the ${kind} order. Try again.`,
            );
            return saved;
          }}
        >
          <ComboboxContent
            onFocus={(event) => {
              if (event.target instanceof Element && event.target.closest("button"))
                event.preventBaseUIHandler();
            }}
          >
            <ComboboxEmpty>
              {kind === "service" ? "No matching services" : "No matching categories"}
            </ComboboxEmpty>
            <ComboboxList>
              {(group: FilteredCategoryGroup, index: number) => (
                <div key={group.key}>
                  {index > 0 && <ComboboxSeparator aria-hidden="true" />}
                  <ComboboxGroup items={group.items}>
                    {group.label && <ComboboxLabel>{group.label}</ComboboxLabel>}
                    <ComboboxCollection>
                      {(item: string) => {
                        return group.custom ? (
                          <CustomCategoryRow
                            key={item}
                            category={item}
                            kind={kind}
                            index={custom.indexOf(item)}
                            sortingDisabled={disabled || !!typed || custom.length < 2}
                            onMenuOpen={(next) => {
                              menuOpen.current = next;
                              if (next) feedback("selection");
                            }}
                            onUpdate={update}
                          />
                        ) : (
                          <ComboboxRow key={item}>
                            <ComboboxItem value={item}>
                              <span className="min-w-0 wrap-anywhere">
                                {item === create ? `Create “${item}”` : item}
                              </span>
                            </ComboboxItem>
                          </ComboboxRow>
                        );
                      }}
                    </ComboboxCollection>
                  </ComboboxGroup>
                </div>
              )}
            </ComboboxList>
            <Typography role="status" className="sr-only">
              {notice}
            </Typography>
          </ComboboxContent>
        </SortableList>
      </Combobox>
    </div>
  );
}

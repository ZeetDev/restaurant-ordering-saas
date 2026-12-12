"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";

import { hapticFeedback } from "@workspace/ui/behavior/haptics";
import { BulkActionBar } from "@workspace/ui/components/m3e/bulk-action-bar";
import { BulkSelectionBar } from "@workspace/ui/components/m3e/bulk-selection-bar";
import { Button } from "@workspace/ui/components/m3e/button";
import { Checkbox } from "@workspace/ui/components/m3e/checkbox";
import { ConfirmRecordAction } from "@workspace/ui/components/m3e/confirm-record-action";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/m3e/dialog";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { NoResultsState } from "@workspace/ui/components/m3e/no-results-state";
import { RecordActionsMenu } from "@workspace/ui/components/m3e/record-actions-menu";
import {
  RecordListError,
  RecordListLoading,
} from "@workspace/ui/components/m3e/record-list-feedback";
import { ReorderList } from "@workspace/ui/components/m3e/reorder-list";
import { toast } from "@workspace/ui/components/m3e/sonner";
import { TextField } from "@workspace/ui/components/m3e/text-field";
import { Typography } from "@workspace/ui/components/m3e/typography";

import {
  demoMenuCategories,
  type DemoMenuCategory,
  type DemoMenuRecord,
  demoMenuRecords,
} from "@/data/static/record-actions-showcase";

type Confirmation = {
  ids: readonly string[];
  kind: "available" | "sold-out" | "archive";
  name?: string;
};

function MenuRecordRow({
  record,
  category,
  checked,
  onCheckedChange,
  onEdit,
  onDuplicate,
  onAvailabilityChange,
  onArchive,
}: {
  record: DemoMenuRecord;
  category: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  onEdit: (trigger: HTMLButtonElement | null) => void;
  onDuplicate: () => void;
  onAvailabilityChange: () => void;
  onArchive: (trigger: HTMLButtonElement | null) => void;
}) {
  const menu = useRef<HTMLButtonElement>(null);
  return (
    <li className="flex min-w-0 items-center gap-3 px-3 py-2">
      <Checkbox
        checked={checked}
        aria-label={`Select ${record.name}`}
        onCheckedChange={(next) => {
          hapticFeedback("selection");
          onCheckedChange(next);
        }}
      />
      <div className="min-w-0 flex-1">
        <Typography variant="S2" className="wrap-anywhere">
          {record.name}
        </Typography>
        <Typography variant="B2" tone="muted">
          {category} · {record.available ? "In stock" : "Sold out"}
        </Typography>
      </div>
      <RecordActionsMenu
        ref={menu}
        label={`Actions for ${record.name}`}
        actions={[
          { label: "Edit name", icon: "edit", onSelect: () => onEdit(menu.current) },
          { label: "Duplicate", icon: "content_copy", onSelect: onDuplicate },
          {
            label: record.available ? "Mark sold out" : "Mark in stock",
            icon: "inventory_2",
            onSelect: onAvailabilityChange,
          },
          {
            label: "Archive",
            icon: "archive",
            destructive: true,
            onSelect: () => onArchive(menu.current),
          },
        ]}
      />
    </li>
  );
}

type PreviewLoadState = "ready" | "loading" | "error";

export function RecordActionsShowcase() {
  const heading = useRef<HTMLHeadingElement>(null);
  const returnFocus = useRef<HTMLButtonElement | null>(null);
  const nextCopy = useRef(0);
  const previewLoadButton = useRef<HTMLButtonElement>(null);
  const loadTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [records, setRecords] = useState(demoMenuRecords);
  const [categories, setCategories] = useState<readonly DemoMenuCategory[]>(demoMenuCategories);
  const [selected, setSelected] = useState<readonly string[]>([]);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [edit, setEdit] = useState({ id: "", name: "" });
  const [editOpen, setEditOpen] = useState(false);
  const [editError, setEditError] = useState(false);
  const [loadState, setLoadState] = useState<PreviewLoadState>("ready");

  useEffect(
    () => () => {
      if (loadTimer.current !== null) clearTimeout(loadTimer.current);
    },
    [],
  );

  const active = categories.flatMap(({ id, label }) =>
    records
      .filter((record) => !record.archived && record.category === id)
      .map((record) => ({ record, category: label })),
  );

  function previewLoad(next: Exclude<PreviewLoadState, "loading">) {
    if (loadTimer.current !== null) return;
    previewLoadButton.current?.focus();
    setLoadState("loading");
    loadTimer.current = setTimeout(() => {
      loadTimer.current = null;
      setLoadState(next);
    }, 850);
  }

  function focusAfterDialog() {
    return returnFocus.current?.isConnected && !returnFocus.current.disabled
      ? returnFocus.current
      : heading.current;
  }

  function startConfirmation(action: Confirmation, trigger: HTMLButtonElement | null) {
    returnFocus.current = trigger;
    setConfirmation(action);
    setConfirmOpen(true);
  }

  function setAvailability(ids: readonly string[], available: boolean) {
    setRecords((current) =>
      current.map((record) => (ids.includes(record.id) ? { ...record, available } : record)),
    );
    toast.success(available ? "Marked in stock" : "Marked sold out", { id: "record-actions-demo" });
  }

  function confirm() {
    if (!confirmation || !confirmOpen) return;
    const { ids, kind } = confirmation;
    returnFocus.current = null;
    if (kind === "archive") {
      setRecords((current) =>
        current.map((record) => (ids.includes(record.id) ? { ...record, archived: true } : record)),
      );
      toast.success("Menu item archived", {
        id: "record-actions-demo",
        duration: 7000,
        action: {
          label: "Undo",
          onClick: () => {
            hapticFeedback("selection");
            setRecords((current) =>
              current.map((record) =>
                ids.includes(record.id) ? { ...record, archived: false } : record,
              ),
            );
          },
        },
      });
    } else {
      setAvailability(ids, kind === "available");
    }
    setSelected((current) => current.filter((id) => !ids.includes(id)));
    setConfirmOpen(false);
  }

  function saveEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = edit.name.trim();
    if (!name) {
      setEditError(true);
      return;
    }
    hapticFeedback("selection");
    setRecords((current) =>
      current.map((record) => (record.id === edit.id ? { ...record, name } : record)),
    );
    setEditOpen(false);
    toast.success("Menu item updated", { id: "record-actions-demo" });
  }

  const archiving = confirmation?.kind === "archive";
  const inStock = confirmation?.kind === "available";
  const confirmLabel = archiving ? "Archive item" : inStock ? "Mark in stock" : "Mark sold out";
  const confirmationCount = confirmation?.ids.length ?? 0;
  const bulkLabel = `${confirmationCount} selected ${confirmationCount === 1 ? "item" : "items"}`;

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <section
        aria-labelledby="demo-menu-records"
        className="min-w-0 rounded-3xl bg-surface-container-low p-4 sm:p-6"
      >
        <header className="flex flex-wrap items-center justify-between gap-2">
          <Typography ref={heading} as="h2" id="demo-menu-records" variant="S1" tabIndex={-1}>
            Menu records
          </Typography>
          <Button
            ref={previewLoadButton}
            variant="text"
            size="sm"
            disabled={loadState === "loading"}
            focusableWhenDisabled
            onClick={() => {
              hapticFeedback("selection");
              previewLoad("error");
            }}
          >
            Preview load error
          </Button>
        </header>
        {loadState === "loading" && (
          <div className="mt-4">
            <RecordListLoading label="Loading menu records" />
          </div>
        )}
        {loadState === "error" && (
          <div className="mt-4">
            <RecordListError
              title="Couldn’t load menu records"
              description="Try again to reload the list."
              onRetry={() => previewLoad("ready")}
            />
          </div>
        )}
        {loadState === "ready" && (
          <>
            <div className="mt-4 border-b border-outline-variant pb-3">
              <BulkSelectionBar
                label="Select all items"
                selectedCount={selected.length}
                totalCount={active.length}
                showCount={false}
                onSelectAll={(checked) =>
                  setSelected(checked ? active.map(({ record }) => record.id) : [])
                }
              />
            </div>
            {active.length ? (
              <ul className="divide-y divide-outline-variant">
                {active.map(({ record, category }) => (
                  <MenuRecordRow
                    key={record.id}
                    record={record}
                    category={category}
                    checked={selected.includes(record.id)}
                    onCheckedChange={(checked) =>
                      setSelected((current) =>
                        checked
                          ? [...current, record.id]
                          : current.filter((id) => id !== record.id),
                      )
                    }
                    onEdit={(trigger) => {
                      returnFocus.current = trigger;
                      setEdit({ id: record.id, name: record.name });
                      setEditError(false);
                      setEditOpen(true);
                    }}
                    onDuplicate={() => {
                      const copy = {
                        ...record,
                        id: `copy-${++nextCopy.current}`,
                        name: `${record.name} (copy)`,
                      };
                      setRecords((current) => [...current, copy]);
                      toast.success("Menu item duplicated", { id: "record-actions-demo" });
                    }}
                    onAvailabilityChange={() => setAvailability([record.id], !record.available)}
                    onArchive={(trigger) =>
                      startConfirmation(
                        { ids: [record.id], kind: "archive", name: record.name },
                        trigger,
                      )
                    }
                  />
                ))}
              </ul>
            ) : (
              <NoResultsState
                title="All sample items are archived"
                action={
                  <Button
                    variant="outlined"
                    onClick={() => {
                      hapticFeedback("selection");
                      heading.current?.focus();
                      setRecords(demoMenuRecords);
                    }}
                  >
                    Restore sample items
                  </Button>
                }
              />
            )}
          </>
        )}
      </section>
      <div className="grid min-w-0 gap-6">
        <section aria-labelledby="demo-category-order" className="grid gap-4">
          <div>
            <Typography as="h2" id="demo-category-order" variant="S1">
              Category order
            </Typography>
            <Typography variant="B2" tone="muted">
              Drag a category or use the arrows to change the menu order.
            </Typography>
          </div>
          <ReorderList label="Menu category order" items={categories} onReorder={setCategories} />
        </section>
      </div>
      <BulkActionBar
        selectedCount={loadState === "ready" ? selected.length : 0}
        onClearSelection={() => {
          heading.current?.focus();
          setSelected([]);
        }}
      >
        <Button
          variant="text"
          size="sm"
          disabled={!active.some(({ record }) => selected.includes(record.id) && !record.available)}
          onClick={(event) => {
            hapticFeedback("selection");
            startConfirmation({ ids: selected, kind: "available" }, event.currentTarget);
          }}
        >
          <Icon name="check_circle" />
          Mark in stock
        </Button>
        <Button
          variant="text"
          size="sm"
          disabled={!active.some(({ record }) => selected.includes(record.id) && record.available)}
          onClick={(event) => {
            hapticFeedback("selection");
            startConfirmation({ ids: selected, kind: "sold-out" }, event.currentTarget);
          }}
        >
          <Icon name="inventory_2" />
          Mark sold out
        </Button>
      </BulkActionBar>
      <ConfirmRecordAction
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={
          archiving
            ? "Archive menu item?"
            : `Mark ${bulkLabel} ${inStock ? "in stock" : "sold out"}?`
        }
        description={
          archiving
            ? `${confirmation?.name} will be removed from this menu.`
            : "This changes availability for the selected items."
        }
        confirmLabel={confirmLabel}
        destructive={archiving}
        onConfirm={confirm}
        finalFocus={focusAfterDialog}
      />
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent showCloseButton={false} finalFocus={focusAfterDialog}>
          <form className="grid gap-4" onSubmit={saveEdit}>
            <DialogHeader>
              <DialogTitle>Edit menu item</DialogTitle>
            </DialogHeader>
            <TextField
              label="Item name"
              placeholder="Paneer tikka"
              leadingIcon={<Icon name="restaurant" />}
              value={edit.name}
              error={editError}
              errorText="Enter an item name."
              onChange={(event) => {
                setEdit({ ...edit, name: event.currentTarget.value });
                setEditError(false);
              }}
            />
            <DialogFooter>
              <DialogClose render={<Button variant="text" />}>Cancel</DialogClose>
              <Button type="submit">Save name</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

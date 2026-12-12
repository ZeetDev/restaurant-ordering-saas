"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";

import { useHaptics } from "@workspace/ui/behavior/haptics";
import { Button } from "@workspace/ui/components/m3e/button";
import { Checkbox } from "@workspace/ui/components/m3e/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/m3e/dialog";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Label } from "@workspace/ui/components/m3e/label";
import { Typography } from "@workspace/ui/components/m3e/typography";
import { createPortal } from "react-dom";

import { currencyDigits } from "@/lib/business-money";
import {
  availableBusinessTableNumbers,
  businessMenuDraftSchema,
  type BusinessMenuItem,
  type BusinessTableDraft,
  changeMenuCategory,
  duplicateBusinessTableNumbers,
  fixBusinessTableNumbers,
  validateBusinessTables,
} from "@/lib/business-setup";
import { manualMenuCategories } from "@/lib/manual-menu-list";
import {
  hasSetupMenuDraft,
  importSetupMenu,
  type ManualSetup,
  saveSetupMenuItem,
  setupMenuRequirements,
  setupTablesNeeded,
  tableSetupTestPath,
} from "@/lib/manual-setup-preview";

import { authSnackbar, AuthValidationSummary } from "@/components/auth/auth-snackbar";

import { emptyBusinessMenuDraft } from "@/data/static/business-setup";

import { BusinessMenuEditor } from "./business-menu-editor";
import { BusinessTableEditor } from "./business-table-editor";
import { ManualMenuList } from "./manual-menu-list";
import styles from "./manual-table-print.module.css";
import { MenuQuickAdd } from "./menu-quick-add";
import { OwnerField, SetupValue } from "./owner-setup-fields";

type Props = {
  value: ManualSetup;
  update: (change: (value: ManualSetup) => ManualSetup) => void;
  errors: Record<string, string>;
  setErrors: (errors: Record<string, string>) => void;
  currency: string;
  onValidation: () => void;
  submission: number;
};
export function ManualMenuSetup({
  value,
  update,
  errors,
  setErrors,
  currency,
  onValidation,
  submission,
}: Props) {
  const menuHeading = useRef<HTMLHeadingElement>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [imageBusy, setImageBusy] = useState(false);
  const [removing, setRemoving] = useState<"draft" | string[] | null>(null);
  const { feedback } = useHaptics();
  const hasDraft = hasSetupMenuDraft(value);
  const { itemsNeeded, hasOrderableItem } = setupMenuRequirements(value);
  function openEditor() {
    setErrors({});
    setEditorOpen(true);
    feedback("tap");
  }
  function editItem(item: BusinessMenuItem) {
    if (value.editingId === item.id) {
      openEditor();
      return;
    }
    if (hasDraft) {
      authSnackbar("Save or discard your item draft before editing another item.", "warning");
      return;
    }
    update((current) => ({
      ...current,
      editingId: item.id,
      menuDraft: businessMenuDraftSchema.parse({
        name: item.name,
        category: item.category,
        price: item.price.toFixed(currencyDigits(currency)),
        details: item.details,
      }),
    }));
    openEditor();
  }
  const removingItems = Array.isArray(removing)
    ? value.menu.filter((item) => removing.includes(item.id))
    : [];
  if (!currency)
    return (
      <Typography className="rounded-3xl bg-surface-container-low p-6">
        Choose a menu currency in Restaurant info before adding priced items.
      </Typography>
    );
  return (
    <>
      <BusinessMenuEditor
        open={editorOpen}
        onClose={() => {
          setEditorOpen(false);
          setErrors({});
        }}
        draft={value.menuDraft}
        onChange={(menuDraft) => update((current) => ({ ...current, menuDraft }))}
        currency={currency}
        errors={errors}
        disabled={imageBusy}
        editing={!!value.editingId}
        validation={
          <AuthValidationSummary errors={errors} prefix="setup" submission={submission} />
        }
        onBusyChange={setImageBusy}
        categories={manualMenuCategories(value)}
        onCategoryChange={(change) => {
          update((current) => ({
            ...current,
            menuCategoryOrder: change.order,
            menu: current.menu.map((item) => changeMenuCategory(item, change)),
            menuDraft: changeMenuCategory(current.menuDraft, change),
          }));
          return true;
        }}
        onCancel={
          value.editingId
            ? () => {
                update((current) => ({
                  ...current,
                  editingId: null,
                  menuDraft: businessMenuDraftSchema.parse(emptyBusinessMenuDraft),
                }));
                setEditorOpen(false);
                feedback("tap");
              }
            : undefined
        }
        onSave={(draft) => {
          const result = saveSetupMenuItem(value, draft, currency, crypto.randomUUID());
          setErrors(result.errors);
          onValidation();
          if (Object.keys(result.errors).length) return;
          update(() => result.value);
          setEditorOpen(false);
          feedback("success");
          authSnackbar("Item saved to your preview menu.", "success");
        }}
      />
      <section aria-labelledby="saved-menu-title" className="min-w-0 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Typography ref={menuHeading} as="h2" variant="S1" id="saved-menu-title" tabIndex={-1}>
              Your menu
            </Typography>
            <Typography as="span" variant="S3" tone="muted">
              <SetupValue value={value.menu.length} /> {value.menu.length === 1 ? "item" : "items"}
            </Typography>
            <Typography variant="Caption" tone="muted" role="status">
              {itemsNeeded > 0 ? (
                <>
                  Add <SetupValue value={itemsNeeded} /> more {itemsNeeded === 1 ? "item" : "items"}{" "}
                  to continue.
                </>
              ) : hasOrderableItem ? null : (
                "Make at least one item visible and available to order to continue."
              )}
            </Typography>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {hasDraft && (
              <Button
                variant="text"
                onClick={() => {
                  setRemoving("draft");
                  feedback("tap");
                }}
              >
                Discard unsaved item
              </Button>
            )}
            <MenuQuickAdd
              disabled={imageBusy}
              onImport={(source) => {
                const result = importSetupMenu(value, source, currency);
                if (result.ok) {
                  update((current) => ({ ...current, menu: result.value.menu }));
                  authSnackbar(
                    result.count === 1
                      ? "1 item added to your menu."
                      : `${result.count} items added to your menu.`,
                    "success",
                  );
                }
                return result;
              }}
            />
            <Button id="setup-menuDraft" aria-haspopup="dialog" onClick={openEditor}>
              <Icon name="add" aria-hidden="true" />
              {hasDraft ? "Resume item draft" : "Create item"}
            </Button>
          </div>
        </div>
        {!value.menu.length ? (
          <div className="rounded-3xl bg-surface-container-low p-6">
            <Icon name="restaurant" aria-hidden="true" className="mb-5 text-primary" />
            <Typography as="h3" variant="S2">
              Your first item starts here
            </Typography>
            <Typography variant="B2" tone="muted" className="mt-3">
              Add a name, category and price. Photos and extras can come later.
            </Typography>
          </div>
        ) : (
          <ManualMenuList
            value={value}
            currency={currency}
            update={update}
            onEdit={editItem}
            onRemove={(ids) => {
              setRemoving(ids);
              feedback("tap");
            }}
          />
        )}
      </section>
      <Dialog
        open={!!removing}
        onOpenChange={(open) => {
          if (!open) setRemoving(null);
        }}
      >
        <DialogContent finalFocus={menuHeading}>
          <DialogHeader>
            <DialogTitle>
              {removing === "draft"
                ? "Discard this unsaved item?"
                : removingItems.length === 1
                  ? "Remove this menu item?"
                  : "Remove selected items?"}
            </DialogTitle>
            <DialogDescription>
              {removing === "draft" ? (
                "The details in the item editor will be cleared. Your saved menu items will stay."
              ) : removingItems.length === 1 ? (
                `${removingItems[0]?.name} will be removed from your preview menu.`
              ) : (
                <>
                  <SetupValue value={removingItems.length} /> items will be removed from your
                  preview menu.
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="text" onClick={() => setRemoving(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                const ids = new Set(removingItems.map(({ id }) => id));
                update((current) => ({
                  ...current,
                  menu: current.menu.filter((item) => !ids.has(item.id)),
                  ...(removing === "draft" || (current.editingId && ids.has(current.editingId))
                    ? {
                        editingId: null,
                        menuDraft: businessMenuDraftSchema.parse(emptyBusinessMenuDraft),
                      }
                    : {}),
                }));
                setRemoving(null);
                feedback("success");
                authSnackbar(
                  removing === "draft"
                    ? "Unsaved item cleared."
                    : removingItems.length === 1
                      ? "Item removed from the preview menu."
                      : "Selected items removed from the preview menu.",
                  "success",
                );
              }}
            >
              {removing === "draft"
                ? "Discard item"
                : removingItems.length === 1
                  ? "Remove item"
                  : "Remove items"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function ManualTablesSetup({
  value,
  update,
  errors,
  setErrors,
  submission,
  onTestTable,
}: Pick<Props, "value" | "update" | "errors" | "setErrors" | "submission"> & {
  onTestTable: (tableId: string) => void;
}) {
  const [count, setCount] = useState("5");
  const [capacity, setCapacity] = useState("2");
  const [qrTable, setQrTable] = useState<string | null>(null);
  const [qr, setQr] = useState("");
  const [qrError, setQrError] = useState("");
  const qrTrigger = useRef<HTMLButtonElement>(null);
  const { feedback } = useHaptics();
  const tablesNeeded = setupTablesNeeded(value);
  const selected = value.tableService
    ? value.tables.find((table) => table.id === qrTable)
    : undefined;
  useEffect(() => {
    if (!qrTable) return;
    let active = true;
    const url = new URL(tableSetupTestPath(qrTable), window.location.origin);
    import("qrcode")
      .then((module) =>
        module.default.toDataURL(url.href, { width: 512, margin: 4, errorCorrectionLevel: "M" }),
      )
      .then((data) => {
        if (active) setQr(data);
      })
      .catch(() => {
        if (active) setQrError("Couldn’t create the preview QR code. Close and try again.");
      });
    return () => {
      active = false;
    };
  }, [qrTable]);

  function previewQr(table: BusinessTableDraft, trigger: HTMLButtonElement) {
    const index = value.tables.findIndex((row) => row.id === table.id);
    if (index < 0) return;
    const field = `table-${index}-number`;
    const duplicate = Array.from(duplicateBusinessTableNumbers(value.tables).values()).includes(
      Number(table.number),
    );
    const error =
      validateBusinessTables(value.tables)[field] ??
      (duplicate ? "This table number is already in use." : undefined);
    if (error) {
      setErrors({ ...errors, [field]: error });
      document.getElementById(`setup-${field}`)?.focus();
      feedback("error");
      return;
    }
    qrTrigger.current = trigger;
    setQr("");
    setQrError("");
    setQrTable(table.id);
    feedback("tap");
  }

  function addTables() {
    const next: Record<string, string> = {};
    const remaining = 100 - value.tables.length;
    if (!remaining) return;
    if (!/^\d+$/.test(count) || Number(count) < 1 || Number(count) > remaining)
      next.bulkCount = `Add 1–${remaining} tables.`;
    if (!/^\d+$/.test(capacity) || Number(capacity) < 1 || Number(capacity) > 100)
      next.bulkCapacity = "Use 1–100 seats.";
    setErrors(next);
    if (Object.keys(next).length) {
      feedback("error");
      return;
    }
    const ids = Array.from({ length: Number(count) }, () => crypto.randomUUID());
    update((current) => {
      if (current.tables.length + ids.length > 100) return current;
      const numbers = availableBusinessTableNumbers(current.tables, ids.length);
      const added = ids.map((id, index) => ({ id, number: numbers[index]!, seats: capacity }));
      return { ...current, tables: [...current.tables, ...added] };
    });
    feedback("success");
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-4">
        <Checkbox
          id="table-service"
          checked={value.tableService}
          onCheckedChange={(checked) => {
            update((current) => ({ ...current, tableService: checked }));
            feedback("selection");
          }}
        />
        <Label htmlFor="table-service">I use table service</Label>
      </div>
      {!value.tableService ? (
        <Typography variant="B2" tone="muted">
          Counter service selected. Your table drafts are kept.
        </Typography>
      ) : (
        <>
          <section
            aria-labelledby="bulk-tables-title"
            className="space-y-4 rounded-3xl bg-surface-container-low p-4 sm:p-6"
          >
            <Typography as="h2" variant="S1" id="bulk-tables-title">
              Add multiple tables
            </Typography>
            <form
              className="grid grid-cols-2 gap-3"
              onSubmit={(event) => {
                event.preventDefault();
                addTables();
              }}
            >
              <OwnerField
                id="setup-bulkCount"
                label="Number of tables"
                placeholder="5"
                leftIcon={<Icon name="table_restaurant" />}
                inputMode="numeric"
                value={count}
                maxLength={3}
                error={errors.bulkCount}
                onChange={(event) => setCount(event.target.value)}
              />
              <OwnerField
                id="setup-bulkCapacity"
                label="Seats per table"
                placeholder="4"
                leftIcon={<Icon name="group" />}
                inputMode="numeric"
                value={capacity}
                maxLength={3}
                error={errors.bulkCapacity}
                onChange={(event) => setCapacity(event.target.value)}
              />
              <Button
                type="submit"
                variant="tonal"
                className="col-span-2 justify-self-start"
                disabled={value.tables.length >= 100}
              >
                <Icon name="add" aria-hidden="true" />
                Add tables
              </Button>
            </form>
          </section>
          <BusinessTableEditor
            rows={value.tables}
            onChange={(tables) => {
              update((current) => ({ ...current, tables }));
              if (tables.length !== value.tables.length) feedback("selection");
            }}
            errors={errors}
            disabled={false}
            viewRevision={submission}
            onBulkChange={(change) =>
              update((current) => ({ ...current, tables: change(current.tables) }))
            }
            onFixNumbers={() => {
              update((current) => ({
                ...current,
                tables: fixBusinessTableNumbers(current.tables),
              }));
              feedback("success");
              authSnackbar("Duplicate table numbers fixed.", "success");
            }}
            onPreviewQr={previewQr}
          />
          <Typography variant="B2" tone="muted" role="status">
            {tablesNeeded > 0 && (
              <>
                Add <SetupValue value={tablesNeeded} /> more{" "}
                {tablesNeeded === 1 ? "table" : "tables"} to continue.
              </>
            )}
          </Typography>
        </>
      )}
      <Dialog
        open={!!selected}
        onOpenChange={(open) => {
          if (!open) setQrTable(null);
        }}
      >
        <DialogContent finalFocus={qrTrigger} showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>Table {selected?.number} · Test QR</DialogTitle>
            <DialogDescription>
              Open the test in this tab to use your saved setup.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-center">
            {qr ? (
              <Image
                unoptimized
                src={qr}
                width={256}
                height={256}
                alt={`Preview QR code for table ${selected?.number}`}
              />
            ) : (
              <Typography variant="B2" role={qrError ? "alert" : "status"}>
                {qrError || "Creating QR preview…"}
              </Typography>
            )}
          </div>
          <DialogFooter>
            <Button variant="text" onClick={() => setQrTable(null)}>
              Close
            </Button>
            <Button
              variant="outlined"
              disabled={!selected || !qr}
              onClick={() => {
                const link = document.createElement("a");
                link.href = qr;
                link.download = `preview-table-${selected?.number}.png`;
                link.click();
                feedback("tap");
              }}
            >
              Download preview
            </Button>
            <Button
              variant="outlined"
              disabled={!selected || !qr}
              onClick={() => {
                feedback("tap");
                window.print();
              }}
            >
              <Icon name="print" aria-hidden="true" />
              Print QR
            </Button>
            {selected && (
              <Button onClick={() => onTestTable(selected.id)}>
                <Icon name="arrow_forward" />
                Open test in this tab
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {selected &&
        qr &&
        createPortal(
          <section className={styles.printSheet} aria-hidden="true">
            <Typography as="h1" variant="H1">
              Table {selected.number}
            </Typography>
            <Image
              unoptimized
              src={qr}
              width={256}
              height={256}
              loading="eager"
              alt={`Preview QR code for table ${selected.number}`}
            />
            <Typography>Test QR · Preview only</Typography>
          </section>,
          document.body,
        )}
    </div>
  );
}

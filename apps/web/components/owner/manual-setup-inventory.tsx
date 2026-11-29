"use client";

import { useEffect, useState } from "react";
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

import { currencyDigits } from "@/lib/business-money";
import {
  businessMenuDraftSchema,
  type BusinessTableDraft,
  changeMenuCategory,
} from "@/lib/business-setup";
import { hasSetupMenuDraft, type ManualSetup, saveSetupMenuItem } from "@/lib/manual-setup-preview";

import { authSnackbar, AuthValidationSummary } from "@/components/auth/auth-snackbar";

import { emptyBusinessMenuDraft } from "@/data/static/business-setup";

import { BusinessMenuEditor } from "./business-menu-editor";
import { BusinessMoneyValue } from "./business-money-value";
import { BusinessTableEditor } from "./business-table-editor";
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
  const [editorOpen, setEditorOpen] = useState(false);
  const [imageBusy, setImageBusy] = useState(false);
  const [removing, setRemoving] = useState<string | null>(null);
  const { feedback } = useHaptics();
  const hasDraft = hasSetupMenuDraft(value);
  function openEditor() {
    setErrors({});
    setEditorOpen(true);
    feedback("tap");
  }
  if (!currency)
    return (
      <p className="rounded-3xl bg-surface-container-low p-6 text-body-large">
        Choose a menu currency in Restaurant info before adding priced items.
      </p>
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
        categories={[
          ...new Set([
            ...value.menuCategoryOrder,
            ...value.menu.flatMap((item) => [item.category, ...(item.details.categories ?? [])]),
          ]),
        ]}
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
            <h2 id="saved-menu-title" className="text-title-large">
              Your menu
            </h2>
            <span className="text-label-large text-on-surface-variant">
              <SetupValue value={value.menu.length} /> {value.menu.length === 1 ? "item" : "items"}
            </span>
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
            <Button id="setup-menuDraft" aria-haspopup="dialog" onClick={openEditor}>
              <Icon name="add" aria-hidden="true" />
              {hasDraft ? "Resume item draft" : "Create item"}
            </Button>
          </div>
        </div>
        {!value.menu.length ? (
          <div className="rounded-3xl bg-surface-container-low p-6">
            <Icon name="restaurant" aria-hidden="true" className="mb-5 text-primary" />
            <h3 className="text-title-medium">Your first item starts here</h3>
            <p className="mt-3 text-body-medium text-on-surface-variant">
              Add a name, category and price. Photos and extras can come later.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-outline-variant">
            {value.menu
              .slice()
              .reverse()
              .map((item) => (
                <li key={item.id} className="grid gap-4 py-5">
                  <div className="flex items-start gap-4">
                    <div className="min-w-0 flex-1">
                      <p className="text-label-medium text-on-surface-variant">{item.category}</p>
                      <h3 className="mt-1 text-title-medium wrap-anywhere">{item.name}</h3>
                      <p className="mt-2 text-body-medium">
                        <BusinessMoneyValue amount={item.price} currency={currency} />
                      </p>
                      <p className="mt-2 text-body-small wrap-anywhere text-on-surface-variant">
                        {[
                          item.details.dietaryLabel,
                          item.details.spiceLabel,
                          item.details.customerLabel,
                          ...(item.details.tags ?? []),
                        ]
                          .filter((tag) => tag && tag !== "Not specified")
                          .join(" · ")}
                      </p>
                      <p className="mt-2 text-body-small text-on-surface-variant">
                        {!item.details.visible
                          ? "Hidden from guests"
                          : !item.details.available
                            ? "Sold out"
                            : "Available to order"}
                      </p>
                    </div>
                    {item.details.image && (
                      <Image
                        unoptimized
                        src={item.details.image}
                        alt=""
                        width={64}
                        height={64}
                        className="size-16 shrink-0 rounded-xl object-cover"
                      />
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="text"
                      disabled={imageBusy}
                      aria-haspopup="dialog"
                      onClick={() => {
                        if (value.editingId === item.id) {
                          openEditor();
                          return;
                        }
                        if (hasDraft) {
                          authSnackbar(
                            "Save or discard your item draft before editing another item.",
                            "warning",
                          );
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
                      }}
                    >
                      Edit<span className="sr-only"> {item.name}</span>
                    </Button>
                    <Button
                      variant="text"
                      disabled={imageBusy}
                      onClick={() => {
                        setRemoving(item.id);
                        feedback("tap");
                      }}
                    >
                      Remove<span className="sr-only"> {item.name}</span>
                    </Button>
                  </div>
                </li>
              ))}
          </ul>
        )}
      </section>
      <Dialog
        open={!!removing}
        onOpenChange={(open) => {
          if (!open) setRemoving(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {removing === "draft" ? "Discard this unsaved item?" : "Remove this menu item?"}
            </DialogTitle>
            <DialogDescription>
              {removing === "draft"
                ? "The details in the item editor will be cleared. Your saved menu items will stay."
                : `${value.menu.find((item) => item.id === removing)?.name} will be removed from your preview menu.`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="text" onClick={() => setRemoving(null)}>
              Keep item
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                update((current) => ({
                  ...current,
                  menu: current.menu.filter((item) => item.id !== removing),
                  ...(current.editingId === removing || removing === "draft"
                    ? {
                        editingId: null,
                        menuDraft: businessMenuDraftSchema.parse(emptyBusinessMenuDraft),
                      }
                    : {}),
                }));
                setRemoving(null);
                feedback("selection");
                authSnackbar(
                  removing === "draft"
                    ? "Unsaved item cleared."
                    : "Item removed from the preview menu.",
                  "success",
                );
              }}
            >
              {removing === "draft" ? "Discard item" : "Remove item"}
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
}: Pick<Props, "value" | "update" | "errors" | "setErrors">) {
  const [count, setCount] = useState("5");
  const [capacity, setCapacity] = useState("2");
  const [qrTable, setQrTable] = useState<string | null>(null);
  const [qr, setQr] = useState("");
  const [qrError, setQrError] = useState("");
  const { feedback } = useHaptics();
  const selected = value.tables.find((table) => table.id === qrTable);
  useEffect(() => {
    if (!qrTable) return;
    let active = true;
    const url = new URL("/onboarding", window.location.origin);
    url.searchParams.set("step", "test");
    url.searchParams.set("table", qrTable);
    import("qrcode")
      .then((module) =>
        module.default.toDataURL(url.href, { width: 256, margin: 4, errorCorrectionLevel: "M" }),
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
  return (
    <div className="space-y-8">
      <div className="flex items-start gap-4">
        <Checkbox
          id="table-service"
          checked={value.tableService}
          onCheckedChange={(checked) => {
            update((current) => ({ ...current, tableService: checked }));
            feedback("selection");
          }}
        />
        <div>
          <Label htmlFor="table-service">I use table service</Label>
          <p className="mt-2 text-body-medium text-on-surface-variant">
            Turn off for a counter, stall or takeaway window. Your table drafts are kept.
          </p>
        </div>
      </div>
      {!value.tableService ? (
        <p className="rounded-3xl bg-surface-container-low p-6 text-body-large">
          No tables needed. Your test walkthrough will use counter service.
        </p>
      ) : (
        <>
          <section
            aria-labelledby="bulk-tables-title"
            className="space-y-5 rounded-3xl bg-surface-container-low p-6"
          >
            <h2 id="bulk-tables-title" className="text-title-large">
              Add tables in one go
            </h2>
            <p className="text-body-medium text-on-surface-variant">
              We’ll use the next available numbers. Edit individual tables below.
            </p>
            <div className="grid gap-5 sm:grid-cols-2">
              <OwnerField
                id="setup-bulkCount"
                label="Number of tables"
                inputMode="numeric"
                value={count}
                maxLength={3}
                error={errors.bulkCount}
                onChange={(event) => setCount(event.target.value)}
              />
              <OwnerField
                id="setup-bulkCapacity"
                label="Seats at each table"
                inputMode="numeric"
                value={capacity}
                maxLength={3}
                error={errors.bulkCapacity}
                onChange={(event) => setCapacity(event.target.value)}
              />
            </div>
            <Button
              variant="tonal"
              disabled={value.tables.length >= 100}
              onClick={() => {
                const next: Record<string, string> = {};
                if (
                  !/^\d+$/.test(count) ||
                  Number(count) < 1 ||
                  Number(count) + value.tables.length > 100
                )
                  next.bulkCount = `Add 1–${100 - value.tables.length} tables.`;
                if (!/^\d+$/.test(capacity) || Number(capacity) < 1 || Number(capacity) > 100)
                  next.bulkCapacity = "Use 1–100 seats.";
                setErrors(next);
                if (Object.keys(next).length) {
                  feedback("error");
                  return;
                }
                const used = new Set(value.tables.map((table) => Number(table.number)));
                const added: BusinessTableDraft[] = [];
                let number = 1;
                for (let i = 0; i < Number(count); i++) {
                  while (used.has(number)) number++;
                  used.add(number);
                  added.push({ id: crypto.randomUUID(), number: String(number), seats: capacity });
                }
                update((current) => ({ ...current, tables: [...current.tables, ...added] }));
                feedback("selection");
              }}
            >
              <Icon name="add" aria-hidden="true" />
              Add tables
            </Button>
          </section>
          <BusinessTableEditor
            rows={value.tables}
            onChange={(tables) => {
              update((current) => ({ ...current, tables }));
              if (tables.length !== value.tables.length) feedback("selection");
            }}
            errors={errors}
            disabled={false}
          />
          {value.tables.length > 0 && (
            <section aria-labelledby="qr-title" className="space-y-4">
              <h2 id="qr-title" className="text-title-large">
                Table QR previews
              </h2>
              <p className="text-body-medium text-on-surface-variant">
                These codes open the test walkthrough. Live guest QR codes become available after
                activation.
              </p>
              <div className="flex flex-wrap gap-3">
                {value.tables.map((table) => (
                  <Button
                    key={table.id}
                    variant="outlined"
                    onClick={() => {
                      setQr("");
                      setQrError("");
                      setQrTable(table.id);
                      feedback("tap");
                    }}
                  >
                    <Icon name="qr_code" aria-hidden="true" />
                    Table {table.number || "—"}
                  </Button>
                ))}
              </div>
            </section>
          )}
        </>
      )}
      <Dialog
        open={!!selected}
        onOpenChange={(open) => {
          if (!open) setQrTable(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Table {selected?.number} · Test QR</DialogTitle>
            <DialogDescription>
              Preview only. This code opens your test walkthrough; it cannot accept live orders.
              Your draft stays in this browser tab and is not shared with another device.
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
              <p role="status" className="text-body-medium">
                {qrError || "Creating QR preview…"}
              </p>
            )}
          </div>
          <DialogFooter>
            <Button variant="text" onClick={() => setQrTable(null)}>
              Close
            </Button>
            <Button
              disabled={!qr}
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
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

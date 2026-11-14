"use client";

import { useEffect, useRef, useState } from "react";

import {
  IconCheck,
  IconDownload,
  IconFileTypeCsv,
  IconInfoCircle,
  IconUpload,
} from "@tabler/icons-react";
import {
  Alert as NativeM3Alert,
  AlertDescription as NativeM3AlertDescription,
  AlertTitle as NativeM3AlertTitle,
} from "@workspace/ui/components/m3e/alert";
import { Badge } from "@workspace/ui/components/m3e/badge";
import { Button } from "@workspace/ui/components/m3e/button";
import {
  Card as NativeM3Card,
  CardContent as NativeM3CardContent,
} from "@workspace/ui/components/m3e/card";
import { Checkbox as NativeM3Checkbox } from "@workspace/ui/components/m3e/checkbox";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/m3e/dialog";
import { Input } from "@workspace/ui/components/m3e/input";

import { readPreviewImage } from "@/lib/admin-image";
import { validateAdminMenuDraft } from "@/lib/admin-menu";
import { type AdminImportRow, parseMenuCsv } from "@/lib/admin-setup";
import { restaurantPreview } from "@/lib/restaurant-preview";
import { useRestaurantPreview } from "@/lib/use-restaurant-preview";

import { DedicatedWorkspaceLink as Link } from "@/components/service/dedicated-workspace-link";

import { type AdminMenuDraft, adminMenuImages } from "@/data/static/admin-menu";
import {
  adminImportHeaders,
  adminImportLimit,
  adminImportTemplate,
} from "@/data/static/admin-setup";

import { AdminMenuNav } from "./admin-menu-nav";
import { useAdminEdits } from "./admin-preview-provider";
import { AdminPanelHeading, AdminSelect, AdminValue } from "./admin-ui";

function downloadTemplate() {
  const url = URL.createObjectURL(
    new Blob([adminImportTemplate], { type: "text/csv;charset=utf-8" }),
  );
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "spice-garden-menu-template.csv";
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function AdminImport() {
  const state = useRestaurantPreview();
  const adminMenuCategories = state.adminSetupDrafts.categories.value.map((row) => ({
    id: row.id,
    label: row.name,
    heading: row.name,
    description: row.description,
  }));
  const { importSession: session, setImportSession } = useAdminEdits();
  const fileInput = useRef<HTMLInputElement>(null);
  const busy = useRef(false);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; error: boolean } | null>(null);
  const [editing, setEditing] = useState<AdminImportRow | null>(null);
  const [rowError, setRowError] = useState("");
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [confirmPublish, setConfirmPublish] = useState(false);
  const [reviewed, setReviewed] = useState(false);
  const currentEditingItem = editing
    ? state.menu.items.find((item) => item.id === editing.draft.id)
    : undefined;
  const rowNeedsRebase =
    !!editing &&
    ((currentEditingItem?.revision ?? 0) !== editing.expectedRevision ||
      (state.menuDrafts[editing.draft.id]?.revision ?? 0) !== editing.expectedDraftRevision);
  const latestSession = useRef(session);
  useEffect(() => {
    latestSession.current = session;
  }, [session]);
  const rows = session?.rows ?? [];
  const selected = rows.filter((row) => row.include);
  const valid = selected.filter((row) => !row.issues.length);
  function stage(text: string, name: string) {
    const current = restaurantPreview.getSnapshot();
    const parsed = parseMenuCsv(
      text,
      current.menu.items,
      current.menuDrafts,
      adminMenuCategories,
    ).map((row) => ({
      ...row,
      draft: { ...row.draft, id: row.draft.id || `import-${crypto.randomUUID()}` },
    }));
    setImportSession({ name, rows: parsed, completed: false });
    setReviewed(false);
    setFeedback(null);
  }
  async function load(file: File) {
    if (busy.current) return;
    busy.current = true;
    setLoading(true);
    try {
      if (!file.name.toLowerCase().endsWith(".csv"))
        throw new Error("Export your spreadsheet as a CSV file first.");
      if (file.size > adminImportLimit) throw new Error("Choose a CSV file smaller than 5 MB.");
      stage(await file.text(), file.name);
    } catch (cause) {
      setFeedback({
        text:
          cause instanceof Error
            ? cause.message
            : "Unable to read this file. Your previous review is preserved.",
        error: true,
      });
    } finally {
      busy.current = false;
      setLoading(false);
      setPendingFile(null);
      if (fileInput.current) fileInput.current.value = "";
    }
  }
  function choose(file: File) {
    if (busy.current) return;
    if (session && !session.completed) setPendingFile(file);
    else void load(file);
  }
  function updateRow(row: AdminImportRow) {
    if (!session) return;
    setImportSession({
      ...session,
      rows: rows.map((entry) => (entry.key === row.key ? row : entry)),
    });
    setReviewed(false);
  }
  function publish() {
    if (
      busy.current ||
      !reviewed ||
      !selected.length ||
      selected.some((row) => row.issues.length) ||
      session?.completed
    )
      return;
    busy.current = true;
    try {
      restaurantPreview.dispatch({
        type: "adminImport",
        rows: selected.map((row) => ({
          draft: row.draft,
          expectedRevision: row.expectedRevision,
          expectedDraftRevision: row.expectedDraftRevision,
        })),
      });
      setImportSession({ ...session!, completed: true });
      setFeedback({
        text: `${selected.length} reviewed items published in the shared preview. Existing accepted orders are unchanged.`,
        error: false,
      });
      setConfirmPublish(false);
    } catch (cause) {
      setFeedback({
        text:
          cause instanceof Error ? cause.message : "Unable to publish. Your review is preserved.",
        error: true,
      });
      setConfirmPublish(false);
    } finally {
      busy.current = false;
    }
  }
  function saveRow() {
    if (!editing) return;
    if (rowNeedsRebase) {
      setRowError("Compare this row with the current published item and confirm the update first.");
      return;
    }
    const errors = Object.values(validateAdminMenuDraft(editing.draft, adminMenuCategories)).filter(
      Boolean,
    );
    if (!["Vegetarian", "Non-vegetarian"].includes(editing.draft.dietaryLabel))
      errors.push("Choose a food type.");
    if (errors.length) {
      setRowError(errors.join(" "));
      return;
    }
    updateRow({ ...editing, issues: [] });
    setEditing(null);
  }
  const patchDraft = (patch: Partial<AdminMenuDraft>) => {
    if (editing) setEditing({ ...editing, draft: { ...editing.draft, ...patch } });
    setRowError("");
  };
  return (
    <div className="grid min-w-0 grid-cols-1 gap-6">
      <AdminMenuNav active="import" />
      <NativeM3Alert variant={"info"} role={"status"}>
        {<IconInfoCircle className="size-5" />}
        <NativeM3AlertTitle>{"Review before publishing"}</NativeM3AlertTitle>
        <NativeM3AlertDescription>
          Upload a CSV exported from your spreadsheet. Nothing changes until you review the rows and
          confirm publishing. Photos are optional; options and add-ons are configured after base
          items.
        </NativeM3AlertDescription>
      </NativeM3Alert>
      {feedback && (
        <NativeM3Alert variant={"default"} role={feedback.error ? "alert" : "status"}>
          {<IconInfoCircle className="size-5" />}
          <NativeM3AlertDescription>{feedback.text}</NativeM3AlertDescription>
        </NativeM3Alert>
      )}
      <div className="grid min-w-0 grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(14rem,1fr)_minmax(15rem,1fr)_minmax(0,1.6fr)]">
        <NativeM3Card variant={"outlined"}>
          <NativeM3CardContent>
            <AdminPanelHeading
              title="Download template"
              description="One row per dish. Use these column names."
            />
            <dl className="divide-y divide-border">
              {adminImportHeaders.map((header) => (
                <div
                  key={header}
                  className="flex flex-wrap items-center justify-between gap-2 py-3 text-body-medium"
                >
                  <dt>{header.replaceAll("_", " ")}</dt>
                  <dd className="text-body-small text-muted-foreground">
                    {["description", "image"].includes(header) ? "Optional" : "Required"}
                  </dd>
                </div>
              ))}
            </dl>
            <Button onClick={downloadTemplate} variant={"outline"}>
              <IconDownload aria-hidden="true" />
              Download CSV template
            </Button>
            <p className="mt-4 text-body-small text-muted-foreground">
              Use category IDs: {adminMenuCategories.map((entry) => entry.id).join(", ")}. Prices
              use whole rupees.
            </p>
          </NativeM3CardContent>
        </NativeM3Card>
        <NativeM3Card variant={"outlined"}>
          <NativeM3CardContent>
            <AdminPanelHeading
              title="Upload menu file"
              description="CSV only · up to 5 MB and 200 rows."
            />
            <div
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                if (event.dataTransfer.files[0]) choose(event.dataTransfer.files[0]);
              }}
              className="grid justify-items-center gap-4 rounded-md border border-dashed border-border bg-muted p-6 text-center"
            >
              <IconUpload aria-hidden="true" className="size-8 text-muted-foreground" />
              <p className="text-body-medium">Drop a CSV here or choose a file.</p>
              <Button
                onClick={() => fileInput.current?.click()}
                variant={"outline"}
                disabled={loading}
                aria-busy={loading}
              >
                {loading ? "Reading CSV…" : <>Choose file</>}
              </Button>
            </div>
            <input
              ref={fileInput}
              type="file"
              accept=".csv,text/csv"
              className="sr-only"
              aria-label="Upload menu CSV"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) choose(file);
              }}
            />
            {session && !session.completed && (
              <label className="mt-5 grid gap-2 text-label-large font-semibold">
                Match optional item images by CSV filename
                <Input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  multiple
                  disabled={loading}
                  onChange={async (event) => {
                    const files = Array.from(event.target.files ?? []);
                    event.target.value = "";
                    if (!files.length || busy.current) return;
                    busy.current = true;
                    setLoading(true);
                    const snapshot = JSON.stringify(session);
                    try {
                      if (files.length > 20) throw new Error("Match up to 20 images per batch.");
                      const images = new Map<string, string>();
                      for (const file of files) {
                        const name = file.name.toLowerCase();
                        if (images.has(name)) throw new Error("Choose unique image filenames.");
                        images.set(name, await readPreviewImage(file));
                      }
                      if (JSON.stringify(latestSession.current) !== snapshot)
                        throw new Error(
                          "The import review changed while images were loading. Select the images again.",
                        );
                      let matched = 0;
                      const next = session.rows.map((row) => {
                        const image = images.get(row.imageFilename?.toLowerCase() ?? "");
                        if (!image) return row;
                        matched++;
                        return { ...row, draft: { ...row.draft, image } };
                      });
                      setImportSession({ ...session, rows: next });
                      setReviewed(false);
                      setFeedback({
                        text: `${matched} image(s) matched. Unmatched or missing images are optional and do not block publishing.`,
                        error: false,
                      });
                    } catch (cause) {
                      setFeedback({
                        text:
                          cause instanceof Error
                            ? cause.message
                            : "Image matching failed. Your review is preserved.",
                        error: true,
                      });
                    } finally {
                      busy.current = false;
                      setLoading(false);
                    }
                  }}
                ></Input>
                <span className="text-body-small font-normal text-muted-foreground">
                  PNG, JPG or WebP, up to 5 MB each. Missing images publish with the text-only item
                  layout.
                </span>
              </label>
            )}
            {session && (
              <div className="mt-5 flex items-start gap-3">
                <IconFileTypeCsv aria-hidden="true" className="size-6 shrink-0" />
                <div className="min-w-0">
                  <p className="text-label-large font-semibold wrap-anywhere">{session.name}</p>
                  <p className="mt-1 text-body-small text-muted-foreground">
                    <AdminValue value={rows.length} /> rows ·{" "}
                    {session.completed ? "Published" : "In review"}
                  </p>
                </div>
              </div>
            )}
            <Button
              disabled={loading || !!session}
              onClick={() => stage(adminImportTemplate, "sample-menu.csv")}
              variant={"ghost"}
            >
              Try a sample CSV
            </Button>
            <NativeM3Alert variant={"default"} role={"status"}>
              <NativeM3AlertDescription>
                Match optional item photos by CSV filename above. Missing photos do not block
                publishing. Export workbook files as CSV before uploading.
              </NativeM3AlertDescription>
            </NativeM3Alert>
          </NativeM3CardContent>
        </NativeM3Card>
        <NativeM3Card variant={"outlined"}>
          <NativeM3CardContent>
            <AdminPanelHeading
              title="Review menu rows"
              description="Matching names update existing items. Each selected row must be valid."
            />
            {!session ? (
              <div className="grid justify-items-start gap-3 py-8">
                <IconFileTypeCsv aria-hidden="true" className="size-8 text-muted-foreground" />
                <h3 className="text-title-large font-bold">No file selected</h3>
                <p className="text-body-medium text-muted-foreground">
                  Download the template or try the sample to see row review.
                </p>
              </div>
            ) : (
              <>
                <div className="mb-5 flex flex-wrap gap-2">
                  <Badge variant={"secondary"}>
                    <AdminValue value={valid.length} /> valid selected
                  </Badge>
                  <Badge variant={"tertiary"}>
                    <AdminValue value={selected.length - valid.length} /> need review
                  </Badge>
                </div>
                <ul
                  className="max-h-160 divide-y divide-border overflow-y-auto pr-1"
                  aria-label="Import rows"
                >
                  {rows.map((row) => (
                    <li key={row.key} className="py-4">
                      <div className="flex items-start gap-3">
                        <label className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center">
                          <NativeM3Checkbox
                            checked={row.include}
                            disabled={session.completed}
                            onCheckedChange={(checked) => updateRow({ ...row, include: checked })}
                            aria-label={`Include ${row.draft.name || row.key}`}
                          />
                        </label>
                        <div className="min-w-0 flex-1">
                          <p className="text-label-large font-semibold wrap-anywhere">
                            {row.draft.name || "Unnamed item"}
                          </p>
                          <p className="mt-1 text-body-small text-muted-foreground">
                            {row.update ? "Updates existing item" : "Creates new item"} ·{" "}
                            {row.key.replace("row-", "CSV row ")}
                          </p>
                          {row.issues.map((issue) => (
                            <p key={issue} className="mt-2 text-body-small text-on-error-container">
                              {issue}
                            </p>
                          ))}
                          {!row.issues.length && (
                            <p className="mt-2 text-body-medium">
                              <AdminValue value={Number(row.draft.price)} money /> ·{" "}
                              {row.draft.category}
                            </p>
                          )}
                        </div>
                        <Button
                          disabled={session.completed}
                          onClick={() => {
                            setEditing(structuredClone(row));
                            setRowError("");
                          }}
                          variant={"ghost"}
                        >
                          Edit
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
                {session.completed ? (
                  <Button nativeButton={false} render={<Link href="/admin/menu" />}>
                    <IconCheck aria-hidden="true" />
                    View published menu
                  </Button>
                ) : (
                  <>
                    <label className="mt-5 flex min-h-12 cursor-pointer items-start gap-3 text-body-medium">
                      <NativeM3Checkbox
                        checked={reviewed}
                        onCheckedChange={(checked) => setReviewed(checked)}
                      />
                      I reviewed the selected items and any existing-item updates.
                    </label>
                    <Button
                      disabled={!reviewed || !selected.length || selected.length !== valid.length}
                      onClick={() => setConfirmPublish(true)}
                    >
                      Publish <AdminValue value={selected.length} /> selected items
                    </Button>
                    <p className="mt-3 text-body-small text-muted-foreground">
                      Fix rows with issues or uncheck them. A stale catalog or an existing saved
                      draft blocks the entire batch.
                    </p>
                  </>
                )}
              </>
            )}
          </NativeM3CardContent>
        </NativeM3Card>
      </div>
      <Dialog
        open={editing !== null}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit import row</DialogTitle>
            <DialogDescription>
              Fix this row before publishing. The menu remains unchanged.
            </DialogDescription>
          </DialogHeader>
          {editing && (
            <div className="grid gap-4">
              {rowError && (
                <NativeM3Alert variant={"destructive"} role={"alert"}>
                  <NativeM3AlertDescription>{rowError}</NativeM3AlertDescription>
                </NativeM3Alert>
              )}
              {rowNeedsRebase && (
                <NativeM3Alert variant={"tertiary"} role={"status"}>
                  <NativeM3AlertTitle>{"The published item changed"}</NativeM3AlertTitle>
                  <NativeM3AlertDescription>
                    <p>
                      Current item: {currentEditingItem?.name ?? "Not published"}
                      {currentEditingItem && (
                        <>
                          {" "}
                          · <AdminValue value={currentEditingItem.price} money /> ·{" "}
                          {currentEditingItem.available ? "Available" : "Sold out"}
                        </>
                      )}
                    </p>
                    <p className="mt-2">{currentEditingItem?.detail?.description}</p>
                    <p className="mt-2">
                      Compare these values with your corrected fields below. Confirming preserves
                      your row and allows it to update this published version.
                    </p>
                    <Button
                      type="button"
                      onClick={() => {
                        setEditing({
                          ...editing,
                          expectedRevision: currentEditingItem?.revision ?? 0,
                          expectedDraftRevision: state.menuDrafts[editing.draft.id]?.revision ?? 0,
                        });
                        setReviewed(false);
                        setRowError("");
                      }}
                      variant={"outline"}
                    >
                      Confirm update against this version
                    </Button>
                  </NativeM3AlertDescription>
                </NativeM3Alert>
              )}
              {state.menuDrafts[editing.draft.id] && (
                <NativeM3Alert variant={"tertiary"} role={"status"}>
                  <NativeM3AlertDescription>
                    This item has a saved draft. Finish that draft in Menu before importing an
                    update. Your corrected import row stays here.
                    <Button
                      nativeButton={false}
                      render={<Link href={`/admin/menu/${editing.draft.id}`} />}
                      variant={"outline"}
                    >
                      Review saved draft
                    </Button>
                  </NativeM3AlertDescription>
                </NativeM3Alert>
              )}
              <label className="grid gap-2 text-label-large font-semibold">
                Item name
                <Input
                  value={editing.draft.name}
                  maxLength={80}
                  onChange={(event) => patchDraft({ name: event.target.value })}
                ></Input>
              </label>
              <AdminSelect
                label="Category"
                value={editing.draft.category}
                options={adminMenuCategories.map((entry) => ({
                  value: entry.id,
                  label: entry.label,
                }))}
                onChange={(value) => patchDraft({ category: value })}
              />
              <label className="grid gap-2 text-label-large font-semibold">
                Price (₹)
                <Input
                  value={editing.draft.price}
                  inputMode="numeric"
                  maxLength={6}
                  onChange={(event) => patchDraft({ price: event.target.value })}
                ></Input>
              </label>
              <label className="grid gap-2 text-label-large font-semibold">
                Description
                <Input
                  value={editing.draft.shortDescription}
                  maxLength={90}
                  onChange={(event) => patchDraft({ shortDescription: event.target.value })}
                ></Input>
              </label>
              <AdminSelect
                label="Food type"
                value={editing.draft.dietaryLabel}
                options={[
                  { value: "Vegetarian", label: "Vegetarian" },
                  { value: "Non-vegetarian", label: "Non-vegetarian" },
                ]}
                onChange={(value) =>
                  patchDraft({ dietaryLabel: value as AdminMenuDraft["dietaryLabel"] })
                }
              />
              <AdminSelect
                label="Availability"
                value={String(editing.draft.available)}
                options={[
                  { value: "true", label: "Available" },
                  { value: "false", label: "Sold out" },
                ]}
                onChange={(value) => patchDraft({ available: value === "true" })}
              />
              <AdminSelect
                label="Photo"
                value={editing.draft.image}
                options={[
                  { value: "", label: "No photo · text-only layout" },
                  ...adminMenuImages.map((entry) => ({ value: entry.src, label: entry.label })),
                ]}
                onChange={(value) => patchDraft({ image: value })}
              />
            </div>
          )}
          <DialogFooter>
            <DialogClose render={<Button variant={"outline"}></Button>}>Cancel</DialogClose>
            <Button
              disabled={rowNeedsRebase || !!(editing && state.menuDrafts[editing.draft.id])}
              onClick={saveRow}
            >
              Save reviewed row
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog
        open={pendingFile !== null}
        onOpenChange={(open) => {
          if (!open) {
            setPendingFile(null);
            if (fileInput.current) fileInput.current.value = "";
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Replace this unfinished review?</DialogTitle>
            <DialogDescription>
              The current rows will be replaced only if the new CSV can be read successfully.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button variant={"outline"}></Button>}>
              Keep current review
            </DialogClose>
            <Button
              onClick={() => {
                if (pendingFile) void load(pendingFile);
              }}
            >
              Read replacement file
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={confirmPublish} onOpenChange={setConfirmPublish}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Publish the reviewed items?</DialogTitle>
            <DialogDescription>
              Selected new items and updates will become the shared preview menu. No accepted order,
              table bill or payment will change.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button variant={"outline"}></Button>}>Keep reviewing</DialogClose>
            <Button onClick={publish}>Confirm publish</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

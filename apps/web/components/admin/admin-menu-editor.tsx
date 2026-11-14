"use client";

import { type FormEvent, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";

import {
  IconArrowLeft,
  IconCheck,
  IconDeviceFloppy,
  IconEye,
  IconInfoCircle,
  IconPhoto,
  IconRefresh,
} from "@tabler/icons-react";
import { useActivityOpened } from "@workspace/ui/behavior/activity";
import { TextareaField } from "@workspace/ui/behavior/textarea-field";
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
import { Item as NativeM3Item } from "@workspace/ui/components/m3e/item";
import { Skeleton } from "@workspace/ui/components/m3e/skeleton";

import { adminDraftForItem, type AdminMenuErrors, validateAdminMenuDraft } from "@/lib/admin-menu";
import { restaurantPreview } from "@/lib/restaurant-preview";
import { useRestaurantPreview, useRestaurantPreviewReady } from "@/lib/use-restaurant-preview";

import { DedicatedWorkspaceLink as Link } from "@/components/service/dedicated-workspace-link";
import { useOperationHref } from "@/components/service/operation-navigation";

import {
  type AdminMenuDraft,
  adminMenuImages,
  adminMenuLabels,
  adminMenuLimits,
  emptyAdminMenuDraft,
} from "@/data/static/admin-menu";

import { AdminImageUpload } from "./admin-image-upload";
import { useAdminEdits } from "./admin-preview-provider";
import { AdminPanelHeading, AdminRule, AdminSelect, AdminValue } from "./admin-ui";
import styles from "./admin-workspace.module.css";

export function AdminMenuEditor({
  itemId,
  initialCategory,
}: {
  itemId?: string;
  initialCategory?: string;
}) {
  const shared = useRestaurantPreview();
  const ready = useRestaurantPreviewReady();
  const { edits, setEdit, setFeedback } = useAdminEdits();
  const router = useRouter();
  const operationHref = useOperationHref();
  const formRef = useRef<HTMLFormElement>(null);
  const saving = useRef(false);
  const newDraftId = useRef<string | null>(null);
  const [errors, setErrors] = useState<AdminMenuErrors>({});
  const [message, setMessage] = useState("");
  const [photoOpen, setPhotoOpen] = useState(false);
  const [discardAction, setDiscardAction] = useState<"back" | "reload" | null>(null);
  const adminMenuCategories = shared.adminSetupDrafts.categories.value.map((row) => ({
    id: row.id,
    label: row.name,
    heading: row.name,
    description: row.description,
  }));
  const key = itemId ?? "new";
  const item = shared.menu.items.find((entry) => entry.id === itemId);
  const savedDraft = itemId ? shared.menuDrafts[itemId] : undefined;
  const source: AdminMenuDraft =
    savedDraft?.draft ??
    (item
      ? adminDraftForItem(item)
      : {
          ...emptyAdminMenuDraft,
          category: adminMenuCategories.some((entry) => entry.id === initialCategory)
            ? initialCategory!
            : emptyAdminMenuDraft.category,
        });
  const session = edits[key];
  const draft = session?.draft ?? source;
  const dirty = !!session;
  const conflict =
    (!!savedDraft && savedDraft.baseRevision !== (item?.revision ?? 0)) ||
    (!!session &&
      (session.itemRevision !== (item?.revision ?? 0) ||
        session.draftRevision !== (savedDraft?.revision ?? 0)));
  const category = adminMenuCategories.find((entry) => entry.id === draft.category);
  const hasPrice = /^\d+$/.test(draft.price) && Number(draft.price) > 0;
  const image =
    adminMenuImages.find((entry) => entry.src === draft.image) ??
    (draft.image ? { src: draft.image, alt: draft.name } : undefined);
  useActivityOpened(
    itemId && ready ? [`menu:${itemId}`] : [],
    `admin-editor:${itemId ?? "new"}:${ready}`,
  );

  function update<K extends keyof AdminMenuDraft>(field: K, value: AdminMenuDraft[K]) {
    setEdit(key, {
      draft: { ...draft, [field]: value },
      itemRevision: session?.itemRevision ?? savedDraft?.baseRevision ?? item?.revision ?? 0,
      draftRevision: session?.draftRevision ?? savedDraft?.revision ?? 0,
    });
    setMessage("");
    setErrors((current) => ({ ...current, [field]: undefined }));
  }
  function save(publish: boolean) {
    if (saving.current) return;
    const nextErrors = publish ? validateAdminMenuDraft(draft, adminMenuCategories) : {};
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      setMessage("Review the highlighted fields before publishing. Your edits are preserved.");
      requestAnimationFrame(() =>
        formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
      );
      return;
    }
    saving.current = true;
    try {
      const id = itemId ?? newDraftId.current ?? `admin-${crypto.randomUUID()}`;
      newDraftId.current = id;
      restaurantPreview.dispatch({
        type: "adminMenuSave",
        draft: { ...draft, id },
        publish,
        expectedRevision: session?.itemRevision ?? savedDraft?.baseRevision ?? item?.revision ?? 0,
        expectedDraftRevision: session?.draftRevision ?? savedDraft?.revision ?? 0,
      });
      setEdit(key, null);
      setMessage("");
      setFeedback(
        publish
          ? "Menu item published in the shared preview."
          : "Draft saved. Customers still see the published version.",
      );
      if (!itemId) router.replace(operationHref(`/admin/menu/${id}`));
    } catch (cause) {
      setMessage(
        cause instanceof Error
          ? cause.message
          : "Unable to save this item. Your edits are preserved.",
      );
    } finally {
      saving.current = false;
    }
  }
  function leave() {
    if (dirty) setDiscardAction("back");
    else router.push(operationHref("/admin/menu"));
  }
  function discard() {
    if (discardAction === "reload" && savedDraft) {
      try {
        restaurantPreview.dispatch({
          type: "adminMenuDiscardDraft",
          id: savedDraft.draft.id,
          expectedDraftRevision: savedDraft.revision,
        });
      } catch (cause) {
        setMessage(
          cause instanceof Error
            ? cause.message
            : "Unable to load the latest item. Your draft is preserved.",
        );
        setDiscardAction(null);
        return;
      }
    }
    setEdit(key, null);
    setErrors({});
    setMessage("");
    if (discardAction === "back") router.push(operationHref("/admin/menu"));
    setDiscardAction(null);
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    save(true);
  }

  if (!ready)
    return (
      <div aria-label="Loading menu editor" aria-busy="true" className="grid gap-6">
        <Skeleton></Skeleton>
        <Skeleton></Skeleton>
        <div className={styles.editorLayout}>
          <Skeleton></Skeleton>
          <Skeleton></Skeleton>
        </div>
      </div>
    );
  if (itemId && !item && !savedDraft)
    return (
      <NativeM3Card variant={"outlined"}>
        <NativeM3CardContent>
          <h2 className="text-title-large font-bold">Menu item not found</h2>
          <p className="text-body-medium text-muted-foreground">
            This item is not in the current preview catalog. Your other menu items are safe.
          </p>
          <Button nativeButton={false} render={<Link href="/admin/menu" />}>
            <IconArrowLeft aria-hidden="true" />
            Back to menu
          </Button>
        </NativeM3CardContent>
      </NativeM3Card>
    );

  return (
    <form ref={formRef} noValidate onSubmit={submit} className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button type="button" onClick={leave} variant={"ghost"}>
          <IconArrowLeft aria-hidden="true" />
          Back to menu
        </Button>
        <Badge
          variant={((value: string) =>
            value === "success" || value === "info" || value === "vegetarian" || value === "mild"
              ? "secondary"
              : value === "warning" || value === "medium"
                ? "tertiary"
                : value === "hot" || value === "nonVegetarian"
                  ? "destructive"
                  : value === "neutral"
                    ? "outline"
                    : "default")(savedDraft || !item ? "info" : "success")}
        >
          {savedDraft || !item ? "Draft item" : "Published in preview"}
        </Badge>
      </div>
      <NativeM3Alert variant={"info"} role={"status"}>
        {<IconInfoCircle className="size-5" />}
        <NativeM3AlertTitle>{"Create one clear customer-facing item"}</NativeM3AlertTitle>
        <NativeM3AlertDescription>
          <p>
            Required fields are marked *. Save an incomplete draft at any time. Photos are optional;
            items without one use a text-only layout.
          </p>
        </NativeM3AlertDescription>
      </NativeM3Alert>
      {message && (
        <NativeM3Alert variant={"destructive"} role={"alert"}>
          {<IconInfoCircle className="size-5" />}
          <NativeM3AlertDescription>{message}</NativeM3AlertDescription>
        </NativeM3Alert>
      )}
      {conflict && (
        <NativeM3Alert variant={"tertiary"} role={"status"}>
          {<IconInfoCircle className="size-5" />}
          <NativeM3AlertTitle>{"This item changed in another screen"}</NativeM3AlertTitle>
          <NativeM3AlertDescription>
            <p>
              Your edits are preserved. Load the latest item before saving to avoid replacing newer
              changes.
            </p>
            <Button type="button" onClick={() => setDiscardAction("reload")} variant={"outline"}>
              <IconRefresh aria-hidden="true" />
              Load latest item
            </Button>
          </NativeM3AlertDescription>
        </NativeM3Alert>
      )}
      <div className={styles.editorLayout}>
        <NativeM3Card variant={"outlined"}>
          <NativeM3CardContent>
            <AdminPanelHeading
              title="Basic information"
              description="What customers see when browsing the menu."
            />
            <div className="grid gap-6">
              <div className="grid gap-2">
                <label htmlFor="admin-item-name" className="text-label-large font-semibold">
                  Item name *
                </label>
                <Input
                  id="admin-item-name"
                  name="name"
                  value={draft.name}
                  maxLength={adminMenuLimits.name}
                  autoComplete="off"
                  required
                  onChange={(event) => update("name", event.target.value)}
                  placeholder="e.g. Charred paneer tikka"
                  aria-invalid={!!errors.name || undefined}
                  aria-describedby={errors.name ? "admin-name-error" : undefined}
                ></Input>
                {errors.name && (
                  <p id="admin-name-error" className="text-body-small text-on-error-container">
                    {errors.name}
                  </p>
                )}
              </div>
              <div className="grid gap-6 sm:grid-cols-2">
                <div>
                  <AdminSelect
                    id="admin-item-category"
                    label="Category *"
                    value={draft.category}
                    options={adminMenuCategories.map((entry) => ({
                      value: entry.id,
                      label: entry.label,
                    }))}
                    onChange={(value) => update("category", value)}
                    invalid={!!errors.category}
                    describedBy={errors.category ? "admin-category-error" : undefined}
                  />
                  {errors.category && (
                    <p
                      id="admin-category-error"
                      className="mt-2 text-body-small text-on-error-container"
                    >
                      {errors.category}
                    </p>
                  )}
                </div>
                <div className="grid content-start gap-2">
                  <label htmlFor="admin-item-price" className="text-label-large font-semibold">
                    Base price (₹) *
                  </label>
                  <Input
                    id="admin-item-price"
                    name="price"
                    value={draft.price}
                    inputMode="numeric"
                    maxLength={6}
                    required
                    autoComplete="off"
                    onChange={(event) => update("price", event.target.value)}
                    placeholder="320"
                    aria-invalid={!!errors.price || undefined}
                    aria-describedby="admin-price-help"
                  ></Input>
                  <p
                    id="admin-price-help"
                    className={`text-body-small ${errors.price ? "text-on-error-container" : "text-muted-foreground"}`}
                  >
                    {errors.price ?? "Whole rupees · INR"}
                  </p>
                </div>
              </div>
              <TextareaField
                id="admin-item-short-description"
                label="Short description"
                optional
                value={draft.shortDescription}
                rows={3}
                maxLength={adminMenuLimits.shortDescription}
                onChange={(event) => update("shortDescription", event.target.value)}
                placeholder="A short, useful description of the dish."
                aria-invalid={!!errors.shortDescription || undefined}
                description={errors.shortDescription}
              ></TextareaField>
              <div className="grid gap-6 sm:grid-cols-2">
                <AdminSelect
                  label="Food type"
                  value={draft.dietaryLabel}
                  options={[
                    { value: "Vegetarian", label: "Vegetarian" },
                    { value: "Non-vegetarian", label: "Non-vegetarian" },
                  ]}
                  onChange={(value) =>
                    update("dietaryLabel", value as AdminMenuDraft["dietaryLabel"])
                  }
                />
                <AdminSelect
                  label="Spice level"
                  value={draft.spiceLabel}
                  options={[
                    { value: "Mild", label: "Mild" },
                    { value: "Medium", label: "Medium" },
                    { value: "Hot", label: "Hot" },
                  ]}
                  onChange={(value) => update("spiceLabel", value as AdminMenuDraft["spiceLabel"])}
                />
              </div>
              <AdminSelect
                label="Customer label"
                value={draft.customerLabel}
                options={adminMenuLabels.map((label) => ({
                  value: label,
                  label: label || "No label",
                }))}
                onChange={(value) => update("customerLabel", value)}
              />
              <TextareaField
                id="admin-item-full-description"
                label="Full description"
                optional
                value={draft.fullDescription}
                rows={4}
                maxLength={adminMenuLimits.fullDescription}
                onChange={(event) => update("fullDescription", event.target.value)}
                placeholder="Add ingredients, preparation details or helpful context."
                aria-invalid={!!errors.fullDescription || undefined}
                description={errors.fullDescription}
              ></TextareaField>
              <section
                aria-labelledby="admin-customer-preview"
                className="border-t border-border pt-6"
              >
                <h3
                  id="admin-customer-preview"
                  className="mb-4 flex items-center gap-2 text-label-large font-semibold"
                >
                  <IconEye aria-hidden="true" className="size-5" />
                  Customer preview
                </h3>
                <div className="flex flex-wrap items-start gap-4">
                  {image && (
                    <Image
                      src={image.src}
                      alt={image.alt}
                      width={96}
                      height={96}
                      className="size-24 rounded-md bg-muted object-contain p-2"
                    />
                  )}
                  <div className="min-w-0 flex-1 basis-40">
                    <p className="text-title-large font-bold wrap-anywhere">
                      {draft.name.trim() || "Your item name"}
                    </p>
                    <p className="mt-2 text-body-medium wrap-anywhere text-muted-foreground">
                      {draft.shortDescription || "Your short description will appear here."}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Badge
                        variant={((value: string) =>
                          value === "success" ||
                          value === "info" ||
                          value === "vegetarian" ||
                          value === "mild"
                            ? "secondary"
                            : value === "warning" || value === "medium"
                              ? "tertiary"
                              : value === "hot" || value === "nonVegetarian"
                                ? "destructive"
                                : value === "neutral"
                                  ? "outline"
                                  : "default")(
                          draft.dietaryLabel === "Vegetarian" ? "vegetarian" : "nonVegetarian",
                        )}
                      >
                        {draft.dietaryLabel}
                      </Badge>
                      {draft.customerLabel && (
                        <Badge variant={"outline"}>{draft.customerLabel}</Badge>
                      )}
                      <Badge
                        variant={((value: string) =>
                          value === "success" ||
                          value === "info" ||
                          value === "vegetarian" ||
                          value === "mild"
                            ? "secondary"
                            : value === "warning" || value === "medium"
                              ? "tertiary"
                              : value === "hot" || value === "nonVegetarian"
                                ? "destructive"
                                : value === "neutral"
                                  ? "outline"
                                  : "default")(
                          !draft.visible ? "neutral" : draft.available ? "success" : "warning",
                        )}
                      >
                        {!draft.visible ? "Hidden" : draft.available ? "Available" : "Sold out"}
                      </Badge>
                    </div>
                    <p className="mt-3 text-title-large font-bold">
                      {hasPrice ? (
                        <AdminValue value={Number(draft.price)} money />
                      ) : (
                        "Price not set"
                      )}
                    </p>
                    <p className="mt-2 text-body-small text-muted-foreground">{category?.label}</p>
                  </div>
                </div>
              </section>
            </div>
          </NativeM3CardContent>
        </NativeM3Card>
        <div className={styles.editorAside}>
          <NativeM3Card variant={"outlined"}>
            <NativeM3CardContent>
              <AdminPanelHeading
                title="Item photo"
                description="Optional. Upload a photo or choose from the local library."
              />
              {image ? (
                <div className="relative mb-4 aspect-4/3 overflow-hidden rounded-md bg-muted">
                  <Image
                    src={image.src}
                    alt={image.alt}
                    fill
                    sizes="(max-width: 1279px) 70vw, 400px"
                    className="object-contain p-5"
                  />
                </div>
              ) : (
                <p className="mb-4 text-body-medium text-muted-foreground">
                  This item will use a text-only layout until a photo is selected.
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                <Button type="button" onClick={() => setPhotoOpen(true)} variant={"outline"}>
                  <IconPhoto aria-hidden="true" />
                  {image ? "Change photo" : "Choose photo"}
                </Button>
                {image && (
                  <Button type="button" onClick={() => update("image", "")} variant={"ghost"}>
                    Remove photo
                  </Button>
                )}
              </div>
              <AdminImageUpload onImage={(src) => update("image", src)} />
              {errors.image && (
                <p className="mt-2 text-body-small text-on-error-container">{errors.image}</p>
              )}
              <p className="mt-4 text-body-small text-muted-foreground">
                File uploads will be connected during live development.
              </p>
            </NativeM3CardContent>
          </NativeM3Card>
          <NativeM3Card variant={"outlined"}>
            <NativeM3CardContent>
              <AdminPanelHeading
                title="Ordering rules"
                description="Changes take effect when you publish the item."
              />
              <div className="divide-y divide-border">
                <AdminRule
                  label="Available for ordering"
                  description="Allow new orders for this item."
                  checked={draft.available}
                  onChange={(value) => update("available", value)}
                />
                <AdminRule
                  label="Allow special instructions"
                  description="Show an optional note field on the item detail."
                  checked={draft.allowInstructions}
                  onChange={(value) => update("allowInstructions", value)}
                />
                <AdminRule
                  label="Show on customer menu"
                  description="Keep the item visible while guests browse."
                  checked={draft.visible}
                  onChange={(value) => update("visible", value)}
                />
              </div>
              <div className="mt-4 border-t border-border pt-5">
                <h3 className="text-label-large font-semibold">Options & add-ons</h3>
                <p className="mt-2 text-body-medium text-muted-foreground">
                  Configure simple choices and extras in the option editor after the first publish.
                </p>
                {item && (
                  <Button
                    type="button"
                    nativeButton={false}
                    render={
                      <Link href={`/admin/menu/options?item=${encodeURIComponent(item.id)}`} />
                    }
                    variant={"outline"}
                  >
                    Configure options & add-ons
                  </Button>
                )}
              </div>
            </NativeM3CardContent>
          </NativeM3Card>
          <NativeM3Alert variant={"default"} role={"status"}>
            {<IconDeviceFloppy className="size-5" />}
            <NativeM3AlertTitle>
              {savedDraft || !item ? "Draft item" : "Published preview item"}
            </NativeM3AlertTitle>
            <NativeM3AlertDescription>
              <p>
                {savedDraft || !item
                  ? "Saving a draft keeps these changes away from customers. Publish when the item is ready."
                  : "Customers and Floor Staff use the published version. Existing accepted orders keep their original details."}
              </p>
            </NativeM3AlertDescription>
          </NativeM3Alert>
        </div>
      </div>
      <div className={styles.saveBar}>
        <div>
          <p className="text-label-large font-semibold">
            {dirty
              ? "Unsaved changes"
              : savedDraft
                ? "Draft saved"
                : item
                  ? "Published in preview"
                  : "New draft"}
          </p>
          <p className="mt-1 text-body-small text-muted-foreground">
            Edits stay here while you navigate within Admin.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button type="button" onClick={leave} variant={"outline"}>
            Cancel
          </Button>
          <Button
            type="button"
            disabled={conflict || (!dirty && !!savedDraft)}
            onClick={() => save(false)}
            variant={"outline"}
          >
            <IconDeviceFloppy aria-hidden="true" />
            Save as draft
          </Button>
          <Button type="submit" disabled={conflict || (!dirty && !!item && !savedDraft)}>
            <IconCheck aria-hidden="true" />
            {item ? "Save & publish" : "Publish item"}
          </Button>
        </div>
      </div>
      <Dialog open={photoOpen} onOpenChange={setPhotoOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Choose a preview photo</DialogTitle>
            <DialogDescription>
              Existing local menu images. Select a photo that represents this dish, or keep the
              text-only layout.
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {adminMenuImages.map((photo) => (
              <NativeM3Item
                key={photo.src}
                render={
                  <button
                    type="button"
                    onClick={() => {
                      update("image", photo.src);
                      setPhotoOpen(false);
                    }}
                    aria-pressed={draft.image === photo.src}
                  />
                }
              >
                <Image
                  src={photo.src}
                  alt={photo.alt}
                  width={120}
                  height={90}
                  className="aspect-4/3 w-full object-contain"
                />
                <span className="text-body-small font-semibold">{photo.label}</span>
              </NativeM3Item>
            ))}
          </div>
          <DialogFooter>
            <DialogClose render={<Button variant={"outline"}></Button>}>Cancel</DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog
        open={discardAction !== null}
        onOpenChange={(open) => {
          if (!open) setDiscardAction(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {discardAction === "reload" ? "Load the latest item?" : "Discard unsaved changes?"}
            </DialogTitle>
            <DialogDescription>
              {discardAction === "reload"
                ? "This discards the unfinished form and any saved draft for this item, then loads the latest published item. The published menu is unchanged."
                : "Your unfinished form will be discarded. Save it as a draft first if you want to continue later."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button variant={"outline"}></Button>}>Keep editing</DialogClose>
            <Button onClick={discard} variant={"destructive"}>
              {discardAction === "reload" ? "Load latest item" : "Discard changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </form>
  );
}

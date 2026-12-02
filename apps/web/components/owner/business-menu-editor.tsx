"use client";

import { type ReactNode, useRef, useState } from "react";
import dynamic from "next/dynamic";

import { useHaptics } from "@workspace/ui/behavior/haptics";
import { Button } from "@workspace/ui/components/m3e/button";
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogTopBar,
} from "@workspace/ui/components/m3e/dialog";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Label } from "@workspace/ui/components/m3e/label";
import { MultiSelect } from "@workspace/ui/components/m3e/multi-select";
import { toast } from "@workspace/ui/components/m3e/sonner";
import { Switch } from "@workspace/ui/components/m3e/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@workspace/ui/components/m3e/tabs";
import { Typography } from "@workspace/ui/components/m3e/typography";

import { readPreviewImage } from "@/lib/admin-image";
import { type ChoiceCanvas, choiceCanvasSourceKey } from "@/lib/business-choice-canvas";
import { businessStartingPrice } from "@/lib/business-menu-options";
import { currencyDigits } from "@/lib/business-money";
import {
  type BusinessMenuDraft,
  isCustomMenuCategory,
  maxMenuPhotoCharacters,
  maxMenuPhotos,
  type MenuCategoryChange,
  menuItemPhotos,
  type SetupMenuDetails,
  validateBusinessMenu,
} from "@/lib/business-setup";

import { AuthField } from "@/components/auth/auth-field";

import { businessMenuLabelOptions } from "@/data/static/business-setup";
import { menuCategoryGroups } from "@/data/static/menu-categories";

import { BusinessMenuCardPreview } from "./business-menu-card-preview";
import { BusinessMenuCategoryField } from "./business-menu-category-field";
import canvasStyles from "./business-menu-choice-canvas.module.css";
import { BusinessMenuPhotos } from "./business-menu-photos";
import { BusinessMoneyValue } from "./business-money-value";
import { OwnerField } from "./owner-setup-fields";

const formId = "setup-menu-item-form";
const defaultCategory = "Uncategorized";
const BusinessMenuChoiceCanvas = dynamic(
  () => import("./business-menu-choice-canvas").then((module) => module.BusinessMenuChoiceCanvas),
  {
    loading: () => (
      <Typography className="px-4 pt-32" role="status">
        Opening customer choices…
      </Typography>
    ),
  },
);

const availabilitySettings = [
  {
    key: "visible",
    label: "Show on menu",
    enabled: "This item will appear on the menu after you save.",
    disabled: "This item will be hidden from guests after you save.",
  },
  {
    key: "available",
    label: "Available to order",
    enabled: "This item is marked available to order.",
    disabled: "This item is marked sold out.",
  },
  {
    key: "allowInstructions",
    label: "Allow preparation notes",
    enabled: "Preparation notes are enabled for this item.",
    disabled: "Preparation notes are disabled for this item.",
  },
] as const;

export function BusinessMenuEditor({
  open,
  onClose,
  draft,
  onChange,
  currency,
  errors,
  disabled,
  editing,
  onCancel,
  onSave,
  onBusyChange,
  categories,
  onCategoryChange,
  validation,
  saving,
}: {
  open: boolean;
  onClose: () => void;
  draft: BusinessMenuDraft;
  onChange: (draft: BusinessMenuDraft) => void;
  currency: string;
  errors: Record<string, string>;
  disabled: boolean;
  editing: boolean;
  onCancel?: () => void;
  onSave: (draft: BusinessMenuDraft) => void;
  onBusyChange: (busy: boolean) => void;
  categories: string[];
  onCategoryChange: (change: MenuCategoryChange) => boolean | Promise<boolean>;
  validation?: ReactNode;
  saving?: boolean;
}) {
  const [tab, setTab] = useState<"base" | "advanced">("base");
  const [canvasVisited, setCanvasVisited] = useState(false);
  const [workingCanvas, setWorkingCanvas] = useState<{
    sourceKey: string;
    graph: ChoiceCanvas;
    issue?: string;
  }>();
  const [canvasReview, setCanvasReview] = useState(0);
  const [preparingPhotos, setPreparingPhotos] = useState(false);
  const [photoError, setPhotoError] = useState<string>();
  const [createdCategories, setCreatedCategories] = useState<string[]>([]);
  const photoUpload = useRef(false);
  const { feedback } = useHaptics();
  const details = draft.details;
  const canvasDraft =
    workingCanvas?.sourceKey === choiceCanvasSourceKey(details.optionGroups)
      ? workingCanvas
      : undefined;
  const selectedCategory = draft.category || details.categories[0] || defaultCategory;
  const hasVariantPrice = details.optionGroups.some((group) => group.priceMode === "replace");
  const priceDecimalPlaces = currencyDigits(currency);
  const startingPrice = businessStartingPrice(details.optionGroups, currency);
  const blocked = disabled || preparingPhotos;
  const photos = menuItemPhotos(details);
  const savedCategories = [
    ...new Set([...categories, ...createdCategories, ...details.categories, selectedCategory]),
  ].filter(isCustomMenuCategory);
  const categoryGroups: { label: string; items: readonly string[]; custom?: boolean }[] = [
    { label: "General", items: [defaultCategory, "Other"] },
    { label: "Custom categories", items: savedCategories, custom: true },
    ...Object.entries(menuCategoryGroups).map(([label, items]) => ({ label, items })),
  ];

  function detail<K extends keyof SetupMenuDetails>(key: K, value: SetupMenuDetails[K]) {
    onChange({ ...draft, details: { ...details, [key]: value } });
  }

  function updatePhotos([image = "", ...galleryImages]: string[]) {
    setPhotoError(undefined);
    onChange({ ...draft, details: { ...details, image, galleryImages } });
  }

  async function choosePhotos(files: File[]) {
    if (!open || blocked || photoUpload.current || !files.length) return;
    if (files.length + photos.length > maxMenuPhotos) {
      setPhotoError(`Add up to ${maxMenuPhotos} photos.`);
      feedback("error");
      return;
    }
    photoUpload.current = true;
    setPreparingPhotos(true);
    onBusyChange(true);
    setPhotoError(undefined);
    try {
      const nextPhotos = [...photos];
      for (const file of files) {
        nextPhotos.push(await readPreviewImage(file));
      }
      if (nextPhotos.reduce((length, photo) => length + photo.length, 0) > maxMenuPhotoCharacters) {
        throw new Error("These photos are too large together. Try smaller images.");
      }
      updatePhotos(nextPhotos);
      feedback("success");
    } catch (cause) {
      setPhotoError(cause instanceof Error ? cause.message : "Choose another image.");
      feedback("error");
    } finally {
      photoUpload.current = false;
      setPreparingPhotos(false);
      onBusyChange(false);
    }
  }

  function itemToSave(): BusinessMenuDraft {
    const [image = "", ...galleryImages] = photos;
    return {
      ...draft,
      category: selectedCategory,
      price: startingPrice ?? draft.price,
      details: {
        ...details,
        image,
        galleryImages,
        categories: draft.category ? details.categories : [selectedCategory],
      },
    };
  }

  function save() {
    if (!open || blocked || photoUpload.current) return;
    if (canvasDraft?.issue) {
      setCanvasVisited(true);
      setTab("advanced");
      setCanvasReview((previous) => previous + 1);
      toast.error(canvasDraft.issue, { id: "menu-choice-canvas" });
      feedback("error");
      return;
    }
    feedback("tap");
    const item = itemToSave();
    const firstError = Object.keys(validateBusinessMenu(item, currency))[0];
    if (firstError) {
      const choiceError = /^(group-|optionGroups)/.test(firstError);
      if (choiceError) setCanvasVisited(true);
      setTab(choiceError ? "advanced" : "base");
    }
    onSave(item);
  }

  function jumpTo(id: string) {
    const heading = document.getElementById(id);
    if (!heading) return;
    heading.focus({ preventScroll: true });
    const scrollArea = heading.closest("[data-slot=dialog-body]");
    if (!scrollArea) return;
    scrollArea.scrollTop +=
      heading.getBoundingClientRect().top - scrollArea.getBoundingClientRect().top - 16;
  }

  return (
    <Dialog
      open={open}
      onOpenChangeComplete={(next) => {
        if (!next) {
          setTab("base");
          setCanvasVisited(false);
          setCanvasReview(0);
          setPhotoError(undefined);
          setCreatedCategories([]);
        }
      }}
      onOpenChange={(next, event) => {
        if (next) return;
        if (blocked || photoUpload.current) {
          event.cancel();
          return;
        }
        feedback("tap");
        onClose();
      }}
    >
      <DialogContent
        variant="fullscreen"
        className={`overflow-hidden pt-[env(safe-area-inset-top)] ${tab === "base" ? "pb-[env(safe-area-inset-bottom)]" : ""}`}
        initialFocus={(type) =>
          type === "touch" ? true : document.getElementById("setup-menu-details")
        }
        aria-busy={blocked || undefined}
      >
        <Tabs
          className="min-h-0 flex-1 gap-0"
          value={tab}
          onValueChange={(value, event) => {
            if ((value !== "base" && value !== "advanced") || value === tab) return;
            if (blocked) {
              event.cancel();
              return;
            }
            if (value === "advanced") setCanvasVisited(true);
            setTab(value);
            feedback("selection");
          }}
        >
          <DialogTopBar
            divider
            className="grid h-auto min-h-14 grid-cols-[minmax(0,1fr)_auto] items-center p-2 sm:px-6 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]"
          >
            <DialogTitle className="min-w-0 wrap-anywhere">
              {tab === "advanced" ? (
                <>
                  <Typography as="span" variant="B2" className="sm:hidden">
                    {editing ? "Edit item" : "New item"}
                  </Typography>
                  <Typography as="span" variant="B2" className="hidden sm:inline">
                    {editing ? "Edit menu item" : "Create menu item"}
                  </Typography>
                </>
              ) : editing ? (
                "Edit menu item"
              ) : (
                "Create menu item"
              )}
            </DialogTitle>
            <TabsList
              variant="segmented"
              size="sm"
              aria-label="Menu item settings"
              className="col-span-2 row-start-2 justify-self-center md:col-span-1 md:col-start-2 md:row-start-1"
            >
              <TabsTrigger value="base" type="button" aria-label="Item details">
                <Icon name="assignment" data-icon="inline-start" className="size-5" />
                <span className="hidden min-[22rem]:inline">Item details</span>
                <span className="min-[22rem]:hidden">Details</span>
              </TabsTrigger>
              <TabsTrigger value="advanced" type="button">
                <Icon name="tune" data-icon="inline-start" className="size-5" />
                Customer choices
              </TabsTrigger>
            </TabsList>
            <div className="col-start-2 row-start-1 grid auto-cols-max grid-flow-col items-center gap-2 justify-self-end md:col-start-3">
              <Button type="submit" size="xs" form={formId} disabled={blocked}>
                <Icon name="check" aria-hidden="true" className="hidden sm:block" />
                {saving ? "Saving item…" : editing ? "Save changes" : "Add to menu"}
              </Button>
              <DialogClose
                render={
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label="Close menu item editor"
                    disabled={blocked}
                  />
                }
              >
                <Icon name="close" aria-hidden="true" />
              </DialogClose>
            </div>
          </DialogTopBar>
          <DialogBody
            className={
              tab === "advanced"
                ? "flex flex-col overflow-clip border-0 group-data-[variant=fullscreen]/dialog:p-0"
                : "overscroll-contain"
            }
          >
            <div
              className={
                tab === "base"
                  ? "mx-auto grid w-full max-w-3xl grid-cols-1 items-start gap-6 lg:max-w-280 lg:grid-cols-[minmax(0,1fr)_19rem] lg:gap-8"
                  : "flex min-h-0 min-w-0 flex-1 flex-col"
              }
            >
              <div
                className={tab === "advanced" ? "flex min-h-0 min-w-0 flex-1 flex-col" : "min-w-0"}
              >
                <form
                  id={formId}
                  noValidate
                  className={
                    tab === "advanced"
                      ? "relative flex min-h-0 min-w-0 flex-1 flex-col"
                      : "grid w-full min-w-0 grid-cols-1 gap-6 pt-2 pb-4"
                  }
                  onClick={(event) => {
                    const button =
                      event.target instanceof Element ? event.target.closest("button") : null;
                    if (
                      button &&
                      !button.disabled &&
                      button.type !== "submit" &&
                      button.getAttribute("role") !== "tab"
                    )
                      feedback("tap");
                  }}
                  onSubmit={(event) => {
                    event.preventDefault();
                    save();
                  }}
                >
                  {validation}
                  {(onCancel || tab === "base") && (
                    <div
                      className={
                        tab === "advanced"
                          ? canvasStyles.editorNavigation
                          : `grid items-center gap-2 ${onCancel ? "" : "lg:hidden"}`
                      }
                    >
                      {onCancel && (
                        <Button
                          type="button"
                          variant={tab === "advanced" ? "elevated" : "text"}
                          disabled={blocked}
                          className="justify-self-start"
                          aria-label="Discard changes"
                          onClick={(event) => {
                            event.stopPropagation();
                            setWorkingCanvas(undefined);
                            onCancel();
                          }}
                        >
                          {tab === "advanced" ? "Discard" : "Discard changes"}
                        </Button>
                      )}
                      {tab === "base" && (
                        <div className="flex flex-wrap gap-1 lg:hidden">
                          <Button
                            type="button"
                            variant="text"
                            onClick={() => jumpTo("setup-menu-availability")}
                          >
                            Availability
                          </Button>
                          <Button
                            type="button"
                            variant="text"
                            onClick={() => jumpTo("setup-menu-preview")}
                          >
                            Preview
                          </Button>
                        </div>
                      )}
                    </div>
                  )}
                  <TabsContent value="base" keepMounted>
                    <fieldset disabled={blocked} className="min-w-0">
                      <section
                        aria-labelledby="setup-menu-details"
                        className="grid min-w-0 grid-cols-1 gap-5"
                      >
                        <Typography
                          as="h2"
                          variant="H2"
                          id="setup-menu-details"
                          tabIndex={-1}
                          className="scroll-mt-4 text-on-surface"
                        >
                          Item details
                        </Typography>
                        <BusinessMenuPhotos
                          photos={photos}
                          disabled={blocked}
                          preparing={preparingPhotos}
                          error={photoError || errors.image || errors.galleryImages}
                          onSelect={(files) => void choosePhotos(files)}
                          onChange={updatePhotos}
                        />
                        <OwnerField
                          id="setup-name"
                          label="Item name"
                          leftIcon={<Icon name="restaurant" />}
                          value={draft.name}
                          maxLength={80}
                          required
                          error={errors.name}
                          placeholder="Falafel wrap"
                          onChange={(event) => onChange({ ...draft, name: event.target.value })}
                        />
                        <div className="grid min-w-0 items-start gap-5 sm:grid-cols-2">
                          <AuthField id="setup-category" label="Category" error={errors.category}>
                            <BusinessMenuCategoryField
                              id="setup-category"
                              value={selectedCategory}
                              groups={categoryGroups}
                              disabled={blocked}
                              error={errors.category}
                              onChange={async (change) => {
                                if (!(await onCategoryChange(change))) return false;
                                setCreatedCategories([]);
                                feedback("success");
                                return true;
                              }}
                              onSelect={(category) => {
                                if (
                                  !categoryGroups.some((group) => group.items.includes(category))
                                ) {
                                  setCreatedCategories((previous) => [...previous, category]);
                                }
                                feedback("selection");
                                onChange({
                                  ...draft,
                                  category,
                                  details: {
                                    ...details,
                                    categories: [
                                      category,
                                      ...details.categories.filter(
                                        (entry) =>
                                          entry !== draft.category &&
                                          entry.toLowerCase() !== category.toLowerCase(),
                                      ),
                                    ].slice(0, 5),
                                  },
                                });
                              }}
                            />
                          </AuthField>
                          <MultiSelect
                            id="setup-tags"
                            label="Menu labels"
                            options={businessMenuLabelOptions}
                            value={details.tags}
                            onValueChange={(labels) => detail("tags", labels)}
                            placeholder="Choose labels"
                            leadingIcon={<Icon name="checklist" />}
                            description="Choose up to 2 labels."
                            error={errors.tags}
                            disabled={blocked}
                            maxSelected={2}
                          />
                        </div>
                        {hasVariantPrice ? (
                          <div className="grid gap-1">
                            <Typography
                              as="h3"
                              variant="S2"
                              id="setup-price"
                              tabIndex={-1}
                              className="text-on-surface"
                            >
                              Starting price
                            </Typography>
                            <Typography variant="B2" className="text-on-surface">
                              {startingPrice === null ? (
                                "Set the full prices in Customer choices."
                              ) : (
                                <BusinessMoneyValue
                                  amount={Number(startingPrice)}
                                  currency={currency}
                                />
                              )}
                            </Typography>
                            <Typography variant="Caption">
                              Guests see the lowest price in the group that sets the item price.
                            </Typography>
                            {errors.price && (
                              <Typography variant="B2" tone="error" role="alert">
                                {errors.price}
                              </Typography>
                            )}
                          </div>
                        ) : (
                          <OwnerField
                            id="setup-price"
                            label={`Price (${currency})`}
                            variant="price"
                            priceDisplay="decimal"
                            placeholder={(150).toFixed(priceDecimalPlaces)}
                            value={draft.price}
                            maxLength={16}
                            required
                            error={errors.price}
                            hint={
                              priceDecimalPlaces
                                ? `Up to ${priceDecimalPlaces} decimal places.`
                                : "Enter a whole number."
                            }
                            onChange={(event) => onChange({ ...draft, price: event.target.value })}
                            onPriceCommit={({ amount }) => {
                              if (amount !== draft.price) onChange({ ...draft, price: amount });
                            }}
                          />
                        )}
                        <OwnerField
                          id="setup-shortDescription"
                          label="Menu description (optional)"
                          multiline
                          leftIcon={<Icon name="material-symbols:description-outline" />}
                          value={details.shortDescription}
                          maxLength={90}
                          error={errors.shortDescription}
                          placeholder="Crispy falafel, hummus and fresh salad"
                          onChange={(event) => detail("shortDescription", event.target.value)}
                        />
                      </section>
                    </fieldset>
                  </TabsContent>
                  <TabsContent value="advanced" className="min-h-0" keepMounted>
                    <fieldset disabled={blocked} className="h-full min-h-0 min-w-0">
                      {canvasVisited && (
                        <BusinessMenuChoiceCanvas
                          groups={details.optionGroups}
                          currency={currency}
                          errors={errors}
                          itemName={draft.name}
                          basePrice={draft.price}
                          startingPrice={startingPrice}
                          blocked={blocked}
                          reviewRequest={canvasReview}
                          hasDiscardAction={!!onCancel}
                          initialCanvas={canvasDraft?.graph}
                          onChange={(groups, graph, issue) => {
                            setWorkingCanvas({
                              sourceKey: choiceCanvasSourceKey(groups),
                              graph,
                              issue,
                            });
                            detail("optionGroups", groups);
                          }}
                        />
                      )}
                    </fieldset>
                  </TabsContent>
                </form>
              </div>
              {tab === "base" && (
                <div className="grid w-full max-w-76 min-w-0 gap-6 justify-self-center lg:mt-4">
                  <BusinessMenuCardPreview
                    draft={draft}
                    category={selectedCategory}
                    currency={currency}
                    price={hasVariantPrice ? startingPrice : draft.price}
                    fromPrice={hasVariantPrice}
                  />
                  <section
                    aria-labelledby="setup-menu-availability"
                    className="grid min-w-0 gap-2 rounded-lg bg-surface-container-low p-4"
                  >
                    <Typography
                      as="h2"
                      variant="S2"
                      id="setup-menu-availability"
                      tabIndex={-1}
                      className="scroll-mt-4 text-on-surface"
                    >
                      Availability
                    </Typography>
                    <div className="divide-y divide-outline-variant">
                      {availabilitySettings.map(({ key, label, enabled, disabled }) => (
                        <div
                          key={key}
                          className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 py-3"
                        >
                          <div className="min-w-0">
                            <Label htmlFor={`setup-${key}`}>{label}</Label>
                          </div>
                          <Switch
                            id={`setup-${key}`}
                            icons
                            checked={details[key]}
                            disabled={blocked}
                            onCheckedChange={(checked) => {
                              detail(key, checked);
                              feedback("selection");
                              toast.info(checked ? enabled : disabled, {
                                id: "menu-item-availability",
                              });
                            }}
                          />
                        </div>
                      ))}
                    </div>
                  </section>
                </div>
              )}
            </div>
          </DialogBody>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}

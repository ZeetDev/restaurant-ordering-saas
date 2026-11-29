"use client";

import { type ReactNode, useRef, useState } from "react";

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

import { readPreviewImage } from "@/lib/admin-image";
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
import { BusinessMenuChoices } from "./business-menu-choices";
import { BusinessMenuGuestPreview } from "./business-menu-guest-preview";
import { BusinessMenuPhotos } from "./business-menu-photos";
import { BusinessMoneyValue } from "./business-money-value";
import { OwnerField } from "./owner-setup-fields";

const formId = "setup-menu-item-form";
const defaultCategory = "Uncategorized";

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
  const [preparingPhotos, setPreparingPhotos] = useState(false);
  const [photoError, setPhotoError] = useState<string>();
  const [createdCategories, setCreatedCategories] = useState<string[]>([]);
  const photoUpload = useRef(false);
  const { feedback } = useHaptics();
  const details = draft.details;
  const selectedCategory = draft.category || details.categories[0] || defaultCategory;
  const hasVariantPrice = details.optionGroups.some((group) => group.priceMode === "replace");
  const startingPrice = businessStartingPrice(details.optionGroups, currency);
  const blocked = disabled || preparingPhotos;
  const photos = menuItemPhotos(details);
  const tryingChoices = tab === "advanced" && details.optionGroups.length > 0;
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
    feedback("tap");
    const item = itemToSave();
    const firstError = Object.keys(validateBusinessMenu(item, currency))[0];
    if (firstError) {
      setTab(/^(group-|optionGroups)/.test(firstError) ? "advanced" : "base");
    }
    onSave(item);
  }

  function jumpTo(id: string) {
    const heading = document.getElementById(id);
    if (!heading) return;
    heading.focus({ preventScroll: true });
    const sidebar = heading.closest("[data-menu-editor-sidebar]");
    const scrollArea =
      sidebar && sidebar.scrollHeight > sidebar.clientHeight
        ? sidebar
        : heading.closest("[data-slot=dialog-body]");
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
        className="overflow-hidden pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]"
        initialFocus={(type) =>
          type === "touch" ? true : document.getElementById("setup-menu-details")
        }
        aria-busy={blocked || undefined}
      >
        <DialogTopBar divider className="h-auto min-h-14 py-2">
          <DialogTitle className="min-w-0 wrap-anywhere">
            {editing ? "Edit menu item" : "Create menu item"}
          </DialogTitle>
          <Button type="submit" form={formId} disabled={blocked} className="shrink-0">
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
        </DialogTopBar>
        <DialogBody className="overscroll-contain">
          <div className="mx-auto grid w-full max-w-3xl grid-cols-1 items-start gap-6 lg:max-w-280 lg:grid-cols-[minmax(0,1fr)_19rem] lg:gap-8">
            <div className="min-w-0">
              <form
                id={formId}
                noValidate
                className="mx-auto grid w-full max-w-3xl grid-cols-1 gap-6 py-4"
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
                <Tabs
                  value={tab}
                  onValueChange={(value, event) => {
                    if ((value !== "base" && value !== "advanced") || value === tab) return;
                    if (blocked) {
                      event.cancel();
                      return;
                    }
                    setTab(value);
                    feedback("selection");
                  }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <TabsList variant="segmented" aria-label="Menu item settings">
                      <TabsTrigger value="base" type="button">
                        Item details
                      </TabsTrigger>
                      <TabsTrigger value="advanced" type="button">
                        Customer choices
                      </TabsTrigger>
                    </TabsList>
                    {onCancel && (
                      <Button
                        type="button"
                        variant="text"
                        disabled={blocked}
                        onClick={(event) => {
                          event.stopPropagation();
                          onCancel();
                        }}
                      >
                        Discard changes
                      </Button>
                    )}
                    <div className="flex flex-wrap gap-1 lg:hidden">
                      <Button
                        type="button"
                        variant="text"
                        onClick={() => jumpTo("setup-menu-availability")}
                      >
                        Availability
                      </Button>
                      {!tryingChoices && (
                        <Button
                          type="button"
                          variant="text"
                          onClick={() => jumpTo("setup-menu-preview")}
                        >
                          Preview
                        </Button>
                      )}
                    </div>
                  </div>
                  <TabsContent value="base" keepMounted>
                    <fieldset disabled={blocked} className="min-w-0">
                      <section
                        aria-labelledby="setup-menu-details"
                        className="grid min-w-0 grid-cols-1 gap-5"
                      >
                        <h2
                          id="setup-menu-details"
                          tabIndex={-1}
                          className="scroll-mt-4 text-headline-small text-on-surface"
                        >
                          Item details
                        </h2>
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
                            label="Label"
                            options={businessMenuLabelOptions}
                            value={details.tags}
                            onValueChange={(labels) => detail("tags", labels)}
                            placeholder="Select or create labels"
                            description="Choose up to 2 labels."
                            error={errors.tags}
                            disabled={blocked}
                            maxSelected={2}
                          />
                        </div>
                        {hasVariantPrice ? (
                          <div className="grid gap-1">
                            <h3
                              id="setup-price"
                              tabIndex={-1}
                              className="text-label-large text-on-surface"
                            >
                              Starting price
                            </h3>
                            <p className="text-body-medium text-on-surface">
                              {startingPrice === null ? (
                                "Enter the full prices under Customer choices."
                              ) : (
                                <BusinessMoneyValue
                                  amount={Number(startingPrice)}
                                  currency={currency}
                                />
                              )}
                            </p>
                            <p className="text-body-small">
                              Calculated from the lowest price in the group that sets the item
                              price.
                            </p>
                            {errors.price && (
                              <p className="text-body-small text-error" role="alert">
                                {errors.price}
                              </p>
                            )}
                          </div>
                        ) : (
                          <OwnerField
                            id="setup-price"
                            label={`Price (${currency})`}
                            inputMode="decimal"
                            value={draft.price}
                            maxLength={16}
                            required
                            error={errors.price}
                            hint={
                              currencyDigits(currency)
                                ? `Up to ${currencyDigits(currency)} decimal places.`
                                : "Enter a whole amount."
                            }
                            onChange={(event) => onChange({ ...draft, price: event.target.value })}
                          />
                        )}
                        <OwnerField
                          id="setup-shortDescription"
                          label="Menu description (optional)"
                          multiline
                          value={details.shortDescription}
                          maxLength={90}
                          error={errors.shortDescription}
                          placeholder="Crispy falafel, hummus and fresh salad"
                          onChange={(event) => detail("shortDescription", event.target.value)}
                        />
                      </section>
                    </fieldset>
                  </TabsContent>
                  <TabsContent value="advanced" keepMounted>
                    <fieldset disabled={blocked} className="min-w-0">
                      <BusinessMenuChoices
                        groups={details.optionGroups}
                        currency={currency}
                        errors={errors}
                        onChange={(groups) => detail("optionGroups", groups)}
                        onPreview={() => jumpTo("setup-menu-choice-preview")}
                      />
                    </fieldset>
                  </TabsContent>
                </Tabs>
              </form>
            </div>
            <div
              data-menu-editor-sidebar={tryingChoices ? "" : undefined}
              className="grid w-full max-w-76 min-w-0 gap-6 justify-self-center lg:mt-4 lg:data-menu-editor-sidebar:sticky lg:data-menu-editor-sidebar:top-0 lg:data-menu-editor-sidebar:max-h-[calc(100dvh-6rem)] lg:data-menu-editor-sidebar:overflow-y-auto lg:data-menu-editor-sidebar:overscroll-contain"
            >
              {details.optionGroups.length > 0 && (
                <div hidden={!tryingChoices}>
                  <BusinessMenuGuestPreview
                    name={draft.name}
                    groups={details.optionGroups}
                    currency={currency}
                    basePrice={draft.price}
                    startingPrice={startingPrice}
                    onBack={() => jumpTo("menu-choices-title")}
                  />
                </div>
              )}
              {!tryingChoices && (
                <BusinessMenuCardPreview
                  draft={draft}
                  category={selectedCategory}
                  currency={currency}
                  price={hasVariantPrice ? startingPrice : draft.price}
                  fromPrice={hasVariantPrice}
                />
              )}
              <section
                aria-labelledby="setup-menu-availability"
                className="grid min-w-0 gap-2 rounded-lg bg-surface-container-low p-4"
              >
                <h2
                  id="setup-menu-availability"
                  tabIndex={-1}
                  className="scroll-mt-4 text-title-medium text-on-surface"
                >
                  Availability
                </h2>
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
          </div>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}

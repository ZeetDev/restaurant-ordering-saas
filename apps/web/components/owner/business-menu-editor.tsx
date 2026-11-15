"use client";

import { useState } from "react";
import Image from "next/image";

import { Badge } from "@workspace/ui/components/m3e/badge";
import { Button } from "@workspace/ui/components/m3e/button";
import { Checkbox as NativeM3Checkbox } from "@workspace/ui/components/m3e/checkbox";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Input } from "@workspace/ui/components/m3e/input";
import { NativeSelectOption as NativeM3SelectOption } from "@workspace/ui/components/m3e/native-select";

import { readPreviewImage } from "@/lib/admin-image";
import { currencyDigits, parseBusinessPrice } from "@/lib/business-money";
import { type BusinessMenuDraft, type SetupMenuDetails } from "@/lib/business-setup";

import { AdminRule, AdminSelect } from "@/components/admin/admin-ui";

import { BusinessMoneyValue } from "./business-money-value";
import { OwnerField, SetupValue } from "./owner-setup-fields";

export function BusinessMenuEditor({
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
}: {
  draft: BusinessMenuDraft;
  onChange: (draft: BusinessMenuDraft) => void;
  currency: string;
  errors: Record<string, string>;
  disabled: boolean;
  editing: boolean;
  onCancel: () => void;
  onSave: () => void;
  onBusyChange: (busy: boolean) => void;
  categories: string[];
}) {
  const [imageBusy, setImageBusy] = useState(false);
  const [imageError, setImageError] = useState("");
  const details = draft.details;
  function detail<K extends keyof SetupMenuDetails>(key: K, value: SetupMenuDetails[K]) {
    onChange({ ...draft, details: { ...details, [key]: value } });
  }
  function groupChange(index: number, patch: Partial<SetupMenuDetails["optionGroups"][number]>) {
    detail(
      "optionGroups",
      details.optionGroups.map((group, i) => (i === index ? { ...group, ...patch } : group)),
    );
  }
  const priceMinor = parseBusinessPrice(draft.price, currency);
  return (
    <form
      noValidate
      className="grid min-w-0 gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        if (!disabled && !imageBusy) onSave();
      }}
    >
      <fieldset disabled={disabled || imageBusy} className="grid min-w-0 gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-title-large font-bold">
            {editing ? "Edit menu item" : "Add a menu item"}
          </h2>
          <Badge variant={"outline"}>{editing ? "Editing saved item" : "New item"}</Badge>
        </div>
        <OwnerField
          id="setup-name"
          label="Item name"
          value={draft.name}
          maxLength={80}
          required
          error={errors.name}
          onChange={(event) => onChange({ ...draft, name: event.target.value })}
          placeholder="For example, Flat white or Falafel wrap"
        />
        <div className="grid min-w-0 gap-5 sm:grid-cols-2">
          <OwnerField
            id="setup-category"
            label="Category"
            value={draft.category}
            maxLength={60}
            list="setup-menu-categories"
            required
            error={errors.category}
            hint="Choose an existing category or type a new one."
            onChange={(event) => onChange({ ...draft, category: event.target.value })}
          />
          <datalist id="setup-menu-categories">
            {categories.map((category) => (
              <NativeM3SelectOption key={category} value={category} />
            ))}
          </datalist>
          <OwnerField
            id="setup-price"
            label={`Base price (${currency})`}
            inputMode="decimal"
            value={draft.price}
            maxLength={16}
            required
            error={errors.price}
            hint={
              currencyDigits(currency) === 0
                ? "This currency uses whole amounts."
                : `Up to ${currencyDigits(currency)} decimal places.`
            }
            onChange={(event) => onChange({ ...draft, price: event.target.value })}
          />
        </div>
        <OwnerField
          id="setup-shortDescription"
          label="Short description"
          multiline
          value={details.shortDescription}
          maxLength={90}
          error={errors.shortDescription}
          hint="A short description helps guests decide."
          onChange={(event) => detail("shortDescription", event.target.value)}
        />
        <details
          className="rounded-md border border-border p-5"
          open={!!details.image || !!errors.image || !!errors.fullDescription || undefined}
        >
          <summary className="min-h-11 cursor-pointer content-center rounded-full text-label-large font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring">
            Photo & item details
          </summary>
          <div className="mt-5 grid gap-5">
            <p className="text-body-medium text-muted-foreground">
              Optional, just like in your menu manager. Add a photo, dietary information and a
              little more detail.
            </p>
            {details.image && (
              <div className="flex flex-wrap items-center gap-4">
                <Image
                  src={details.image}
                  alt={draft.name || "Menu item photo"}
                  width={160}
                  height={120}
                  unoptimized={details.image.startsWith("data:")}
                  className="h-30 w-40 rounded-md bg-muted object-cover"
                />
                <Button type="button" onClick={() => detail("image", "")} variant={"ghost"}>
                  Remove photo
                </Button>
              </div>
            )}
            <label className="grid gap-2 text-label-large font-semibold">
              <span className="flex items-center gap-2">
                <Icon name="image" aria-hidden="true" className="size-5" />
                {details.image ? "Change photo" : "Upload item photo"}
              </span>
              <Input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                disabled={imageBusy || disabled}
                onChange={async (event) => {
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  if (!file) return;
                  setImageBusy(true);
                  onBusyChange(true);
                  setImageError("");
                  try {
                    detail("image", await readPreviewImage(file));
                  } catch (cause) {
                    setImageError(cause instanceof Error ? cause.message : "Choose another image.");
                  } finally {
                    setImageBusy(false);
                    onBusyChange(false);
                  }
                }}
              ></Input>
            </label>
            <p className="text-body-small text-muted-foreground">
              PNG, JPEG or WebP, up to 5 MB. Leave this empty for a text-only menu item.
            </p>
            {(imageBusy || imageError || errors.image) && (
              <p
                role={imageError ? "alert" : "status"}
                className="text-body-medium text-on-error-container"
              >
                {imageBusy ? "Preparing your image…" : imageError || errors.image}
              </p>
            )}
            <div className="grid gap-5 sm:grid-cols-2">
              <AdminSelect
                label="Food type"
                value={details.dietaryLabel}
                options={["Vegetarian", "Vegan", "Non-vegetarian", "Not specified"].map(
                  (value) => ({ value, label: value }),
                )}
                onChange={(value) =>
                  detail("dietaryLabel", value as SetupMenuDetails["dietaryLabel"])
                }
              />
              <AdminSelect
                label="Spice level"
                value={details.spiceLabel}
                options={["Mild", "Medium", "Hot", "Not specified"].map((value) => ({
                  value,
                  label: value,
                }))}
                onChange={(value) => detail("spiceLabel", value as SetupMenuDetails["spiceLabel"])}
              />
            </div>
            <OwnerField
              id="setup-customerLabel"
              label="Menu label"
              value={details.customerLabel}
              maxLength={30}
              placeholder="For example, Bestseller"
              onChange={(event) => detail("customerLabel", event.target.value)}
            />
            <OwnerField
              id="setup-fullDescription"
              label="Full description"
              multiline
              value={details.fullDescription}
              maxLength={240}
              onChange={(event) => detail("fullDescription", event.target.value)}
              hint="Ingredients, preparation or other details your guests should know."
            />
          </div>
        </details>
        <details
          className="rounded-md border border-border p-5"
          open={details.optionGroups.length > 0 || undefined}
        >
          <summary className="min-h-11 cursor-pointer content-center rounded-full text-label-large font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring">
            Options & add-ons{" "}
            {details.optionGroups.length > 0 && (
              <span className="ml-2 text-muted-foreground">
                (<SetupValue value={details.optionGroups.length} />)
              </span>
            )}
          </summary>
          <div className="mt-5 grid gap-5">
            <p className="text-body-medium text-muted-foreground">
              Let guests choose a size or add an extra. Prices here are added to the base price; use
              0 for an included choice.
            </p>
            {details.optionGroups.map((group, index) => (
              <section
                key={group.id}
                className="grid min-w-0 gap-4 border-t border-border pt-5"
                aria-label={`Option group ${index + 1}`}
              >
                <div className="flex items-end gap-3">
                  <div className="min-w-0 flex-1">
                    <OwnerField
                      id={`setup-group-${index}-name`}
                      label="Option group name"
                      value={group.name}
                      maxLength={60}
                      error={errors[`group-${index}-name`]}
                      placeholder="For example, Size or Extras"
                      onChange={(event) => groupChange(index, { name: event.target.value })}
                    />
                  </div>
                  <Button
                    type="button"
                    aria-label={`Remove ${group.name || "option group"}`}
                    onClick={() =>
                      detail(
                        "optionGroups",
                        details.optionGroups.filter((entry) => entry.id !== group.id),
                      )
                    }
                    variant={"ghost"}
                    size={"icon"}
                  >
                    <Icon name="delete" aria-hidden="true" />
                  </Button>
                </div>
                <div className="flex flex-wrap gap-x-8 gap-y-2">
                  <label className="flex min-h-11 cursor-pointer items-center gap-3 text-body-medium">
                    <NativeM3Checkbox
                      checked={group.required}
                      onCheckedChange={(checked) => groupChange(index, { required: checked })}
                    />
                    Required choice
                  </label>
                  <label className="flex min-h-11 cursor-pointer items-center gap-3 text-body-medium">
                    <NativeM3Checkbox
                      checked={group.multiple}
                      onCheckedChange={(checked) => groupChange(index, { multiple: checked })}
                    />
                    Allow multiple choices
                  </label>
                </div>
                {group.choices.map((choice, choiceIndex) => (
                  <div
                    key={choice.id}
                    className="grid min-w-0 grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto] items-start gap-3"
                  >
                    <OwnerField
                      id={`setup-group-${index}-choice-${choiceIndex}-label`}
                      label="Choice"
                      maxLength={60}
                      value={choice.label}
                      error={errors[`group-${index}-choice-${choiceIndex}-label`]}
                      onChange={(event) =>
                        groupChange(index, {
                          choices: group.choices.map((row) =>
                            row.id === choice.id ? { ...row, label: event.target.value } : row,
                          ),
                        })
                      }
                    />
                    <OwnerField
                      id={`setup-group-${index}-choice-${choiceIndex}-price`}
                      label={`Extra (${currency})`}
                      inputMode="decimal"
                      maxLength={16}
                      value={choice.price}
                      error={errors[`group-${index}-choice-${choiceIndex}-price`]}
                      onChange={(event) =>
                        groupChange(index, {
                          choices: group.choices.map((row) =>
                            row.id === choice.id ? { ...row, price: event.target.value } : row,
                          ),
                        })
                      }
                    />
                    <Button
                      type="button"
                      aria-label={`Remove ${choice.label || "choice"}`}
                      onClick={() =>
                        groupChange(index, {
                          choices: group.choices.filter((row) => row.id !== choice.id),
                        })
                      }
                      variant={"ghost"}
                      size={"icon"}
                    >
                      <Icon name="delete" aria-hidden="true" />
                    </Button>
                  </div>
                ))}
                <Button
                  type="button"
                  disabled={group.choices.length >= 12}
                  onClick={() =>
                    groupChange(index, {
                      choices: [
                        ...group.choices,
                        { id: crypto.randomUUID(), label: "", price: "0" },
                      ],
                    })
                  }
                  variant={"ghost"}
                >
                  <Icon name="add" aria-hidden="true" />
                  Add a choice
                </Button>
              </section>
            ))}
            <Button
              type="button"
              disabled={details.optionGroups.length >= 8}
              onClick={() =>
                detail("optionGroups", [
                  ...details.optionGroups,
                  {
                    id: crypto.randomUUID(),
                    name: "",
                    required: false,
                    multiple: false,
                    choices: [{ id: crypto.randomUUID(), label: "", price: "0" }],
                  },
                ])
              }
              variant={"outline"}
            >
              <Icon name="add" aria-hidden="true" />
              Add an option group
            </Button>
          </div>
        </details>
        <details className="rounded-md border border-border p-5">
          <summary className="min-h-11 cursor-pointer content-center rounded-full text-label-large font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring">
            Availability & ordering
          </summary>
          <div className="mt-3 divide-y divide-border">
            <AdminRule
              label="Available for ordering"
              description="Turn off for items that are sold out."
              checked={details.available}
              onChange={(value) => detail("available", value)}
            />
            <AdminRule
              label="Show on the menu"
              description="Keep this item visible when guests browse."
              checked={details.visible}
              onChange={(value) => detail("visible", value)}
            />
            <AdminRule
              label="Allow special instructions"
              description="Let guests add a preparation note."
              checked={details.allowInstructions}
              onChange={(value) => detail("allowInstructions", value)}
            />
          </div>
        </details>
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-5">
          <div>
            <p className="text-body-small text-muted-foreground">Base price preview</p>
            <p className="mt-2 text-title-large font-bold">
              {priceMinor !== null ? (
                <BusinessMoneyValue
                  amount={priceMinor / 10 ** currencyDigits(currency)}
                  currency={currency}
                />
              ) : (
                "Add a price"
              )}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            {editing && (
              <Button type="button" onClick={onCancel} variant={"ghost"}>
                Cancel editing
              </Button>
            )}
            <Button type="submit" disabled={disabled || imageBusy}>
              <Icon name="check" aria-hidden="true" />
              {editing ? "Save item changes" : "Add to menu"}
            </Button>
          </div>
        </div>
      </fieldset>
    </form>
  );
}

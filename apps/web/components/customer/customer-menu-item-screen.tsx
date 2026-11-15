"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";

import { QuantityControl } from "@workspace/ui/behavior/quantity-control";
import { SlidingNumber } from "@workspace/ui/behavior/sliding-number";
import { TextareaField } from "@workspace/ui/behavior/textarea-field";
import { Badge } from "@workspace/ui/components/m3e/badge";
import { Button } from "@workspace/ui/components/m3e/button";
import {
  Card as NativeM3Card,
  CardContent as NativeM3CardContent,
} from "@workspace/ui/components/m3e/card";
import {
  Carousel,
  CarouselContent as NativeM3CarouselContent,
  CarouselItem as NativeM3CarouselItem,
} from "@workspace/ui/components/m3e/carousel";
import { Checkbox } from "@workspace/ui/components/m3e/checkbox";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@workspace/ui/components/m3e/field";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { RadioGroup, RadioGroupItem } from "@workspace/ui/components/m3e/radio-group";

import { useCustomerCart, useCustomerMenu } from "@/lib/customer-cart";
import { configuredItemId, normalizeMenuSelections } from "@/lib/menu-options";

import { CustomerAppShell } from "@/components/layout/app-shell";
import { BottomActionBar } from "@/components/layout/bottom-action-bar";

import { customerCartPricing } from "@/data/static/customer-cart";
import { customerMenu, customerMenuItemDetails, type MenuItem } from "@/data/static/customer-menu";

import { CustomerBackBar } from "./customer-back-bar";

type CustomerMenuItemScreenProps = {
  backDestinationLabel: string;
  backHref: string;
  item: MenuItem;
  restaurantSlug: string;
  returnToPrevious?: boolean;
};

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const spiceBadgeVariants = {
  Mild: "mild",
  Medium: "medium",
  Hot: "hot",
} as const;

export function CustomerMenuItemScreen({
  backDestinationLabel,
  backHref,
  item: initialItem,
  restaurantSlug,
  returnToPrevious = false,
}: CustomerMenuItemScreenProps) {
  const menu = useCustomerMenu(customerMenu, restaurantSlug);
  const resolved = menu.items.find((entry) => entry.id === initialItem.id) ?? initialItem;
  const item = resolved.configurationInvalid
    ? {
        ...resolved,
        available: menu.items.find((entry) => entry.id === resolved.baseItemId)?.available ?? false,
      }
    : resolved;
  const router = useRouter();
  const [isNavigating, startNavigation] = useTransition();
  const { cart, setCart, itemInstructions, setItemInstructions } = useCustomerCart(restaurantSlug);
  const [instructionDraft, setInstructions] = useState<string | null>(null);
  const instructions = instructionDraft ?? itemInstructions[item.id] ?? "";
  const cartQuantity = cart[item.id] ?? 0;
  const [quantityDraft, setDraftQuantity] = useState<number | null>(null);
  const draftQuantity = quantityDraft ?? Math.max(1, cartQuantity);
  const [announcement, setAnnouncement] = useState("");
  const [failedImages, setFailedImages] = useState<string[]>([]);
  const groups = item.optionGroups ?? [];
  const [selectionDraft, setSelections] = useState<Record<string, string[]> | null>(null);
  const selections = normalizeMenuSelections(groups, selectionDraft ?? item.optionSelections ?? {});
  const basePrice =
    item.price - (item.selectedOptions?.reduce((sum, option) => sum + option.price, 0) ?? 0);
  const optionPrice = groups.reduce(
    (sum, group) =>
      sum +
      group.options
        .filter((option) => selections[group.id]?.includes(option.id))
        .reduce((total, option) => total + option.price, 0),
    0,
  );
  const [optionError, setOptionError] = useState("");
  const images = item.images?.length
    ? item.images
    : item.image
      ? [{ src: item.image, alt: item.imageAlt }]
      : [];

  const itemTotal = (basePrice + optionPrice) * draftQuantity;
  const isEditing = cartQuantity > 0;

  function saveItem() {
    if (!item.available || isNavigating) return;
    const invalid = groups.find(
      (group) =>
        (selections[group.id]?.length ?? 0) < group.min ||
        (selections[group.id]?.length ?? 0) > group.max ||
        (selections[group.id] ?? []).some(
          (id) => !group.options.some((option) => option.id === id),
        ),
    );
    if (invalid) {
      setOptionError(
        `Choose ${invalid.min === invalid.max ? invalid.min : `${invalid.min}–${invalid.max}`} option(s) for ${invalid.name}.`,
      );
      document.getElementById(`options-${invalid.id}`)?.focus();
      return;
    }
    const id = configuredItemId(item.baseItemId ?? item.id, selections);
    const quantity = id === item.id ? draftQuantity : (cart[id] ?? 0) + draftQuantity;
    if (quantity > customerCartPricing.maximumItemQuantity) {
      setOptionError(
        `Keep up to ${customerCartPricing.maximumItemQuantity} of the same configuration in your cart.`,
      );
      return;
    }
    if (id !== item.id && cart[id] && (itemInstructions[id] ?? "") !== instructions.trim()) {
      setOptionError(
        "This configuration is already in your cart with a different note. Edit that cart line to preserve its instructions.",
      );
      return;
    }
    setCart((current) => {
      const next = { ...current };
      delete next[item.id];
      return { ...next, [id]: quantity };
    });
    setItemInstructions(id, item.allowInstructions === false ? "" : instructions.trim());
    setAnnouncement(`${item.name} ${isEditing ? "updated" : "added"}. Quantity ${draftQuantity}.`);
    startNavigation(() => {
      router.push(`/r/${restaurantSlug}/cart?from=home`);
    });
  }

  return (
    <div className="min-h-dvh bg-background">
      <CustomerAppShell
        header={
          <CustomerBackBar
            pageTitle="Dish details"
            searchHref={`/r/${restaurantSlug}#menu-search`}
            share={{
              title: item.name,
              href: `/r/${restaurantSlug}/items/${encodeURIComponent(item.baseItemId ?? item.id)}`,
            }}
            destinationLabel={backDestinationLabel}
            fallbackHref={backHref}
            returnToPrevious={returnToPrevious}
          />
        }
      >
        <article
          className="px-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:px-6"
          aria-labelledby="dish-title"
        >
          <div className="space-y-6">
            <NativeM3Card variant={"outlined"}>
              <NativeM3CardContent>
                <div
                  className={`grid ${images.length ? "min-[768px]:grid-cols-2 min-[768px]:items-start" : ""}`}
                >
                  {images.length > 0 && (
                    <Carousel aria-label={`${item.name} images`}>
                      <NativeM3CarouselContent>
                        {images
                          .map((image, index) => ({
                            id: `${item.id}-${index}`,
                            label: image.alt,
                            content: (
                              <div className="relative aspect-3/2 overflow-hidden rounded-md bg-muted min-[768px]:aspect-square">
                                {!failedImages.includes(image.src) ? (
                                  <Image
                                    fill
                                    loading={index === 0 ? "eager" : "lazy"}
                                    alt={image.alt}
                                    className="scale-90 object-contain p-4 sm:p-5"
                                    sizes="(max-width: 767px) calc(100vw - 60px), 370px"
                                    src={image.src}
                                    onError={() =>
                                      setFailedImages((current) => [...current, image.src])
                                    }
                                  />
                                ) : (
                                  <div className="grid size-full place-items-center px-6 text-center text-muted-foreground">
                                    <span className="grid justify-items-center gap-2 text-label-large font-semibold">
                                      <Icon
                                        name="hide_image"
                                        aria-hidden="true"
                                        className="size-6"
                                      />
                                      Image unavailable
                                    </span>
                                  </div>
                                )}
                              </div>
                            ),
                          }))
                          .map((slide) => (
                            <NativeM3CarouselItem key={slide.id} aria-label={slide.label}>
                              {slide.content}
                            </NativeM3CarouselItem>
                          ))}
                      </NativeM3CarouselContent>
                    </Carousel>
                  )}

                  <div className="min-w-0 p-5 sm:p-6">
                    <div className="flex flex-wrap items-center gap-2">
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
                          item.dietaryLabel === "Vegetarian" ? "vegetarian" : "nonVegetarian",
                        )}
                      >
                        {item.dietaryLabel}
                      </Badge>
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
                                  : "default")(spiceBadgeVariants[item.spiceLabel])}
                      >
                        {item.spiceLabel} spice
                      </Badge>
                      {item.customerLabel && (
                        <Badge variant={"outline"}>{item.customerLabel}</Badge>
                      )}
                    </div>

                    <h1 id="dish-title" className={"text-headline-small"}>
                      {item.name}
                    </h1>
                    <p className={"text-title-large"}>{currency.format(item.price)}</p>
                    <p className={"text-body-medium"}>{item.fullDescription || item.description}</p>

                    <p className="mt-3 flex items-center gap-2 text-body-small text-muted-foreground">
                      <Icon name="schedule" aria-hidden="true" className="size-4 shrink-0" />
                      Usually ready in{" "}
                      {item.estimatedPrepTime ?? customerMenuItemDetails.estimatedPrepTime}
                    </p>

                    <div className="mt-5 border-t border-border pt-5">
                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <div>
                          <h2 className={"text-title-large"}>Quantity</h2>
                          <p className={"text-body-small"}>Choose how many to add.</p>
                        </div>
                        <QuantityControl
                          disabled={!item.available}
                          label={item.name}
                          min={1}
                          max={customerCartPricing.maximumItemQuantity}
                          value={draftQuantity}
                          onValueChange={(value) => {
                            setDraftQuantity(value);
                            setAnnouncement("");
                          }}
                        ></QuantityControl>
                      </div>
                    </div>

                    {!item.available ? (
                      <div className="mt-6 flex items-start gap-3 rounded-md bg-tertiary-container p-4 text-on-tertiary-container">
                        <Icon name="error" aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
                        <div>
                          <h2 className={"text-label-large"}>Currently unavailable</h2>
                          <p className={"text-body-small"}>
                            This dish cannot be added right now. Please choose another favourite.
                          </p>
                        </div>
                      </div>
                    ) : null}
                  </div>
                </div>
              </NativeM3CardContent>
            </NativeM3Card>

            {groups.map((group) => {
              const singleRequired = group.max === 1 && group.min === 1;
              const choose = (id: string, checked: boolean) => {
                const ids = selections[group.id] ?? [];
                setSelections({
                  ...selections,
                  [group.id]: checked
                    ? group.max === 1
                      ? [id]
                      : [...ids, id]
                    : ids.filter((entry) => entry !== id),
                });
                setOptionError("");
              };
              const choices = group.options.map((option) => {
                const id = `option-${group.id}-${option.id}`;
                return (
                  <Field key={option.id} orientation="horizontal">
                    {singleRequired ? (
                      <RadioGroupItem id={id} value={option.id} />
                    ) : (
                      <Checkbox
                        id={id}
                        checked={selections[group.id]?.includes(option.id) ?? false}
                        onCheckedChange={(checked) => choose(option.id, checked)}
                      />
                    )}
                    <FieldLabel htmlFor={id}>{option.name}</FieldLabel>
                    <FieldDescription>
                      {option.price ? `+${currency.format(option.price)}` : "Included"}
                    </FieldDescription>
                  </Field>
                );
              });
              return (
                <NativeM3Card key={group.id} variant="outlined">
                  <NativeM3CardContent>
                    <FieldSet
                      id={`options-${group.id}`}
                      tabIndex={-1}
                      aria-describedby={optionError ? "option-error" : undefined}
                    >
                      <FieldLegend>
                        {group.name} · {group.min ? "Required" : "Optional"}
                      </FieldLegend>
                      <FieldDescription>
                        {group.instruction} · Choose{" "}
                        {group.min === group.max ? group.min : `${group.min}–${group.max}`}
                      </FieldDescription>
                      {singleRequired ? (
                        <RadioGroup
                          name={`group-${group.id}`}
                          aria-label={group.name}
                          value={selections[group.id]?.[0] ?? ""}
                          onValueChange={(value) => choose(String(value), true)}
                        >
                          {choices}
                        </RadioGroup>
                      ) : (
                        <FieldGroup>{choices}</FieldGroup>
                      )}
                    </FieldSet>
                  </NativeM3CardContent>
                </NativeM3Card>
              );
            })}
            {optionError && (
              <p id="option-error" role="alert" className="text-body-medium text-destructive">
                {optionError}
              </p>
            )}
            {item.allowInstructions !== false && (
              <NativeM3Card variant={"outlined"}>
                <NativeM3CardContent>
                  <TextareaField
                    id="item-instructions"
                    label={<span className="text-title-large font-bold">Special instructions</span>}
                    optional
                    description="For allergies, please speak with our team."
                    rows={4}
                    placeholder="No garlic, please."
                    maxLength={customerMenuItemDetails.instructionLimit}
                    disabled={!item.available}
                    value={instructions}
                    onChange={(event) => {
                      setInstructions(event.target.value);
                      setAnnouncement("");
                    }}
                  ></TextareaField>
                </NativeM3CardContent>
              </NativeM3Card>
            )}
          </div>
        </article>
        {item.available ? (
          <BottomActionBar role="region" aria-label="Dish actions">
            <Button
              onClick={saveItem}
              type="button"
              disabled={isNavigating}
              aria-busy={isNavigating}
            >
              {isNavigating ? (
                "Opening cart…"
              ) : (
                <>
                  <Icon name="shopping_bag" aria-hidden="true" />
                  Continue to cart
                  <span aria-hidden="true" className="inline-flex items-center tabular-nums">
                    ₹<SlidingNumber locale="en-IN" useGrouping value={itemTotal} />
                  </span>
                  <span className="sr-only">for {currency.format(itemTotal)}</span>
                </>
              )}
            </Button>
          </BottomActionBar>
        ) : null}
        <p aria-live="polite" className="sr-only" role="status">
          {announcement}
        </p>
      </CustomerAppShell>
    </div>
  );
}

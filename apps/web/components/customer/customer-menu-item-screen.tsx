"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";

import { IconAlertCircle, IconClock, IconPhotoOff, IconShoppingBag } from "@tabler/icons-react";
import { CustomerAppShell } from "@workspace/ui/components/app-shell";
import { Badge } from "@workspace/ui/components/badge";
import { BottomActionBar } from "@workspace/ui/components/bottom-action-bar";
import { Button } from "@workspace/ui/components/button";
import { Carousel } from "@workspace/ui/components/carousel";
import { QuantityControl } from "@workspace/ui/components/quantity-control";
import { SlidingNumber } from "@workspace/ui/components/sliding-number";
import { Surface } from "@workspace/ui/components/surface";
import { TextareaField } from "@workspace/ui/components/textarea-field";
import { Description, Text } from "@workspace/ui/components/typography";

import { useCustomerCart, useCustomerMenu } from "@/lib/customer-cart";
import { configuredItemId, normalizeMenuSelections } from "@/lib/menu-options";

import { customerCartPricing } from "@/data/static/customer-cart";
import type { MenuItem } from "@/data/static/customer-menu";
import { customerMenu, customerMenuItemDetails } from "@/data/static/customer-menu";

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
            <Surface variant="flat" padding="none" className="overflow-hidden">
              <div
                className={`grid ${images.length ? "min-[768px]:grid-cols-2 min-[768px]:items-start" : ""}`}
              >
                {images.length > 0 && (
                  <Carousel
                    className="m-2.5 min-w-0 rounded-inset [&>div]:rounded-inset"
                    label={`${item.name} images`}
                    slides={images.map((image, index) => ({
                      id: `${item.id}-${index}`,
                      label: image.alt,
                      content: (
                        <div className="relative aspect-3/2 overflow-hidden rounded-inset bg-muted min-[768px]:aspect-square">
                          {!failedImages.includes(image.src) ? (
                            <Image
                              fill
                              loading={index === 0 ? "eager" : "lazy"}
                              alt={image.alt}
                              className="scale-90 object-contain p-4 sm:p-5"
                              sizes="(max-width: 767px) calc(100vw - 60px), 370px"
                              src={image.src}
                              onError={() => setFailedImages((current) => [...current, image.src])}
                            />
                          ) : (
                            <div className="grid size-full place-items-center px-6 text-center text-muted-foreground">
                              <span className="grid justify-items-center gap-2 text-label font-semibold">
                                <IconPhotoOff aria-hidden="true" className="size-6" />
                                Image unavailable
                              </span>
                            </div>
                          )}
                        </div>
                      ),
                    }))}
                  />
                )}

                <div className="min-w-0 p-5 sm:p-6">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      variant={item.dietaryLabel === "Vegetarian" ? "vegetarian" : "nonVegetarian"}
                    >
                      {item.dietaryLabel}
                    </Badge>
                    <Badge variant={spiceBadgeVariants[item.spiceLabel]}>
                      {item.spiceLabel} spice
                    </Badge>
                    {item.customerLabel && <Badge variant="neutral">{item.customerLabel}</Badge>}
                  </div>

                  <Text
                    as="h1"
                    id="dish-title"
                    variant="title"
                    balance
                    className="mt-3 wrap-anywhere"
                  >
                    {item.name}
                  </Text>
                  <Text as="p" variant="heading" numeric className="mt-2">
                    {currency.format(item.price)}
                  </Text>
                  <Description className="mt-3" measure="compact">
                    {item.fullDescription || item.description}
                  </Description>

                  <p className="mt-3 flex items-center gap-2 text-caption text-muted-foreground">
                    <IconClock aria-hidden="true" className="size-4 shrink-0" />
                    Usually ready in{" "}
                    {item.estimatedPrepTime ?? customerMenuItemDetails.estimatedPrepTime}
                  </p>

                  <div className="mt-5 border-t border-border pt-5">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <Text as="h2" variant="heading">
                          Quantity
                        </Text>
                        <Description size="caption" className="mt-1">
                          Choose how many to add.
                        </Description>
                      </div>
                      <QuantityControl
                        disabled={!item.available}
                        label={item.name}
                        min={1}
                        max={customerCartPricing.maximumItemQuantity}
                        size="xs"
                        value={draftQuantity}
                        onValueChange={(value) => {
                          setDraftQuantity(value);
                          setAnnouncement("");
                        }}
                      />
                    </div>
                  </div>

                  {!item.available ? (
                    <div className="mt-6 flex items-start gap-3 rounded-card bg-restaurant-warning-soft p-4 text-restaurant-warning-ink">
                      <IconAlertCircle aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
                      <div>
                        <Text as="h2" variant="label" tone="inherit" weight="bold">
                          Currently unavailable
                        </Text>
                        <Text as="p" variant="caption" tone="inherit" className="mt-1">
                          This dish cannot be added right now. Please choose another favourite.
                        </Text>
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>
            </Surface>

            {groups.map((group) => (
              <Surface key={group.id} variant="flat">
                <fieldset
                  id={`options-${group.id}`}
                  tabIndex={-1}
                  className="min-w-0 outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  aria-describedby={optionError ? "option-error" : undefined}
                >
                  <legend className="text-heading font-bold">
                    {group.name} · {group.min ? "Required" : "Optional"}
                  </legend>
                  <p className="mt-2 text-body text-muted-foreground">
                    {group.instruction} · Choose{" "}
                    {group.min === group.max ? group.min : `${group.min}–${group.max}`}
                  </p>
                  <div className="mt-3 divide-y divide-border">
                    {group.options.map((option) => (
                      <label
                        key={option.id}
                        className="flex min-h-12 cursor-pointer items-center gap-3 py-3 text-body"
                      >
                        <input
                          type={group.max === 1 && group.min === 1 ? "radio" : "checkbox"}
                          name={`group-${group.id}`}
                          checked={selections[group.id]?.includes(option.id) ?? false}
                          className="size-5 accent-primary"
                          onChange={(event) => {
                            const ids = selections[group.id] ?? [];
                            setSelections({
                              ...selections,
                              [group.id]: event.target.checked
                                ? group.max === 1
                                  ? [option.id]
                                  : [...ids, option.id]
                                : ids.filter((id) => id !== option.id),
                            });
                            setOptionError("");
                          }}
                        />
                        <span className="min-w-0 flex-1 wrap-anywhere">{option.name}</span>
                        <span>
                          {option.price ? `+${currency.format(option.price)}` : "Included"}
                        </span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              </Surface>
            ))}
            {optionError && (
              <p id="option-error" role="alert" className="text-body text-destructive">
                {optionError}
              </p>
            )}
            {item.allowInstructions !== false && (
              <Surface variant="flat" padding="default">
                <TextareaField
                  id="item-instructions"
                  label={<span className="text-heading font-bold">Special instructions</span>}
                  optional
                  description="For allergies, please speak with our team."
                  rows={4}
                  className="scroll-mb-32"
                  placeholder="No garlic, please."
                  maxLength={customerMenuItemDetails.instructionLimit}
                  disabled={!item.available}
                  value={instructions}
                  onChange={(event) => {
                    setInstructions(event.target.value);
                    setAnnouncement("");
                  }}
                />
              </Surface>
            )}
          </div>
        </article>

        {item.available ? (
          <BottomActionBar role="region" aria-label="Dish actions">
            <Button
              className="w-full"
              isLoading={isNavigating}
              loadingText="Opening cart…"
              onClick={saveItem}
              size="xl"
              type="button"
            >
              <IconShoppingBag aria-hidden="true" />
              Continue to cart
              <span aria-hidden="true" className="inline-flex items-center tabular-nums">
                ₹<SlidingNumber locale="en-IN" useGrouping value={itemTotal} />
              </span>
              <span className="sr-only">for {currency.format(itemTotal)}</span>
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

"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { hapticFeedback } from "@workspace/ui/behavior/haptics";
import { QuantityControl } from "@workspace/ui/behavior/quantity-control";
import { SlidingNumber } from "@workspace/ui/behavior/sliding-number";
import { TextareaField } from "@workspace/ui/behavior/textarea-field";
import { Alert, AlertDescription, AlertTitle } from "@workspace/ui/components/m3e/alert";
import { Badge } from "@workspace/ui/components/m3e/badge";
import { Button } from "@workspace/ui/components/m3e/button";
import { Checkbox } from "@workspace/ui/components/m3e/checkbox";
import {
  Field,
  FieldDescription,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@workspace/ui/components/m3e/field";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { RadioGroup, RadioGroupItem } from "@workspace/ui/components/m3e/radio-group";
import { formatMoney } from "@workspace/ui/lib/currency";
import { Typography } from "@workspace/ui/components/m3e/typography";

import { useCustomerCart, useCustomerMenu, useCustomerSessionKey } from "@/lib/customer-cart";
import { configuredItemId, normalizeMenuSelections } from "@/lib/menu-options";

import { CustomerAppShell } from "@/components/layout/app-shell";
import { BottomActionBar } from "@/components/layout/bottom-action-bar";

import { customerCartPricing } from "@/data/static/customer-cart";
import { customerMenu, customerMenuItemDetails, type MenuItem } from "@/data/static/customer-menu";

import { CustomerBackBar } from "./customer-back-bar";
import { useCustomerItemDraft } from "./customer-menu-browse";
import { CustomerMenuPhoto } from "./customer-menu-photo";
import { CustomerMoney } from "./customer-money";

export function CustomerMenuItemScreen({
  backDestinationLabel,
  backHref,
  item: initialItem,
  restaurantSlug,
}: {
  backDestinationLabel: string;
  backHref: string;
  item: MenuItem;
  restaurantSlug: string;
}) {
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
  const scope = useCustomerSessionKey(restaurantSlug);
  const { draft, updateDraft, clearDraft } = useCustomerItemDraft(`${scope}:${item.id}`);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [error, setError] = useState<{ message: string; groupId?: string }>();
  const groups = item.optionGroups ?? [];
  const selections = normalizeMenuSelections(
    groups,
    draft.selections ?? item.optionSelections ?? {},
  );
  const basePrice = item.basePrice ?? item.price;
  const itemPrice = groups.reduce(
    (sum, group) =>
      sum +
      group.options
        .filter((option) => selections[group.id]?.includes(option.id))
        .reduce((total, option) => total + option.price, 0),
    basePrice,
  );
  const cartQuantity = cart[item.id] ?? 0;
  const quantity = draft.quantity ?? Math.max(1, cartQuantity);
  const instructions =
    item.allowInstructions === false ? "" : (draft.instructions ?? itemInstructions[item.id] ?? "");
  const photos = item.images?.length
    ? item.images
    : item.image
      ? [{ src: item.image, alt: item.imageAlt }]
      : [];
  const photo = photos[photoIndex] ?? photos[0];
  const itemTotal = itemPrice * quantity;
  const base = `/r/${restaurantSlug}`;

  function saveItem() {
    if (!item.available || isNavigating) return;
    const invalid = groups.find((group) => (selections[group.id]?.length ?? 0) < group.min);
    if (invalid) {
      const range =
        invalid.min === invalid.max ? String(invalid.min) : `${invalid.min}–${invalid.max}`;
      setError({ message: `Choose ${range} for ${invalid.name}.`, groupId: invalid.id });
      document.getElementById(`options-${invalid.id}`)?.focus();
      hapticFeedback("error");
      return;
    }

    const id = configuredItemId(item.baseItemId ?? item.id, selections);
    const nextQuantity = id === item.id ? quantity : (cart[id] ?? 0) + quantity;
    if (nextQuantity > customerCartPricing.maximumItemQuantity) {
      setError({
        message: `You can add up to ${customerCartPricing.maximumItemQuantity} of the same dish and options.`,
      });
      hapticFeedback("error");
      return;
    }
    if (id !== item.id && cart[id] && (itemInstructions[id] ?? "") !== instructions.trim()) {
      setError({
        message:
          "This dish is already in your cart with a different note. Edit that cart line to keep its note.",
      });
      hapticFeedback("error");
      return;
    }
    setCart((current) => {
      const next = { ...current };
      delete next[item.id];
      next[id] = nextQuantity;
      return next;
    });
    setItemInstructions(id, instructions.trim());
    clearDraft();
    hapticFeedback("success");
    startNavigation(() => router.push(`${base}/cart?from=home`));
  }

  return (
    <div className="min-h-dvh bg-surface-container">
      <CustomerAppShell
        header={
          <CustomerBackBar
            pageTitle="Dish details"
            share={{
              title: item.name,
              href: `${base}/items/${encodeURIComponent(item.baseItemId ?? item.id)}`,
            }}
            destinationLabel={backDestinationLabel}
            fallbackHref={backHref}
          />
        }
      >
        <article
          aria-labelledby="dish-title"
          className="space-y-6 px-4 pt-4 pb-6 min-[375px]:px-5 sm:px-6 sm:pt-6"
        >
          <div
            className={`grid gap-5 ${photo ? "min-[660px]:grid-cols-2 min-[660px]:items-center" : ""}`}
          >
            {photo ? (
              <div className="min-w-0">
                <div className="relative aspect-16/9 overflow-hidden rounded-3xl bg-primary-container min-[660px]:aspect-4/3">
                  <CustomerMenuPhoto
                    src={photo.src}
                    alt={photo.alt}
                    className="object-contain p-2 sm:p-3"
                    sizes="(max-width: 659px) 95vw, 380px"
                    eager
                  />
                </div>
                {photos.length > 1 ? (
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <Button
                      variant="tonal"
                      size="icon-sm"
                      aria-label="Previous photo"
                      disabled={photoIndex === 0}
                      onClick={() => {
                        setPhotoIndex((index) => index - 1);
                        hapticFeedback("selection");
                      }}
                    >
                      <Icon name="chevron_left" />
                    </Button>
                    <Typography variant="Caption" tone="muted" aria-live="polite">
                      <span className="sr-only">{photoIndex + 1}</span>
                      <span aria-hidden="true">
                        <SlidingNumber value={photoIndex + 1} />
                      </span>{" "}
                      of {photos.length}
                    </Typography>
                    <Button
                      variant="tonal"
                      size="icon-sm"
                      aria-label="Next photo"
                      disabled={photoIndex >= photos.length - 1}
                      onClick={() => {
                        setPhotoIndex((index) => index + 1);
                        hapticFeedback("selection");
                      }}
                    >
                      <Icon name="chevron_right" />
                    </Button>
                  </div>
                ) : null}
              </div>
            ) : null}
            <div className="min-w-0">
              <div className="mb-2 flex flex-wrap gap-1.5">
                <Badge variant="secondary">{item.dietaryLabel}</Badge>
                <Badge variant={item.spiceLabel === "Hot" ? "tertiary" : "outline"}>
                  {item.spiceLabel} spice
                </Badge>
                {item.customerLabel ? <Badge variant="outline">{item.customerLabel}</Badge> : null}
              </div>
              <Typography
                as="h1"
                variant="H1"
                id="dish-title"
                className="wrap-anywhere text-pretty"
              >
                {item.name}
              </Typography>
              <Typography variant="S2" className="mt-1">
                {formatMoney(basePrice)}
              </Typography>
              <Typography variant="B2" tone="muted" className="mt-2 wrap-anywhere">
                {item.fullDescription || item.description}
              </Typography>
              <Typography variant="Caption" tone="muted" className="mt-3 flex items-center gap-1.5">
                <Icon name="schedule" size={16} /> About{" "}
                {item.estimatedPrepTime ?? customerMenuItemDetails.estimatedPrepTime}
              </Typography>
            </div>
          </div>

          {item.available ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-surface-container p-4">
                <Typography as="h2" variant="S1">
                  Quantity
                </Typography>
                <QuantityControl
                  label={item.name}
                  min={1}
                  max={customerCartPricing.maximumItemQuantity}
                  value={quantity}
                  onValueChange={(value) => {
                    updateDraft({ quantity: value });
                    setError(undefined);
                    hapticFeedback("selection");
                  }}
                />
              </div>

              {groups.map((group) => {
                const selected = selections[group.id] ?? [];
                const choose = (id: string, checked: boolean) => {
                  if (checked && group.max > 1 && selected.length >= group.max) return;
                  updateDraft({
                    selections: {
                      ...selections,
                      [group.id]: checked
                        ? group.max === 1
                          ? [id]
                          : [...selected, id]
                        : selected.filter((entry) => entry !== id),
                    },
                  });
                  setError(undefined);
                  hapticFeedback("selection");
                };
                const singleRequired = group.min === 1 && group.max === 1;
                const choices = group.options.map((option) => {
                  const id = `option-${group.id}-${option.id}`;
                  return (
                    <Field
                      key={option.id}
                      orientation="horizontal"
                      className="flex-wrap justify-between gap-x-3 gap-y-1 py-2"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        {singleRequired ? (
                          <RadioGroupItem id={id} value={option.id} />
                        ) : (
                          <Checkbox
                            id={id}
                            checked={selected.includes(option.id)}
                            disabled={
                              group.max > 1 &&
                              selected.length >= group.max &&
                              !selected.includes(option.id)
                            }
                            onCheckedChange={(checked) => choose(option.id, checked)}
                          />
                        )}
                        <FieldLabel htmlFor={id} className="min-w-0 flex-1 wrap-anywhere">
                          {option.name}
                        </FieldLabel>
                      </div>
                      <Typography as="span" variant="Caption" tone="muted">
                        {option.price ? `+${formatMoney(option.price)}` : "Included"}
                      </Typography>
                    </Field>
                  );
                });
                return (
                  <section
                    key={group.id}
                    className="rounded-2xl bg-surface-container-low p-4 sm:p-5"
                  >
                    <FieldSet
                      id={`options-${group.id}`}
                      tabIndex={-1}
                      className="scroll-mt-24"
                      aria-describedby={error?.groupId === group.id ? "option-error" : undefined}
                    >
                      <FieldLegend>
                        <Typography as="span" variant="S1">
                          {group.name}
                        </Typography>
                      </FieldLegend>
                      <FieldDescription>
                        {group.instruction ||
                          (group.min === group.max
                            ? `Choose ${group.min}`
                            : `Choose ${group.min ? `${group.min}–${group.max}` : `up to ${group.max}`}`)}
                        {group.min ? " (required)" : " (optional)"}
                      </FieldDescription>
                      {error?.groupId === group.id ? (
                        <Typography id="option-error" role="alert" variant="B2" tone="error">
                          {error.message}
                        </Typography>
                      ) : null}
                      {singleRequired ? (
                        <RadioGroup
                          name={`group-${group.id}`}
                          aria-label={group.name}
                          value={selected[0] ?? ""}
                          onValueChange={(value) => choose(String(value), true)}
                        >
                          {choices}
                        </RadioGroup>
                      ) : (
                        <div className="divide-y divide-outline-variant">{choices}</div>
                      )}
                    </FieldSet>
                  </section>
                );
              })}

              {item.allowInstructions !== false ? (
                <TextareaField
                  id="item-instructions"
                  label="Dish note"
                  optional
                  description="For allergies, speak to a member of staff."
                  placeholder="e.g. No raw onion"
                  leftIcon={<Icon name="edit_note" />}
                  maxLength={customerMenuItemDetails.instructionLimit}
                  value={instructions}
                  onChange={(event) => updateDraft({ instructions: event.target.value })}
                />
              ) : null}
              {error && !error.groupId ? (
                <Typography role="alert" variant="B2" tone="error">
                  {error.message}
                </Typography>
              ) : null}
            </>
          ) : (
            <div className="grid gap-3">
              <Alert variant="tertiary">
                <Icon name="info" />
                <AlertTitle>Sold out</AlertTitle>
                <AlertDescription>Choose another dish from the menu.</AlertDescription>
              </Alert>
              <div>
                <Button
                  nativeButton={false}
                  role="link"
                  variant="outline"
                  render={<Link href={base} />}
                >
                  Back to menu
                </Button>
              </div>
            </div>
          )}
        </article>
        {item.available ? (
          <BottomActionBar role="region" aria-label="Dish actions">
            <div>
              <Typography variant="Caption" tone="muted">
                Item total
              </Typography>
              <Typography as="div" variant="S2">
                <CustomerMoney value={itemTotal} />
              </Typography>
            </div>
            <Button
              type="button"
              onClick={saveItem}
              disabled={isNavigating}
              aria-busy={isNavigating}
            >
              <Icon name="shopping_bag" />
              {isNavigating ? "Saving…" : cartQuantity ? "Save changes" : "Add to cart"}
            </Button>
          </BottomActionBar>
        ) : null}
      </CustomerAppShell>
    </div>
  );
}

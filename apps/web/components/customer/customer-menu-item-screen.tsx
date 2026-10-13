"use client";

import { useState } from "react";
import Image from "next/image";

import { CustomerAppShell } from "@workspace/ui/components/app-shell";
import { Badge } from "@workspace/ui/components/badge";
import { BottomActionBar } from "@workspace/ui/components/bottom-action-bar";
import { Button } from "@workspace/ui/components/button";
import { Carousel } from "@workspace/ui/components/carousel";
import { Input } from "@workspace/ui/components/input";
import { QuantityControl } from "@workspace/ui/components/quantity-control";
import { SlidingNumber } from "@workspace/ui/components/sliding-number";
import { Description, Text } from "@workspace/ui/components/typography";
import { Check, CircleAlert, Clock, ImageOff, ShoppingBag } from "lucide-react";

import { useCustomerCart } from "@/lib/customer-cart";

import type { MenuItem } from "@/data/static/customer-menu";
import { customerMenuItemDetails } from "@/data/static/customer-menu";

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
  item,
  restaurantSlug,
  returnToPrevious = false,
}: CustomerMenuItemScreenProps) {
  const { cart, setCart, itemInstructions, setItemInstructions } = useCustomerCart(restaurantSlug);
  const [instructions, setInstructions] = useState(itemInstructions[item.id] ?? "");
  const cartQuantity = cart[item.id] ?? 0;
  const [draftQuantity, setDraftQuantity] = useState(Math.max(1, cartQuantity));
  const [announcement, setAnnouncement] = useState("");
  const [failedImages, setFailedImages] = useState<string[]>([]);
  const images = item.images?.length ? item.images : [{ src: item.image, alt: item.imageAlt }];

  const itemTotal = item.price * draftQuantity;
  const isEditing = cartQuantity > 0;

  function saveItem() {
    setCart((current) => ({ ...current, [item.id]: draftQuantity }));
    setItemInstructions(item.id, instructions.trim());
    setAnnouncement(`${item.name} ${isEditing ? "updated" : "added"}. Quantity ${draftQuantity}.`);
  }

  return (
    <div className="min-h-dvh bg-background">
      <CustomerAppShell
        header={
          <CustomerBackBar
            pageTitle="Dish details"
            searchHref={`/r/${restaurantSlug}#menu-search`}
            destinationLabel={backDestinationLabel}
            fallbackHref={backHref}
            returnToPrevious={returnToPrevious}
          />
        }
      >
        <article
          className="px-5 pb-[calc(2rem+env(safe-area-inset-bottom))] sm:px-6"
          aria-labelledby="dish-title"
        >
          <div className="grid gap-4 sm:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] sm:items-start sm:gap-8">
            <Carousel
              label={`${item.name} images`}
              slides={images.map((image, index) => ({
                id: `${item.id}-${index}`,
                label: image.alt,
                content: (
                  <div className="relative aspect-3/2 overflow-hidden rounded-card bg-muted">
                    {!failedImages.includes(image.src) ? (
                      <Image
                        fill
                        loading={index === 0 ? "eager" : "lazy"}
                        alt={image.alt}
                        className="scale-75 object-contain p-4 sm:p-5"
                        sizes="(max-width: 639px) calc(100vw - 40px), 390px"
                        src={image.src}
                        onError={() => setFailedImages((current) => [...current, image.src])}
                      />
                    ) : (
                      <div className="grid size-full place-items-center px-6 text-center text-muted-foreground">
                        <span className="grid justify-items-center gap-2 text-label font-semibold">
                          <ImageOff aria-hidden="true" className="size-6" />
                          Image unavailable
                        </span>
                      </div>
                    )}
                  </div>
                ),
              }))}
            />

            <div className="min-w-0 sm:pt-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  variant={item.dietaryLabel === "Vegetarian" ? "vegetarian" : "nonVegetarian"}
                >
                  {item.dietaryLabel}
                </Badge>
                <Badge variant={spiceBadgeVariants[item.spiceLabel]}>{item.spiceLabel} spice</Badge>
              </div>

              <Text as="h1" id="dish-title" variant="title" balance className="mt-3 wrap-anywhere">
                {item.name}
              </Text>
              <Text as="p" variant="heading" numeric className="mt-2">
                {currency.format(item.price)}
              </Text>
              <Description className="mt-3" measure="compact">
                {item.description}.
              </Description>

              <p className="mt-3 flex items-center gap-2 text-caption text-muted-foreground">
                <Clock aria-hidden="true" className="size-4 shrink-0" />
                Usually ready in{" "}
                {item.estimatedPrepTime ?? customerMenuItemDetails.estimatedPrepTime}
              </p>

              <div className="mt-5 rounded-card bg-secondary/40 p-3">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <Text as="h2" variant="label" weight="bold">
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
                    size="sm"
                    className="p-0.5"
                    value={draftQuantity}
                    onValueChange={(value) => {
                      setDraftQuantity(value);
                      setAnnouncement("");
                    }}
                  />
                </div>
              </div>

              <div className="mt-4 rounded-card bg-secondary/40 p-3">
                <div className="mb-2 flex items-center justify-between gap-3">
                  <label htmlFor="item-instructions" className="text-label font-semibold">
                    Special instructions
                  </label>
                  <span
                    id="item-instructions-optional"
                    className="text-caption text-muted-foreground"
                  >
                    Optional
                  </span>
                </div>
                <Input
                  id="item-instructions"
                  aria-describedby="item-instructions-optional"
                  placeholder="No garlic, please."
                  maxLength={customerMenuItemDetails.instructionLimit}
                  disabled={!item.available}
                  value={instructions}
                  onChange={(event) => {
                    setInstructions(event.target.value);
                    setAnnouncement("");
                  }}
                />
              </div>

              {!item.available ? (
                <div className="mt-6 flex items-start gap-3 rounded-card bg-restaurant-warning-soft p-4 text-restaurant-warning-ink">
                  <CircleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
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

              <div className="mt-5 rounded-card bg-secondary p-4">
                <Text as="h2" variant="label" weight="bold">
                  Allergies or dietary questions?
                </Text>
                <Description size="caption" className="mt-1">
                  Please ask our team before ordering. Ingredients may share preparation areas.
                </Description>
              </div>
            </div>
          </div>
        </article>

        {item.available ? (
          <BottomActionBar role="region" aria-label="Dish actions">
            <Button className="w-full" onClick={saveItem} size="xl" type="button">
              <ShoppingBag aria-hidden="true" />
              {isEditing ? "Update cart" : "Add to cart"}
              <span aria-hidden="true" className="inline-flex items-center tabular-nums">
                ₹<SlidingNumber locale="en-IN" useGrouping value={itemTotal} />
              </span>
              <span className="sr-only">for {currency.format(itemTotal)}</span>
            </Button>
            {announcement ? (
              <p className="mt-3 flex items-center justify-center gap-2 text-label font-semibold text-restaurant-success-ink">
                <Check aria-hidden="true" className="size-4" />
                Cart updated
              </p>
            ) : null}
          </BottomActionBar>
        ) : null}

        <p aria-live="polite" className="sr-only" role="status">
          {announcement}
        </p>
      </CustomerAppShell>
    </div>
  );
}

import Link from "next/link";

import { Button } from "@workspace/ui/components/m3e/button";
import { Field, FieldLabel } from "@workspace/ui/components/m3e/field";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { RadioGroupItem } from "@workspace/ui/components/m3e/radio-group";
import { Shape } from "@workspace/ui/components/m3e/shape";
import { Skeleton } from "@workspace/ui/components/m3e/skeleton";
import { Typography } from "@workspace/ui/components/m3e/typography";
import { formatMoney } from "@workspace/ui/lib/currency";
import type { ReactNode } from "react";

import type { Checkout } from "@/lib/customer-checkout";
import { checkoutPreview } from "@/lib/customer-checkout-adapter";

import { CustomerAppShell } from "@/components/layout/app-shell";

import { CustomerBackBar } from "./customer-back-bar";
import { CustomerMenuPhoto } from "./customer-menu-photo";
import { CustomerMoney } from "./customer-money";
import { CustomerPriceBreakdown } from "./customer-price-breakdown";

export function CheckoutMoney({ value }: { value: number }) {
  return <CustomerMoney value={value} />;
}

export function CheckoutFrame({
  restaurantSlug,
  title,
  backHref,
  children,
}: {
  restaurantSlug: string;
  title: string;
  backHref?: string;
  children: ReactNode;
}) {
  return (
    <div className="min-h-dvh bg-surface-container">
      <CustomerAppShell
        header={
          <CustomerBackBar
            pageTitle={title}
            destinationLabel="the previous step"
            fallbackHref={backHref ?? `/r/${restaurantSlug}/cart`}
            serviceHref={`/r/${restaurantSlug}/request-service`}
          />
        }
      >
        {children}
      </CustomerAppShell>
    </div>
  );
}

export function CheckoutLoading({ label = "Restoring your order" }: { label?: string }) {
  return (
    <div role="status" className="space-y-4 px-4 py-5 min-[375px]:px-5 sm:px-6">
      <span className="sr-only">{label}</span>
      <Skeleton className="h-7 w-36" />
      <Skeleton className="h-24 w-full rounded-3xl" />
      <Skeleton className="h-16 w-full rounded-xl" />
      <Skeleton className="h-16 w-full rounded-xl" />
    </div>
  );
}

export function MissingCheckout({
  restaurantSlug,
  title = "Your cart is empty",
  description = "Add dishes from the menu to start your order.",
}: {
  restaurantSlug: string;
  title?: string;
  description?: string;
}) {
  return (
    <section className="grid gap-3 px-4 py-6 min-[375px]:px-5 sm:px-6">
      <div className="grid justify-items-start gap-3 rounded-3xl bg-primary-container p-5 text-on-primary-container sm:p-7">
        <Shape
          name="6-sided-cookie"
          aria-hidden="true"
          className="grid size-16 place-items-center bg-surface-container-low text-primary motion-reduce:transition-none"
        >
          <Icon name="shopping_bag" size={30} />
        </Shape>
        <Typography as="h1" variant="H1">
          {title}
        </Typography>
        <Typography variant="B2">{description}</Typography>
        <Button
          nativeButton={false}
          role="link"
          render={<Link href={`/r/${restaurantSlug}/menu`} />}
        >
          Browse menu
        </Button>
      </div>
    </section>
  );
}

export function CheckoutPreviewNotice() {
  return checkoutPreview ? (
    <Typography variant="Caption" tone="muted" className="flex items-start gap-2">
      <Icon name="science" size={16} />
      Demo checkout. Payments and orders are simulated.
    </Typography>
  ) : null;
}

export function CheckoutChoice({
  name,
  value,
  title,
  description,
  leading,
  disabled = false,
}: {
  name: string;
  value: string;
  title: string;
  description: string;
  leading?: ReactNode;
  disabled?: boolean;
}) {
  const id = `${name}-${value}`;
  return (
    <Field
      orientation="horizontal"
      data-disabled={disabled}
      className="rounded-xl border border-outline-variant bg-surface-container-low px-3 has-data-checked:border-primary has-data-checked:bg-secondary-container sm:px-4"
    >
      <RadioGroupItem
        id={id}
        value={value}
        disabled={disabled}
        aria-labelledby={`${id}-title`}
        aria-describedby={`${id}-description`}
      />
      <FieldLabel htmlFor={id} className="min-w-0 cursor-pointer items-center gap-3 py-3">
        {leading ? (
          <span
            aria-hidden="true"
            className="grid size-9 shrink-0 place-items-center rounded-lg bg-surface-container-high text-primary"
          >
            {leading}
          </span>
        ) : null}
        <span className="grid min-w-0 gap-0.5">
          <Typography as="span" variant="S2" id={`${id}-title`} className="wrap-anywhere">
            {title}
          </Typography>
          <Typography
            as="span"
            variant="B2"
            id={`${id}-description`}
            tone="muted"
            className="wrap-anywhere"
          >
            {description}
          </Typography>
        </span>
      </FieldLabel>
    </Field>
  );
}

export function CheckoutSummary({
  checkout,
  showItems = true,
}: {
  checkout: Checkout;
  showItems?: boolean;
}) {
  return (
    <div className="min-w-0 space-y-4 rounded-2xl bg-surface-container p-4 text-on-surface sm:p-5">
      <Typography as="h2" variant="S1">
        Order summary
      </Typography>
      {showItems ? (
        <ul className="divide-y divide-outline-variant" aria-label="Order items">
          {checkout.lines.map((line) => (
            <li key={line.id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
              {line.image ? (
                <div className="relative size-12 shrink-0 overflow-hidden rounded-lg bg-surface-container-high">
                  <CustomerMenuPhoto
                    src={line.image}
                    alt={line.imageAlt}
                    sizes="48px"
                    className="object-contain p-1"
                  />
                </div>
              ) : null}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                  <Typography variant="S3" className="min-w-0 wrap-anywhere">
                    {line.name}
                  </Typography>
                  <Typography as="div" variant="S3">
                    <CheckoutMoney value={line.quantity * line.price} />
                  </Typography>
                </div>
                <Typography variant="Caption" tone="muted">
                  {line.quantity} × {formatMoney(line.price)}
                </Typography>
                {line.selectedOptions?.length ? (
                  <Typography variant="B2" tone="muted" className="mt-1 wrap-anywhere">
                    {line.selectedOptions.map((option) => option.name).join(", ")}
                  </Typography>
                ) : null}
                {line.instructions ? (
                  <Typography variant="B2" tone="muted" className="mt-1 wrap-anywhere">
                    {line.instructions}
                  </Typography>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      ) : null}
      {checkout.instructions || checkout.needsCutlery ? (
        <div className="space-y-1 border-t border-outline-variant pt-3">
          {checkout.instructions ? (
            <Typography variant="B2" tone="muted" className="wrap-anywhere">
              Table note: {checkout.instructions}
            </Typography>
          ) : null}
          {checkout.needsCutlery ? (
            <Typography variant="B2" tone="muted">
              Cutlery requested
            </Typography>
          ) : null}
        </div>
      ) : null}
      <div className={showItems ? "border-t border-outline-variant pt-3" : undefined}>
        <CustomerPriceBreakdown prices={checkout} billing={checkout.billingSettings} />
      </div>
    </div>
  );
}

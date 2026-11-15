"use client";

import { type ReactNode, useState } from "react";
import Image from "next/image";
import Link from "next/link";

import {
  Alert as NativeM3Alert,
  AlertDescription as NativeM3AlertDescription,
  AlertTitle as NativeM3AlertTitle,
} from "@workspace/ui/components/m3e/alert";
import { Button } from "@workspace/ui/components/m3e/button";
import {
  Card as NativeM3Card,
  CardContent as NativeM3CardContent,
} from "@workspace/ui/components/m3e/card";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
} from "@workspace/ui/components/m3e/field";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { RadioGroupItem } from "@workspace/ui/components/m3e/radio-group";
import { Skeleton } from "@workspace/ui/components/m3e/skeleton";
import { formatMoney } from "@workspace/ui/lib/currency";

import { type Checkout, type CheckoutLine } from "@/lib/customer-checkout";
import { checkoutPreview } from "@/lib/customer-checkout-adapter";
import { orderTaxLabel } from "@/lib/order-pricing";

import { CustomerAppShell } from "@/components/layout/app-shell";

import { CustomerBackBar } from "./customer-back-bar";
import { CustomerMoney } from "./customer-money";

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
    <div className="min-h-dvh bg-muted/45">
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
        {checkoutPreview ? (
          <p className="px-5 pt-2 text-body-small text-muted-foreground sm:px-6">
            Design preview · No real payments or orders
          </p>
        ) : null}
        {children}
      </CustomerAppShell>
    </div>
  );
}

export function CheckoutLoading() {
  return (
    <div role="status" className="space-y-6 px-5 py-6 sm:px-6">
      <span className="sr-only">Restoring your order</span>
      <Skeleton></Skeleton>
      <Skeleton></Skeleton>
      <Skeleton></Skeleton>
      <Skeleton></Skeleton>
    </div>
  );
}

export function MissingCheckout({
  restaurantSlug,
  title = "Your cart is waiting",
  description = "Add a few dishes from the menu, then choose how you’d like to pay.",
}: {
  restaurantSlug: string;
  title?: string;
  description?: string;
}) {
  return (
    <section className="mx-auto grid max-w-lg justify-items-center px-5 py-16 text-center sm:px-6">
      <span className="grid size-20 place-items-center rounded-full bg-secondary-container text-primary">
        <Icon name="shopping_bag" aria-hidden="true" className="size-8" />
      </span>
      <h1 className={"text-headline-small"}>{title}</h1>
      <p className={"text-body-medium"}>{description}</p>
      <Button nativeButton={false} role="link" render={<Link href={`/r/${restaurantSlug}`} />}>
        Explore the menu
      </Button>
    </section>
  );
}

export function CheckoutContext({ checkout }: { checkout: Checkout }) {
  return (
    <p className="mb-5 flex flex-wrap items-center gap-x-2 gap-y-1 text-body-small text-muted-foreground">
      <Icon name="location_on" aria-hidden="true" className="size-3.5 text-primary" />
      <span className="font-semibold text-foreground">{checkout.tableLabel}</span>
      <span aria-hidden="true">·</span>
      <span>{checkout.restaurantName}</span>
    </p>
  );
}

export function CheckoutPreviewNotice() {
  return checkoutPreview ? (
    <NativeM3Alert variant={"default"} role={"status"}>
      {<Icon name="science" className="size-4" />}
      <NativeM3AlertTitle>{"Checkout preview"}</NativeM3AlertTitle>
      <NativeM3AlertDescription>
        This is a local preview. No money is charged and no real order is sent.
      </NativeM3AlertDescription>
    </NativeM3Alert>
  ) : null;
}

export function CheckoutChoice({
  name,
  value,
  title,
  description,
  leading,
  badge,
  disabled = false,
}: {
  name: string;
  value: string;
  title: string;
  description: string;
  leading?: ReactNode;
  badge?: ReactNode;
  disabled?: boolean;
}) {
  return (
    <Field orientation="horizontal" data-disabled={disabled}>
      <RadioGroupItem id={`${name}-${value}`} value={value} disabled={disabled} />
      {leading && <span aria-hidden="true">{leading}</span>}
      <FieldContent>
        <FieldLabel htmlFor={`${name}-${value}`}>
          {title}
          {badge}
        </FieldLabel>
        <FieldDescription>{description}</FieldDescription>
      </FieldContent>
    </Field>
  );
}

function CheckoutDish({ line }: { line: CheckoutLine }) {
  const [failed, setFailed] = useState(false);
  return (
    <li className="flex items-start gap-3 py-4 first:pt-0 last:pb-0">
      {line.image && (
        <div className="relative size-14 shrink-0 overflow-hidden rounded-md bg-muted">
          {failed ? (
            <span className="grid size-full place-items-center text-muted-foreground">
              <Icon name="hide_image" className="size-4" aria-hidden="true" />
              <span className="sr-only">Image unavailable</span>
            </span>
          ) : (
            <Image
              fill
              alt={line.imageAlt}
              src={line.image}
              sizes="56px"
              className="object-contain p-1"
              onError={() => setFailed(true)}
            />
          )}
        </div>
      )}
      <div className="min-w-0 flex-1">
        <p className={"text-label-large"}>{line.name}</p>
        <p className={"text-body-small"}>
          {line.quantity} × {formatMoney(line.price)}
        </p>
        {line.selectedOptions?.length ? (
          <p className="mt-2 text-body-small text-muted-foreground">
            {line.selectedOptions.map((option) => `${option.group}: ${option.name}`).join(" · ")}
          </p>
        ) : null}
        {line.instructions ? <p className={"text-body-small"}>{line.instructions}</p> : null}
      </div>
      <p className={"text-label-large"}>
        <CheckoutMoney value={line.quantity * line.price} />
      </p>
    </li>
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
    <NativeM3Card variant={"outlined"}>
      <NativeM3CardContent>
        <h2 className={"text-title-large"}>Your order</h2>
        <p className={"text-body-small"}>
          {checkout.itemCount} {checkout.itemCount === 1 ? "item" : "items"} · {checkout.tableLabel}
        </p>
        {showItems ? (
          <ul className="mt-5 divide-y divide-border" aria-label="Order items">
            {checkout.lines.map((line) => (
              <CheckoutDish key={line.id} line={line} />
            ))}
          </ul>
        ) : null}
        {checkout.instructions || checkout.needsCutlery ? (
          <div className="mt-4 border-t border-border pt-4 text-body-small text-muted-foreground">
            {checkout.instructions ? <p>Table note: {checkout.instructions}</p> : null}
            {checkout.needsCutlery ? (
              <p className={checkout.instructions ? "mt-1" : ""}>Cutlery requested</p>
            ) : null}
          </div>
        ) : null}
        <dl className="mt-5 space-y-3 border-t border-border pt-5">
          {[
            ["Item subtotal", checkout.subtotal],
            [checkout.billingSettings?.chargeLabel ?? "Dine-in service fee", checkout.serviceFee],
            ...(checkout.roundOff ? [["Round off", checkout.roundOff]] : []),
            [orderTaxLabel(checkout.billingSettings), checkout.taxes],
          ].map(([label, value]) => (
            <div key={label} className="flex justify-between gap-4">
              <dt className={"text-body-medium"}>{label}</dt>
              <dd className={"text-body-medium"}>
                <CheckoutMoney value={Number(value)} />
              </dd>
            </div>
          ))}
          <div className="flex justify-between gap-4 border-t border-border pt-4">
            <dt className={"text-title-large"}>Total</dt>
            <dd className={"text-title-large"}>
              <CheckoutMoney value={checkout.total} />
            </dd>
          </div>
        </dl>
      </NativeM3CardContent>
    </NativeM3Card>
  );
}

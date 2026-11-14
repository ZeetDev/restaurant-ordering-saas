"use client";

import { type ReactNode, useState } from "react";
import Image from "next/image";
import Link from "next/link";

import {
  IconCheck,
  IconFlask,
  IconMapPin,
  IconPhotoOff,
  IconShoppingBag,
} from "@tabler/icons-react";
import { CustomerAppShell } from "@workspace/ui/components/app-shell";
import { Button } from "@workspace/ui/components/button";
import { Skeleton } from "@workspace/ui/components/m3e/skeleton";
import { Notice } from "@workspace/ui/components/notice";
import { Surface } from "@workspace/ui/components/surface";
import { Description, Text } from "@workspace/ui/components/typography";
import { formatMoney } from "@workspace/ui/lib/currency";

import type { Checkout, CheckoutLine } from "@/lib/customer-checkout";
import { checkoutPreview } from "@/lib/customer-checkout-adapter";
import { orderTaxLabel } from "@/lib/order-pricing";

import { CustomerBackBar } from "./customer-back-bar";
import styles from "./customer-checkout.module.css";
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
          <p className="px-5 pt-2 text-caption text-muted-foreground sm:px-6">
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
      <Skeleton className="h-8 w-56" />
      <Skeleton className="h-5 w-40" />
      <Skeleton className="h-24 rounded-card" />
      <Skeleton className="h-64 rounded-card" />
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
        <IconShoppingBag aria-hidden="true" className="size-8" />
      </span>
      <Text as="h1" variant="title" align="center" className="mt-6">
        {title}
      </Text>
      <Description align="center" className="mt-2">
        {description}
      </Description>
      <Button
        className="mt-6"
        nativeButton={false}
        role="link"
        render={<Link href={`/r/${restaurantSlug}`} />}
      >
        Explore the menu
      </Button>
    </section>
  );
}

export function CheckoutContext({ checkout }: { checkout: Checkout }) {
  return (
    <p className="mb-5 flex flex-wrap items-center gap-x-2 gap-y-1 text-caption text-muted-foreground">
      <IconMapPin aria-hidden="true" className="size-3.5 text-primary" />
      <span className="font-semibold text-foreground">{checkout.tableLabel}</span>
      <span aria-hidden="true">·</span>
      <span>{checkout.restaurantName}</span>
    </p>
  );
}

export function CheckoutPreviewNotice() {
  return checkoutPreview ? (
    <Notice
      icon={<IconFlask className="size-4" />}
      title="Checkout preview"
      className="mt-6"
      tone="neutral"
    >
      This is a local preview. No money is charged and no real order is sent.
    </Notice>
  ) : null;
}

export function CheckoutChoice({
  name,
  value,
  checked,
  onChange,
  title,
  description,
  leading,
  badge,
  disabled = false,
}: {
  name: string;
  value: string;
  checked: boolean;
  onChange: () => void;
  title: string;
  description: string;
  leading?: ReactNode;
  badge?: ReactNode;
  disabled?: boolean;
}) {
  return (
    <label className={styles.choice} data-selected={checked}>
      <input
        className={styles.radio}
        type="radio"
        disabled={disabled}
        name={name}
        value={value}
        checked={checked}
        onChange={onChange}
      />
      {leading ? (
        <span aria-hidden="true" className={styles.choiceIcon}>
          {leading}
        </span>
      ) : null}
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-2">
          <span className="text-label font-bold">{title}</span>
          {badge}
        </span>
        <span className="mt-1 block text-body text-muted-foreground">{description}</span>
      </span>
      <span aria-hidden="true" className={styles.radioMark}>
        {checked ? <IconCheck className="size-3.5" /> : null}
      </span>
    </label>
  );
}

function CheckoutDish({ line }: { line: CheckoutLine }) {
  const [failed, setFailed] = useState(false);
  return (
    <li className="flex items-start gap-3 py-4 first:pt-0 last:pb-0">
      {line.image && (
        <div className="relative size-14 shrink-0 overflow-hidden rounded-inset bg-muted">
          {failed ? (
            <span className="grid size-full place-items-center text-muted-foreground">
              <IconPhotoOff className="size-4" aria-hidden="true" />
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
        <Text variant="label" className="wrap-anywhere">
          {line.name}
        </Text>
        <Description size="caption" className="mt-1">
          {line.quantity} × {formatMoney(line.price)}
        </Description>
        {line.selectedOptions?.length ? (
          <p className="mt-2 text-caption text-muted-foreground">
            {line.selectedOptions.map((option) => `${option.group}: ${option.name}`).join(" · ")}
          </p>
        ) : null}
        {line.instructions ? (
          <Description size="caption" className="mt-1">
            {line.instructions}
          </Description>
        ) : null}
      </div>
      <Text variant="label" numeric className="shrink-0">
        <CheckoutMoney value={line.quantity * line.price} />
      </Text>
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
    <Surface variant="flat" className="mt-6">
      <Text as="h2" variant="heading">
        Your order
      </Text>
      <Description size="caption" className="mt-1">
        {checkout.itemCount} {checkout.itemCount === 1 ? "item" : "items"} · {checkout.tableLabel}
      </Description>
      {showItems ? (
        <ul className="mt-5 divide-y divide-border" aria-label="Order items">
          {checkout.lines.map((line) => (
            <CheckoutDish key={line.id} line={line} />
          ))}
        </ul>
      ) : null}
      {checkout.instructions || checkout.needsCutlery ? (
        <div className="mt-4 border-t border-border pt-4 text-caption text-muted-foreground">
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
            <Text as="dt" variant="body" tone="muted">
              {label}
            </Text>
            <Text as="dd" variant="body" numeric>
              <CheckoutMoney value={Number(value)} />
            </Text>
          </div>
        ))}
        <div className="flex justify-between gap-4 border-t border-border pt-4">
          <Text as="dt" variant="heading">
            Total
          </Text>
          <Text as="dd" variant="heading" numeric>
            <CheckoutMoney value={checkout.total} />
          </Text>
        </div>
      </dl>
    </Surface>
  );
}

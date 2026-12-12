"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import { hapticFeedback } from "@workspace/ui/behavior/haptics";
import { SlidingNumber } from "@workspace/ui/behavior/sliding-number";
import { Badge } from "@workspace/ui/components/m3e/badge";
import { Button } from "@workspace/ui/components/m3e/button";
import { Card, CardContent, CardFooter, CardHeader } from "@workspace/ui/components/m3e/card";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@workspace/ui/components/m3e/dialog";
import { Empty, EmptyHeader, EmptyMedia } from "@workspace/ui/components/m3e/empty";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Shape } from "@workspace/ui/components/m3e/shape";
import { Skeleton } from "@workspace/ui/components/m3e/skeleton";
import { ToggleGroup, ToggleGroupItem } from "@workspace/ui/components/m3e/toggle-group";
import { Typography } from "@workspace/ui/components/m3e/typography";
import { formatMoney } from "@workspace/ui/lib/currency";
import { useTheme } from "next-themes";

import { guestCardMenu } from "@/data/static/guest-card-showcase";
import { staffCardBill, staffCardPreviousReceipt } from "@/data/static/staff-card-showcase";

import { FeaturedDishCard, MenuDishCard } from "./guest-card-showcase";

const subscribeToHydration = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

function GuestStates({ compact }: { compact: boolean }) {
  const [quantity, setQuantity] = useState(0);
  const soldOut = guestCardMenu.compact.find((dish) => !("product" in dish));

  return (
    <section aria-labelledby="state-card-menu" className="grid gap-3">
      <Typography as="h3" id="state-card-menu" variant="H2">
        Menu availability
      </Typography>
      <FeaturedDishCard
        compact={compact}
        heading="h4"
        limitReached={quantity >= 5}
        onAdd={() => {
          hapticFeedback("selection");
          setQuantity((count) => Math.min(count + 1, 5));
        }}
      />
      <Typography as="p" variant="B2" role="status" className="sr-only">
        {quantity === 0
          ? "Cart empty"
          : `${quantity} ${quantity === 1 ? "portion" : "portions"} in cart`}
      </Typography>
      <div className="grid gap-3 @2xl:grid-cols-2">
        {soldOut && <MenuDishCard dish={soldOut} compact limitReached={false} onAdd={() => {}} />}
        <Card variant="outlined">
          {quantity === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <Icon name="shopping_bag" />
                </EmptyMedia>
                <Typography as="h4" variant="S1">
                  Your cart is empty
                </Typography>
                <Typography variant="B2" tone="muted">
                  Choose a portion of paneer tikka to get started.
                </Typography>
              </EmptyHeader>
            </Empty>
          ) : (
            <>
              <CardHeader>
                <Typography as="h4" variant="S1">
                  Your cart
                </Typography>
                <Typography as="p" variant="B2">
                  <SlidingNumber value={quantity} /> {quantity === 1 ? "portion" : "portions"} added
                </Typography>
              </CardHeader>
              <CardFooter>
                <Button
                  variant="text"
                  onClick={() => {
                    hapticFeedback("selection");
                    setQuantity(0);
                  }}
                >
                  Clear sample cart
                </Button>
              </CardFooter>
            </>
          )}
        </Card>
      </div>
    </section>
  );
}

function PaymentCard({ confirmed = false }: { confirmed?: boolean }) {
  const bill = staffCardBill;
  const receipt = staffCardPreviousReceipt;
  const table = confirmed ? receipt.table : bill.table;
  const amount = formatMoney(confirmed ? receipt.amount : bill.due);
  const status = confirmed ? "Payment confirmed" : "Payment pending";

  return (
    <Dialog
      onOpenChange={(open) => {
        if (open) hapticFeedback("selection");
      }}
    >
      <Card
        size="lg"
        variant={confirmed ? "filled" : "outlined"}
        className={confirmed ? "bg-primary-container text-on-primary-container" : undefined}
      >
        <CardContent className="flex flex-wrap items-start justify-between gap-4">
          <div className="grid justify-items-start gap-2">
            <Typography as="h4" variant="H2">
              Table {table}
            </Typography>
            <Badge variant={confirmed ? "default" : "tertiary"}>
              <Icon name={confirmed ? "check_circle" : "schedule"} data-icon="inline-start" />
              {status}
            </Badge>
          </div>
          {confirmed && (
            <Shape
              name="6-sided-cookie"
              aria-hidden
              className="grid size-16 shrink-0 place-items-center bg-primary text-on-primary"
            >
              <Icon name="check" size={32} />
            </Shape>
          )}
        </CardContent>
        <CardContent className="grid gap-1">
          <Typography variant={confirmed ? "Display" : "Total"}>{amount}</Typography>
          <Typography variant="B2">
            {confirmed ? `Paid in cash · ${receipt.reference}` : `Amount due · Visit ${bill.visit}`}
          </Typography>
        </CardContent>
        <CardFooter className="mt-auto">
          <DialogTrigger render={<Button variant={confirmed ? "filled" : "tonal"} />}>
            {confirmed ? "View receipt" : "View payment status"}
          </DialogTrigger>
        </CardFooter>
      </Card>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>
            {confirmed ? "Receipt" : status} · Table {table}
          </DialogTitle>
          <DialogDescription>
            {confirmed
              ? `${amount} paid in cash at ${receipt.time}. Receipt ${receipt.reference}.`
              : `Awaiting payment of ${amount} for visit ${bill.visit}.`}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose render={<Button variant="text" />}>Close</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function PaymentLookupCard() {
  const [stage, setStage] = useState<"retry" | "loading" | "ready">("retry");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const loading = stage === "loading";
  const title = {
    retry: "Couldn’t load the bill",
    loading: "Loading bill",
    ready: "Payment pending",
  }[stage];

  useEffect(
    () => () => {
      if (timer.current !== null) clearTimeout(timer.current);
    },
    [],
  );

  return (
    <Card variant="elevated">
      <CardHeader>
        <Typography as="h4" variant="S1">
          Table {staffCardBill.table}
        </Typography>
        <Typography as="p" variant="B2" tone="muted">
          Payment lookup
        </Typography>
      </CardHeader>
      <CardContent className="grid min-h-20 content-start gap-2">
        <Typography variant="S2" tone={stage === "retry" ? "error" : undefined} role="status">
          {title}
        </Typography>
        {loading ? (
          <div aria-hidden="true" className="grid gap-2">
            <Skeleton className="h-4 w-32 motion-reduce:animate-none" />
            <Skeleton className="h-3 w-24 motion-reduce:animate-none" />
          </div>
        ) : (
          <Typography variant="B2" tone="muted">
            {stage === "retry"
              ? "Reconnect and try again."
              : `${formatMoney(staffCardBill.due)} due · Visit ${staffCardBill.visit}`}
          </Typography>
        )}
      </CardContent>
      <CardFooter className="mt-auto">
        <Button
          variant="tonal"
          disabled={loading}
          focusableWhenDisabled
          onClick={() => {
            if (timer.current !== null) return;
            hapticFeedback("selection");
            if (stage === "ready") {
              setStage("retry");
              return;
            }
            setStage("loading");
            timer.current = setTimeout(() => {
              timer.current = null;
              setStage("ready");
            }, 1500);
          }}
        >
          {loading ? "Checking bill" : stage === "ready" ? "Replay lookup" : "Retry lookup"}
        </Button>
      </CardFooter>
    </Card>
  );
}

function TableSelectionCard() {
  const [selected, setSelected] = useState(true);
  return (
    <div className="grid content-start gap-3">
      <Card
        interactive
        variant="outlined"
        render={<button type="button" />}
        aria-pressed={selected}
        aria-label={`Select Table ${staffCardBill.table} for bill review`}
        className="text-left aria-pressed:border-transparent aria-pressed:bg-secondary-container aria-pressed:text-on-secondary-container"
        onClick={() => {
          hapticFeedback("selection");
          setSelected((current) => !current);
        }}
      >
        <CardContent render={<span />} className="flex items-center justify-between gap-3">
          <span className="grid gap-1">
            <Typography as="span" variant="S1">
              Table {staffCardBill.table}
            </Typography>
            <Typography as="span" variant="B2">
              {selected ? "Selected for bill review" : "Select for bill review"}
            </Typography>
          </span>
          <Icon name={selected ? "check_circle" : "radio_button_unchecked"} fill={selected} />
        </CardContent>
      </Card>
      <Typography variant="B2" tone="muted">
        Tab to the table to see focus. Hold Space or press and hold to see the pressed state.
      </Typography>
    </div>
  );
}

export function StateCardShowcase() {
  const [compact, setCompact] = useState(false);
  const { theme, setTheme } = useTheme();
  const hydrated = useSyncExternalStore(subscribeToHydration, getClientSnapshot, getServerSnapshot);
  const mode = theme === "dark" || theme === "light" ? theme : "system";

  return (
    <section
      aria-labelledby="state-card-heading"
      className="grid min-w-0 gap-8 pt-6 sm:gap-10 sm:pt-8"
    >
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid gap-1">
          <Typography as="h2" id="state-card-heading" variant="H1">
            Card states
          </Typography>
          <Typography variant="B2" tone="muted">
            Interactive examples with sample orders and payments.
          </Typography>
        </div>
        <div className="flex flex-wrap gap-3">
          <ToggleGroup
            aria-label="Card layout"
            size="sm"
            spacing={0}
            value={[compact ? "compact" : "wide"]}
            onValueChange={([value]) => {
              if (!value) return;
              hapticFeedback("selection");
              setCompact(value === "compact");
            }}
          >
            <ToggleGroupItem value="compact">Compact</ToggleGroupItem>
            <ToggleGroupItem value="wide">Wide</ToggleGroupItem>
          </ToggleGroup>
          <ToggleGroup
            aria-label="Color mode"
            size="sm"
            spacing={0}
            value={hydrated ? [mode] : []}
            onValueChange={([value]) => {
              if (!value) return;
              hapticFeedback("selection");
              setTheme(value);
            }}
          >
            <ToggleGroupItem value="light">Light</ToggleGroupItem>
            <ToggleGroupItem value="dark">Dark</ToggleGroupItem>
            <ToggleGroupItem value="system">Device</ToggleGroupItem>
          </ToggleGroup>
        </div>
      </header>
      <div
        className={
          compact ? "@container mx-auto grid w-full max-w-sm gap-8" : "@container grid gap-8"
        }
      >
        <GuestStates compact={compact} />
        <section aria-labelledby="state-card-payments" className="grid gap-3">
          <Typography as="h3" id="state-card-payments" variant="H2">
            Payment states
          </Typography>
          <div className="grid gap-3 @2xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
            <PaymentCard />
            <PaymentCard confirmed />
          </div>
          <div className="grid gap-3 @2xl:grid-cols-2">
            <PaymentLookupCard />
            <TableSelectionCard />
          </div>
        </section>
      </div>
    </section>
  );
}

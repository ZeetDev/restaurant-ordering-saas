"use client";

import { useRef, useState } from "react";

import { hapticFeedback } from "@workspace/ui/behavior/haptics";
import { QuantityControl } from "@workspace/ui/behavior/quantity-control";
import { Badge } from "@workspace/ui/components/m3e/badge";
import { Button } from "@workspace/ui/components/m3e/button";
import { Card, CardContent, CardFooter, CardHeader } from "@workspace/ui/components/m3e/card";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@workspace/ui/components/m3e/collapsible";
import { Icon } from "@workspace/ui/components/m3e/icon";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/m3e/select";
import { Separator } from "@workspace/ui/components/m3e/separator";
import { Shape } from "@workspace/ui/components/m3e/shape";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@workspace/ui/components/m3e/sheet";
import { toast } from "@workspace/ui/components/m3e/sonner";
import { Typography } from "@workspace/ui/components/m3e/typography";
import { formatMoney } from "@workspace/ui/lib/currency";

import { orderPricing, orderTaxLabel } from "@/lib/order-pricing";

import { CustomerMenuPhoto } from "@/components/customer/customer-menu-photo";
import { CustomerMoney } from "@/components/customer/customer-money";

import { customerCartPricing } from "@/data/static/customer-cart";
import {
  type GuestCardChoice,
  type GuestCardDish,
  guestCardFeatured,
  guestCardInitialCart,
  type GuestCardLine,
  guestCardMealDishes,
  guestCardMenu,
  type GuestCardProductId,
  guestCardProducts,
  guestCardVisit,
} from "@/data/static/guest-card-showcase";

import { MenuBrowseCardShowcase } from "./menu-browse-cards";

const maxQuantity = customerCartPricing.maximumItemQuantity;
const menuPrice = (value: number) => formatMoney(value).replace(/\.00$/, "");
const visit = guestCardVisit;

function choicesFor(product: GuestCardProductId) {
  const details = guestCardProducts[product];
  return "choices" in details ? details.choices : [];
}

function unitPrice(product: GuestCardProductId, choice?: string) {
  return (
    guestCardProducts[product].price +
    (choicesFor(product).find((item) => item.value === choice)?.extra ?? 0)
  );
}

function ModifierSelect({
  label,
  icon,
  choices,
  value,
  onValueChange,
  accessibleLabel = label,
}: {
  label: string;
  icon: string;
  choices: GuestCardChoice[];
  value: string | undefined;
  onValueChange: (value: string) => void;
  accessibleLabel?: string;
}) {
  return (
    <Select
      value={value}
      items={choices}
      onValueChange={(next) => {
        if (!next || next === value) return;
        hapticFeedback("selection");
        onValueChange(next);
      }}
    >
      <SelectTrigger
        aria-label={accessibleLabel}
        label={label}
        leadingIcon={<Icon name={icon} />}
        className="w-full"
      >
        <SelectValue placeholder={label === "Drink" ? "Choose a drink" : "Choose a portion"} />
      </SelectTrigger>
      <SelectContent>
        {choices.map(({ value: id, label: name, extra }) => (
          <SelectItem key={id} value={id}>
            {name}
            {extra > 0 ? ` (+${menuPrice(extra)})` : ""}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function FeaturedDishCard({
  compact = false,
  heading = "h3",
  limitReached,
  onAdd,
}: {
  compact?: boolean;
  heading?: "h3" | "h4";
  limitReached: boolean;
  onAdd: (product: GuestCardProductId, choice?: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [portion, setPortion] = useState("regular");
  const featured = guestCardProducts.paneer;

  return (
    <Collapsible
      open={open}
      onOpenChange={(next) => {
        hapticFeedback("selection");
        setOpen(next);
      }}
    >
      <Card size="lg">
        <CardContent
          className={
            compact ? "grid items-center gap-4" : "grid items-center gap-4 sm:grid-cols-2 sm:gap-7"
          }
        >
          <Shape
            name="4-sided-cookie"
            className={
              compact
                ? "h-auto w-full max-w-72 justify-self-center bg-tertiary-container"
                : "h-auto w-full max-w-72 justify-self-center bg-tertiary-container sm:order-last"
            }
          >
            <CustomerMenuPhoto
              src={guestCardFeatured.image}
              alt={guestCardFeatured.alt}
              sizes="(max-width: 420px) 72vw, 288px"
              className="object-cover"
              eager
            />
          </Shape>
          <div className="grid min-w-0 justify-items-start gap-3">
            <Badge variant="secondary">
              <Icon name="restaurant" data-icon="inline-start" />
              Featured dish
            </Badge>
            <Typography as={heading} variant="Display" className="text-balance">
              {featured.name}
            </Typography>
            <Typography variant="B2" tone="muted">
              {guestCardFeatured.description}
            </Typography>
            <Typography variant="S2">From {menuPrice(featured.price)}</Typography>
            <CollapsibleTrigger render={<Button variant={open ? "text" : "filled"} />}>
              {open ? "Hide options" : "Choose options"}
              <Icon name={open ? "expand_less" : "arrow_forward"} />
            </CollapsibleTrigger>
          </div>
        </CardContent>
        <CollapsibleContent>
          <CardContent className="grid gap-4">
            <Separator />
            <div
              className={
                compact
                  ? "grid items-center gap-4"
                  : "grid items-center gap-4 sm:grid-cols-[minmax(0,1fr)_auto]"
              }
            >
              <ModifierSelect
                label="Portion"
                icon="restaurant"
                choices={featured.choices}
                value={portion}
                onValueChange={setPortion}
              />
              <Button disabled={limitReached} onClick={() => onAdd("paneer", portion)}>
                <Icon name="add" />
                Add to cart
                <CustomerMoney value={unitPrice("paneer", portion)} />
              </Button>
            </div>
            {limitReached && (
              <Typography variant="B2" tone="muted">
                Cart limit reached for this dish.
              </Typography>
            )}
          </CardContent>
        </CollapsibleContent>
      </Card>
    </Collapsible>
  );
}

export function MenuDishCard({
  dish,
  compact = false,
  limitReached,
  onAdd,
}: {
  dish: GuestCardDish;
  compact?: boolean;
  limitReached: boolean;
  onAdd: (product: GuestCardProductId) => void;
}) {
  const available = dish.product !== undefined;

  return (
    <Card variant={compact ? "outlined" : "elevated"} className={compact ? undefined : "h-full"}>
      <CardContent
        className={compact ? "grid grid-cols-[5rem_minmax(0,1fr)] items-start gap-3" : "grid gap-3"}
      >
        <div
          className={
            compact
              ? "relative aspect-square overflow-hidden rounded-lg bg-surface-container-high"
              : "relative aspect-[16/9] overflow-hidden rounded-lg bg-surface-container-high"
          }
        >
          <CustomerMenuPhoto
            src={dish.image}
            alt={dish.alt}
            sizes={compact ? "80px" : "(max-width: 639px) 90vw, 360px"}
            className="object-cover"
          />
        </div>
        <div className="grid min-w-0 gap-2">
          <Typography as="h4" variant="S2">
            {dish.name}
          </Typography>
          {!compact && (
            <Typography variant="B2" tone="muted">
              {dish.description}
            </Typography>
          )}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <Badge variant="secondary">
              <Icon name="eco" data-icon="inline-start" />
              {dish.dietary}
            </Badge>
            <Typography as="span" variant="Caption" tone={available ? "muted" : "error"}>
              {available ? "Available" : "Sold out"}
            </Typography>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Typography as="span" variant="S2">
              {menuPrice(dish.price)}
            </Typography>
            <Button
              variant="tonal"
              size={compact ? "icon-sm" : "sm"}
              aria-label={`Add ${dish.name}`}
              disabled={!available || limitReached}
              onClick={() => {
                if (dish.product) onAdd(dish.product);
              }}
            >
              <Icon name="add" />
              {!compact && "Add"}
            </Button>
          </div>
          {limitReached && (
            <Typography variant="Caption" tone="muted">
              Cart limit reached.
            </Typography>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function MealBundleCard({
  limitReached,
  onAdd,
}: {
  limitReached: boolean;
  onAdd: (product: GuestCardProductId, choice?: string) => void;
}) {
  const [drink, setDrink] = useState("lime");
  const meal = guestCardProducts.meal;

  return (
    <Card size="lg" variant="filled">
      <CardHeader>
        <Typography as="h3" variant="S1">
          {meal.name}
        </Typography>
        <Typography variant="B2" tone="muted">
          Meal bundle for one
        </Typography>
      </CardHeader>
      <CardContent className="grid gap-4">
        <ul className="grid gap-2">
          {guestCardMealDishes.map((dish) => (
            <li key={dish} className="flex items-center gap-2">
              <Icon name="check" className="text-primary" />
              <Typography as="span" variant="B2">
                {dish}
              </Typography>
            </li>
          ))}
        </ul>
        <ModifierSelect
          label="Drink"
          icon="local_drink"
          choices={meal.choices}
          value={drink}
          onValueChange={setDrink}
        />
        <Separator />
        <dl className="flex flex-wrap items-center justify-between gap-2">
          <Typography as="dt" variant="S3">
            Bundle total
          </Typography>
          <Typography as="dd" variant="Total">
            <CustomerMoney value={unitPrice("meal", drink)} />
          </Typography>
        </dl>
        {limitReached && (
          <Typography variant="B2" tone="muted">
            Cart limit reached for this bundle.
          </Typography>
        )}
      </CardContent>
      <CardFooter>
        <Button variant="tonal" disabled={limitReached} onClick={() => onAdd("meal", drink)}>
          <Icon name="add" />
          Add bundle
        </Button>
      </CardFooter>
    </Card>
  );
}

function PriceRows({
  rows,
  animated = false,
}: {
  rows: ReadonlyArray<readonly [string, number]>;
  animated?: boolean;
}) {
  return (
    <dl className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-2">
      {rows.map(([label, value]) => (
        <div className="contents" key={label}>
          <Typography as="dt" variant="B2">
            {label}
          </Typography>
          <Typography as="dd" variant="B2" className="text-right">
            {animated ? <CustomerMoney value={value} /> : formatMoney(value)}
          </Typography>
        </div>
      ))}
    </dl>
  );
}

function CartSummaryCard({
  lines,
  countFor,
  onQuantity,
  onChoice,
}: {
  lines: GuestCardLine[];
  countFor: (product: GuestCardProductId) => number;
  onQuantity: (line: GuestCardLine, quantity: number) => void;
  onChoice: (line: GuestCardLine, choice: string) => void;
}) {
  const pricing = orderPricing(
    lines.reduce((total, line) => total + unitPrice(line.product, line.choice) * line.quantity, 0),
  );
  const charges = [
    ["Subtotal", pricing.subtotal],
    ["Service charge", pricing.serviceFee],
    [orderTaxLabel(), pricing.taxes],
  ] as const;

  return (
    <Card size="lg" variant="outlined" id="guest-card-cart" tabIndex={-1} className="scroll-mt-4">
      <CardHeader>
        <Typography as="h3" variant="S1">
          Cart summary
        </Typography>
        <Typography variant="B2" tone="muted">
          Table {visit.table}
        </Typography>
      </CardHeader>
      <CardContent className="grid gap-4">
        {lines.length ? (
          <>
            <ul className="grid gap-4">
              {lines.map((line) => {
                const product = guestCardProducts[line.product];
                const choices = choicesFor(line.product);
                const option = choices.find(({ value }) => value === line.choice);
                return (
                  <li key={line.id} className="grid gap-3 border-b border-outline-variant pb-4">
                    <div className="flex items-start justify-between gap-2">
                      <Typography as="h4" variant="S2">
                        {product.name}
                      </Typography>
                      <Typography as="span" variant="S2" className="shrink-0">
                        <CustomerMoney
                          value={unitPrice(line.product, line.choice) * line.quantity}
                        />
                      </Typography>
                    </div>
                    <QuantityControl
                      label={option ? `${product.name}, ${option.label}` : product.name}
                      value={line.quantity}
                      max={maxQuantity - countFor(line.product) + line.quantity}
                      onValueChange={(next) => onQuantity(line, next)}
                    />
                    {"choiceLabel" in product && (
                      <ModifierSelect
                        label={product.choiceLabel}
                        icon={product.choiceLabel === "Drink" ? "local_drink" : "restaurant"}
                        choices={choices}
                        value={line.choice}
                        onValueChange={(next) => onChoice(line, next)}
                        accessibleLabel={`${product.choiceLabel} for ${product.name}`}
                      />
                    )}
                  </li>
                );
              })}
            </ul>
            <PriceRows rows={charges} animated />
            <dl className="flex flex-wrap items-center justify-between gap-2">
              <Typography as="dt" variant="S3">
                Estimated total
              </Typography>
              <Typography as="dd" variant="Total">
                <CustomerMoney value={pricing.total} />
              </Typography>
            </dl>
          </>
        ) : (
          <Typography variant="B2" tone="muted" role="status">
            Your cart is empty. Add a dish to see your total.
          </Typography>
        )}
      </CardContent>
      <CardFooter>
        <Sheet>
          <SheetTrigger
            render={<Button />}
            disabled={!lines.length}
            onClick={() => hapticFeedback("selection")}
          >
            Review checkout
            <Icon name="arrow_forward" />
          </SheetTrigger>
          <SheetContent side="bottom" className="mx-auto max-h-dvh max-w-[820px] overflow-y-auto">
            <SheetHeader>
              <SheetTitle>Checkout review</SheetTitle>
              <SheetDescription>Sample checkout for Table {visit.table}.</SheetDescription>
            </SheetHeader>
            <div className="grid gap-4 px-6 pb-6">
              <PriceRows rows={charges} animated />
              <Separator />
              <dl className="flex flex-wrap items-center justify-between gap-2">
                <Typography as="dt" variant="S3">
                  Estimated total
                </Typography>
                <Typography as="dd" variant="Total">
                  <CustomerMoney value={pricing.total} />
                </Typography>
              </dl>
            </div>
            <SheetFooter className="pb-[max(1rem,env(safe-area-inset-bottom))]">
              <SheetClose render={<Button variant="tonal" />}>Back to cart</SheetClose>
            </SheetFooter>
          </SheetContent>
        </Sheet>
      </CardFooter>
    </Card>
  );
}

function OrderTrackerCard() {
  return (
    <Card size="lg" variant="filled">
      <CardHeader>
        <Typography as="h3" variant="S1">
          Order tracker
        </Typography>
        <Typography variant="B2" tone="muted">
          Order #{visit.order} · Table {visit.table}
        </Typography>
      </CardHeader>
      <CardContent>
        <ol className="grid gap-4">
          <li className="flex items-center gap-3">
            <div className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-on-primary">
              <Icon name="check" size={18} />
            </div>
            <Typography as="span" variant="S3">
              Order accepted
            </Typography>
          </li>
          <li aria-current="step" className="flex items-start gap-3">
            <div className="grid size-8 shrink-0 place-items-center rounded-full bg-secondary-container text-on-secondary-container">
              <Icon name="skillet" size={18} />
            </div>
            <div className="grid gap-1">
              <Typography as="span" variant="S3">
                In the kitchen
              </Typography>
              <Typography variant="B2">
                We’ll bring your food to Table {visit.table} when it’s ready.
              </Typography>
            </div>
          </li>
          <li className="flex items-center gap-3">
            <div className="grid size-8 shrink-0 place-items-center rounded-full bg-surface-container-high text-on-surface-variant">
              <Icon name="room_service" size={18} />
            </div>
            <Typography as="span" variant="S3" tone="muted">
              At your table
            </Typography>
          </li>
        </ol>
      </CardContent>
    </Card>
  );
}

function TableBillCard() {
  const entries = visit.items.map(
    ({ name, quantity, price }) => [`${quantity} × ${name}`, quantity * price] as const,
  );
  const { serviceFee, taxes, total } = orderPricing(
    entries.reduce((sum, [, value]) => sum + value, 0),
  );

  return (
    <Card size="lg" variant="outlined">
      <CardHeader>
        <Typography as="h3" variant="S1">
          Table bill
        </Typography>
        <Typography variant="B2" tone="muted">
          Table {visit.table}
        </Typography>
      </CardHeader>
      <CardContent className="grid gap-4">
        <PriceRows rows={[...entries, ["Service charge", serviceFee], [orderTaxLabel(), taxes]]} />
        <Separator />
        <PriceRows
          rows={[
            ["Table total", total],
            ["Already paid", -visit.paid],
          ]}
        />
        <dl className="flex flex-wrap items-center justify-between gap-2">
          <Typography as="dt" variant="S3">
            Remaining balance
          </Typography>
          <Typography as="dd" variant="Total">
            {formatMoney(total - visit.paid)}
          </Typography>
        </dl>
      </CardContent>
    </Card>
  );
}

export function GuestCardShowcase() {
  const [lines, setLines] = useState(guestCardInitialCart);
  const nextLineId = useRef(Math.max(...guestCardInitialCart.map((line) => line.id)) + 1);
  const countFor = (product: GuestCardProductId) =>
    lines.reduce((total, line) => total + (line.product === product ? line.quantity : 0), 0);
  const atLimit = (product: GuestCardProductId) => countFor(product) >= maxQuantity;

  function add(product: GuestCardProductId, choice?: string) {
    if (atLimit(product)) return;
    const newLine = { id: nextLineId.current++, product, choice, quantity: 1 };
    setLines((current) => {
      const matching = current.find((line) => line.product === product && line.choice === choice);
      return matching
        ? current.map((line) =>
            line.id === matching.id ? { ...line, quantity: line.quantity + 1 } : line,
          )
        : [...current, newLine];
    });
    hapticFeedback("selection");
    toast(`Added ${guestCardProducts[product].name} to your cart.`, { id: "guest-card-add" });
  }

  function changeQuantity(line: GuestCardLine, quantity: number) {
    hapticFeedback("selection");
    setLines((current) =>
      quantity
        ? current.map((entry) => (entry.id === line.id ? { ...entry, quantity } : entry))
        : current.filter((entry) => entry.id !== line.id),
    );
    if (!quantity) {
      toast(`Removed ${guestCardProducts[line.product].name} from your cart.`, {
        id: "guest-card-remove",
      });
    }
  }

  function changeChoice(line: GuestCardLine, choice: string) {
    setLines((current) => {
      const matching = current.find(
        (entry) =>
          entry.id !== line.id && entry.product === line.product && entry.choice === choice,
      );
      return current
        .filter((entry) => entry.id !== matching?.id)
        .map((entry) =>
          entry.id === line.id
            ? { ...entry, choice, quantity: entry.quantity + (matching?.quantity ?? 0) }
            : entry,
        );
    });
  }

  return (
    <section
      aria-labelledby="guest-card-heading"
      className="mx-auto grid w-full max-w-[820px] min-w-0 gap-8 pt-6 sm:gap-10 sm:pt-8"
    >
      <div className="grid gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Typography as="h2" id="guest-card-heading" variant="H1">
            Guest ordering
          </Typography>
          <Typography
            as="a"
            href="#guest-card-cart"
            variant="S3"
            className="inline-flex items-center gap-1"
            onClick={() => hapticFeedback("selection")}
          >
            <Icon name="shopping_bag" />
            View cart
          </Typography>
        </div>
        <FeaturedDishCard limitReached={atLimit("paneer")} onAdd={add} />
      </div>
      <MenuBrowseCardShowcase />
      <section aria-labelledby="guest-card-menu" className="grid gap-3">
        <Typography as="h3" id="guest-card-menu" variant="H2">
          Menu items
        </Typography>
        <div className="grid items-start gap-4 sm:grid-cols-2">
          <MenuDishCard dish={guestCardMenu.tile} limitReached={atLimit("biryani")} onAdd={add} />
          <div className="grid gap-3">
            {guestCardMenu.compact.map((dish: GuestCardDish) => (
              <MenuDishCard
                compact
                dish={dish}
                key={dish.name}
                limitReached={dish.product !== undefined && atLimit(dish.product)}
                onAdd={add}
              />
            ))}
          </div>
        </div>
      </section>
      <div className="grid items-start gap-4 sm:grid-cols-2">
        <MealBundleCard limitReached={atLimit("meal")} onAdd={add} />
        <CartSummaryCard
          lines={lines}
          countFor={countFor}
          onQuantity={changeQuantity}
          onChoice={changeChoice}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <OrderTrackerCard />
        <TableBillCard />
      </div>
    </section>
  );
}

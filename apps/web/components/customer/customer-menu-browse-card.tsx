"use client";

import Link from "next/link";

import { hapticFeedback } from "@workspace/ui/behavior/haptics";
import { QuantityControl } from "@workspace/ui/behavior/quantity-control";
import { Badge } from "@workspace/ui/components/m3e/badge";
import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Typography } from "@workspace/ui/components/m3e/typography";
import { useIsMobile } from "@workspace/ui/hooks/use-mobile";
import { formatMoney } from "@workspace/ui/lib/currency";

import { customerCartPricing } from "@/data/static/customer-cart";
import type { MenuItem } from "@/data/static/customer-menu";

import { CustomerMenuPhoto } from "./customer-menu-photo";
import styles from "./customer-menu-browse-card.module.css";

const menuPrice = (price: number) => formatMoney(price).replace(/\.00$/, "");
const maxQuantity = customerCartPricing.maximumItemQuantity;

export type MenuBrowseDish = {
  id: string;
  name: string;
  price: number;
  image: string;
  imageAlt: string;
  dietaryLabel: "Vegetarian" | "Non-vegetarian";
  spiceLabel?: "Mild" | "Medium" | "Hot";
  customerLabel?: string;
  available: boolean;
  hasOptions: boolean;
  href: string;
};

export function menuItemToBrowseDish(item: MenuItem, href: string): MenuBrowseDish {
  return {
    id: item.id,
    name: item.name,
    price: item.basePrice ?? item.price,
    image: item.image,
    imageAlt: item.imageAlt,
    dietaryLabel: item.dietaryLabel,
    spiceLabel: item.spiceLabel,
    customerLabel: item.customerLabel,
    available: item.available,
    hasOptions: !!item.optionGroups?.length,
    href,
  };
}

function DishMeta({ dish }: { dish: MenuBrowseDish }) {
  return (
    <div className={styles.meta}>
      <Badge variant="secondary">
        <Icon
          name={dish.dietaryLabel === "Vegetarian" ? "eco" : "restaurant"}
          data-icon="inline-start"
        />
        {dish.dietaryLabel}
      </Badge>
      {dish.spiceLabel === "Hot" ? (
        <Badge variant="tertiary">
          <Icon name="local_fire_department" data-icon="inline-start" />
          Hot
        </Badge>
      ) : dish.customerLabel ? (
        <Badge variant="outline">{dish.customerLabel}</Badge>
      ) : null}
    </div>
  );
}

function DishMedia({
  dish,
  sizes,
  paddingClassName,
}: {
  dish: MenuBrowseDish;
  sizes: string;
  paddingClassName: string;
}) {
  if (!dish.image) return null;
  return (
    <div
      className={`${styles.image} rounded-xl bg-surface-container-high`}
      data-available={dish.available ? "true" : "false"}
    >
      <CustomerMenuPhoto
        src={dish.image}
        alt={dish.imageAlt}
        className={`${styles.imagePhoto} object-contain ${paddingClassName}`}
        sizes={sizes}
      />
    </div>
  );
}

function DishAction({
  dish,
  quantity,
  onAdd,
  onChangeQuantity,
  compact,
}: {
  dish: MenuBrowseDish;
  quantity: number;
  onAdd: () => void;
  onChangeQuantity: (value: number) => void;
  compact?: boolean;
}) {
  const iconSize = compact ? "icon-sm" : "icon";

  if (!dish.available) {
    return (
      <Badge variant="destructive">
        <Icon name="block" data-icon="inline-start" />
        Sold out
      </Badge>
    );
  }

  if (dish.hasOptions) {
    return (
      <Button
        size={iconSize}
        variant="tonal"
        nativeButton={false}
        role="link"
        render={<Link href={dish.href} />}
        aria-label={`Choose options for ${dish.name}`}
        onClick={() => hapticFeedback("selection")}
      >
        <Icon name="add" />
      </Button>
    );
  }

  if (quantity > 0) {
    return (
      <QuantityControl
        label={dish.name}
        value={quantity}
        max={maxQuantity}
        size={iconSize}
        onValueChange={(value) => {
          hapticFeedback("selection");
          onChangeQuantity(value);
        }}
      />
    );
  }

  return (
    <Button
      type="button"
      size={iconSize}
      variant="tonal"
      aria-label={`Add ${dish.name}`}
      disabled={quantity >= maxQuantity}
      onClick={() => {
        hapticFeedback("selection");
        onAdd();
      }}
    >
      <Icon name="add" />
    </Button>
  );
}

export function MenuBrowseGridCard({
  dish,
  quantity,
  onAdd,
  onChangeQuantity,
  linkId,
}: {
  dish: MenuBrowseDish;
  quantity: number;
  onAdd: () => void;
  onChangeQuantity: (value: number) => void;
  linkId?: string;
}) {
  const compact = useIsMobile();
  return (
    <article
      className={`${styles.gridCard} relative rounded-2xl bg-surface-container-low p-2.5 sm:p-3.5 ${
        dish.available ? "" : "border border-outline-variant"
      }`}
      data-available={dish.available ? "true" : "false"}
    >
      <Typography
        as={Link}
        id={linkId}
        href={dish.href}
        tone="link"
        variant="S2"
        aria-label={dish.available ? `View ${dish.name}` : `View ${dish.name}, sold out`}
        className="absolute inset-0 z-1 scroll-mt-24 rounded-2xl"
        onClick={() => hapticFeedback("selection")}
      />
      <DishMedia
        dish={dish}
        sizes="(max-width: 671px) 42vw, 200px"
        paddingClassName="p-1.5 sm:p-2"
      />
      <div className={styles.info}>
        <Typography
          as="h3"
          variant="S2"
          className={`wrap-anywhere text-pretty ${dish.available ? "" : "text-on-surface-variant"}`}
        >
          {dish.name}
        </Typography>
        <DishMeta dish={dish} />
      </div>
      <div className={`${styles.actions} relative z-2`}>
        <Typography
          as="span"
          variant="S2"
          className={dish.available ? undefined : "text-on-surface-variant"}
        >
          {menuPrice(dish.price)}
        </Typography>
        <DishAction
          dish={dish}
          quantity={quantity}
          onAdd={onAdd}
          onChangeQuantity={onChangeQuantity}
          compact={compact}
        />
      </div>
    </article>
  );
}

export function MenuBrowseListCard({
  dish,
  quantity,
  onAdd,
  onChangeQuantity,
  linkId,
}: {
  dish: MenuBrowseDish;
  quantity: number;
  onAdd: () => void;
  onChangeQuantity: (value: number) => void;
  linkId?: string;
}) {
  const compact = useIsMobile();
  return (
    <article
      className={`${styles.listCard} relative rounded-2xl bg-surface-container-low p-3 sm:p-4 ${
        dish.available ? "" : "border border-outline-variant"
      }`}
      data-available={dish.available ? "true" : "false"}
    >
      <Typography
        as={Link}
        id={linkId}
        href={dish.href}
        tone="link"
        variant="S2"
        aria-label={dish.available ? `View ${dish.name}` : `View ${dish.name}, sold out`}
        className="absolute inset-0 z-1 scroll-mt-24 rounded-2xl"
        onClick={() => hapticFeedback("selection")}
      />
      <DishMedia dish={dish} sizes="(max-width: 671px) 28vw, 132px" paddingClassName="p-1" />
      <div className={styles.info}>
        <Typography
          as="h3"
          variant="S2"
          className={`wrap-anywhere text-pretty ${dish.available ? "" : "text-on-surface-variant"}`}
        >
          {dish.name}
        </Typography>
        <DishMeta dish={dish} />
      </div>
      <div className={`${styles.actions} relative z-2`}>
        <Typography
          as="span"
          variant="S2"
          className={dish.available ? undefined : "text-on-surface-variant"}
        >
          {menuPrice(dish.price)}
        </Typography>
        <DishAction
          dish={dish}
          quantity={quantity}
          onAdd={onAdd}
          onChangeQuantity={onChangeQuantity}
          compact={compact}
        />
      </div>
    </article>
  );
}

export const menuBrowseCardStyles = styles;

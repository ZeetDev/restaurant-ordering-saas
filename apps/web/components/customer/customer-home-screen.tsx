"use client";

// @icons home menu_book room_service assignment receipt_long table_restaurant storefront location_on call chat shopping_bag notifications_active restaurant arrow_forward schedule payments add chevron_right

import Link from "next/link";
import { useRouter } from "next/navigation";

import { useActivity } from "@workspace/ui/behavior/activity";
import { hapticFeedback } from "@workspace/ui/behavior/haptics";
import { SlidingNumber } from "@workspace/ui/behavior/sliding-number";
import { Badge } from "@workspace/ui/components/m3e/badge";
import { Button } from "@workspace/ui/components/m3e/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@workspace/ui/components/m3e/card";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
} from "@workspace/ui/components/m3e/carousel";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Shape } from "@workspace/ui/components/m3e/shape";
import { Typography } from "@workspace/ui/components/m3e/typography";
import { formatMoney } from "@workspace/ui/lib/currency";

import {
  useCustomerCart,
  useCustomerCheckout,
  useCustomerMenu,
  useCustomerVisit,
} from "@/lib/customer-cart";
import {
  getCustomerCartPreviews,
  getCustomerCartSummary,
} from "@/lib/customer-cart-summary";
import { buildCustomerHomeModel, customerHomeActions } from "@/lib/customer-home";
import { useRestaurantPreview } from "@/lib/use-restaurant-preview";

import { CustomerAppShell } from "@/components/layout/app-shell";

import { customerCartPricing } from "@/data/static/customer-cart";
import type { CustomerMenuData, MenuItem } from "@/data/static/customer-menu";

import { CustomerBottomBar } from "./customer-bottom-bar";
import { useCustomerMenuBrowse } from "./customer-menu-browse";
import {
  MenuBrowseGridCard,
  menuItemToBrowseDish,
} from "./customer-menu-browse-card";
import { CustomerMenuPhoto } from "./customer-menu-photo";
import { CustomerTopBar } from "./customer-top-bar";
import { GuestServiceVisual } from "./guest-service-catalog";

const homeRailOpts = { align: "start" as const, dragFree: true };

const menuPrice = (price: number, currency: string) =>
  formatMoney(price, { currency }).replace(/\.00$/, "");

const destinationTone = {
  service: {
    card: "bg-secondary-container text-on-secondary-container",
    icon: "bg-on-secondary-container/12 text-on-secondary-container",
  },
  orders: {
    card: "bg-surface-container-lowest",
    icon: "bg-primary-container text-on-primary-container",
  },
  bill: {
    card: "bg-surface-container-lowest",
    icon: "bg-tertiary-container text-on-tertiary-container",
  },
  menu: {
    card: "bg-surface-container-lowest",
    icon: "bg-primary-container text-on-primary-container",
  },
} as const;

function StatusCard({
  href,
  icon,
  value,
  label,
  tone = "filled",
}: {
  href: string;
  icon: string;
  value: number;
  label: string;
  tone?: "filled" | "tonal";
}) {
  return (
    <Card
      variant={tone === "filled" ? "filled" : "elevated"}
      interactive
      className="h-full"
      render={<Link href={href} />}
      onClick={() => hapticFeedback("selection")}
    >
      <CardContent className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
        <span className="grid size-10 place-items-center rounded-xl bg-secondary-container text-on-secondary-container">
          <Icon name={icon} />
        </span>
        <div className="min-w-0">
          <Typography as="div" variant="H1" className="tabular-nums">
            <span className="sr-only">{value}</span>
            <span aria-hidden="true">
              <SlidingNumber value={value} />
            </span>
          </Typography>
          <Typography variant="Caption" className="wrap-anywhere">
            {label}
          </Typography>
        </div>
      </CardContent>
    </Card>
  );
}

function DestinationRow({
  href,
  icon,
  label,
  description,
  unread,
  toneKey,
}: {
  href: string;
  icon: string;
  label: string;
  description: string;
  unread?: boolean;
  toneKey: keyof typeof destinationTone;
}) {
  const tone = destinationTone[toneKey];
  return (
    <Card
      variant="elevated"
      interactive
      className={tone.card}
      render={<Link href={href} aria-label={unread ? `${label}, new updates` : label} />}
      onClick={() => hapticFeedback("selection")}
    >
      <CardContent className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
        <span className={`relative grid size-11 place-items-center rounded-2xl ${tone.icon}`}>
          <Icon name={icon} size={22} />
          {unread ? (
            <span aria-hidden="true" className="absolute top-1 right-1 size-2 rounded-full bg-error" />
          ) : null}
        </span>
        <div className="min-w-0">
          <Typography as="h3" variant="S2" className="wrap-anywhere">
            {label}
          </Typography>
          <Typography variant="Caption" className="opacity-80">
            {description}
          </Typography>
        </div>
        <Icon name="arrow_forward" size={18} className="opacity-80" />
      </CardContent>
    </Card>
  );
}

function FavouriteCard({
  item,
  base,
  quantity,
  onAdd,
  onChangeQuantity,
}: {
  item: MenuItem;
  base: string;
  quantity: number;
  onAdd: () => void;
  onChangeQuantity: (value: number) => void;
}) {
  const href = `${base}/items/${encodeURIComponent(item.id)}?from=home`;
  return (
    <MenuBrowseGridCard
      dish={menuItemToBrowseDish(item, href)}
      quantity={quantity}
      onAdd={onAdd}
      onChangeQuantity={onChangeQuantity}
    />
  );
}

export function CustomerHomeScreen({
  data,
  restaurantSlug,
}: {
  data: CustomerMenuData;
  restaurantSlug: string;
}) {
  const router = useRouter();
  const preview = useRestaurantPreview();
  const menu = useCustomerMenu(data, restaurantSlug);
  const { cart, setCart } = useCustomerCart(restaurantSlug);
  const { orders } = useCustomerCheckout(restaurantSlug);
  const { visit } = useCustomerVisit(restaurantSlug);
  const { changeBrowse } = useCustomerMenuBrowse(restaurantSlug);
  const { unseen } = useActivity();
  const home = buildCustomerHomeModel({ menu, preview });
  const actions = customerHomeActions(restaurantSlug, home);
  const primary = actions.find((action) => action.primary);
  const secondary = actions.filter((action) => !action.primary);
  const base = `/r/${restaurantSlug}`;
  const { total } = getCustomerCartSummary(menu.items, cart, menu.billing);
  const cartItemCount = Object.values(cart).reduce((sum, quantity) => sum + quantity, 0);
  const { previews: cartPreviews, overflow: cartOverflow } = getCustomerCartPreviews(
    menu.items,
    cart,
  );
  const openOrders = orders.filter((order) => !["served", "rejected"].includes(order.status));
  const requestOpen = visit.lastServiceRequest && !visit.lastServiceRequest.completed;
  const heroImage = home.featured?.image ?? "/images/home/paneer-tikka-illustrated.png";
  const heroAlt = home.featured?.item.imageAlt ?? "";

  function openCategory(categoryId: string) {
    changeBrowse({ categories: [categoryId], query: "" });
    hapticFeedback("selection");
    router.push(`${base}/menu`);
  }

  function setFavouriteQuantity(item: MenuItem, quantity: number) {
    if (!item.available || item.optionGroups?.length) return;
    const nextQuantity = Math.max(0, Math.min(customerCartPricing.maximumItemQuantity, quantity));
    setCart((current) => {
      const next = { ...current };
      if (nextQuantity <= 0) delete next[item.id];
      else next[item.id] = nextQuantity;
      return next;
    });
    hapticFeedback(nextQuantity ? "success" : "selection");
  }

  return (
    <div className="min-h-dvh bg-surface-container">
      <CustomerAppShell
        header={<CustomerTopBar restaurantSlug={restaurantSlug} />}
        bottomNavigation={
          <CustomerBottomBar
            restaurantSlug={restaurantSlug}
            activeItem="home"
            cartItemCount={cartItemCount}
            cartTotal={total}
            cartPreviews={cartPreviews}
            cartOverflow={cartOverflow}
          />
        }
      >
        <div className="space-y-4 px-4 pt-3 pb-7 min-[375px]:px-5 sm:space-y-5 sm:px-6 sm:pt-4">
          <Card className="overflow-hidden bg-primary-container text-on-primary-container">
            <CardContent className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 sm:gap-5">
              <div className="grid min-w-0 justify-items-start gap-2.5">
                <Badge variant="secondary">
                  <Icon
                    name={home.tableService ? "table_restaurant" : "storefront"}
                    data-icon="inline-start"
                  />
                  {home.tableService ? "Dine-in" : "Counter"}
                </Badge>
                <div className="min-w-0 space-y-1">
                  <Typography as="h1" variant="H1" className="text-balance wrap-anywhere">
                    {home.tableLabel}
                  </Typography>
                  <Typography variant="S2" className="wrap-anywhere">
                    {home.name}
                    {home.businessTypeLabel ? ` · ${home.businessTypeLabel}` : ""}
                  </Typography>
                  <Typography variant="B2" className="max-w-[28ch] text-pretty opacity-90">
                    {home.welcome}
                  </Typography>
                </div>
                {primary ? (
                  <Button
                    nativeButton={false}
                    role="link"
                    render={<Link href={primary.href} />}
                    onClick={() => hapticFeedback("selection")}
                  >
                    {primary.label}
                  </Button>
                ) : null}
              </div>
              <div
                aria-hidden="true"
                className="relative isolate grid size-28 shrink-0 place-items-center sm:size-40"
              >
                <Shape
                  name="9-sided-cookie"
                  className="absolute inset-0 size-full bg-on-primary-container/12 motion-reduce:transition-none"
                />
                <CustomerMenuPhoto
                  src={heroImage}
                  alt={heroAlt}
                  className="relative size-full object-contain p-1.5 sm:p-2"
                  sizes="160px"
                  eager
                />
              </div>
            </CardContent>
          </Card>

          {(cartItemCount > 0 || openOrders.length > 0 || requestOpen) && (
            <section aria-label="At your table">
              <Carousel opts={homeRailOpts} edgeFade={{ width: 48 }}
                className="-mx-4 px-4 min-[375px]:-mx-5 min-[375px]:px-5 sm:-mx-6 sm:px-6">
                  <CarouselContent className="-ml-2">
                    {cartItemCount > 0 ? (
                      <CarouselItem className="basis-[9.5rem] pl-2 sm:basis-40">
                        <StatusCard
                          href={`${base}/cart?from=home`}
                          icon="shopping_bag"
                          value={cartItemCount}
                          label="In cart"
                        />
                      </CarouselItem>
                    ) : null}
                    {openOrders.length > 0 ? (
                      <CarouselItem className="basis-[9.5rem] pl-2 sm:basis-40">
                        <StatusCard
                          href={`${base}/orders`}
                          icon="assignment"
                          value={openOrders.length}
                          label={openOrders.length === 1 ? "Order live" : "Orders live"}
                          tone="tonal"
                        />
                      </CarouselItem>
                    ) : null}
                    {requestOpen ? (
                      <CarouselItem className="basis-[12rem] pl-2 sm:basis-48">
                        <Card
                          variant="elevated"
                          interactive
                          className="h-full bg-tertiary-container text-on-tertiary-container"
                          render={<Link href={`${base}/request-service`} />}
                          onClick={() => hapticFeedback("selection")}
                        >
                          <CardContent className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
                            <span className="grid size-10 place-items-center rounded-xl bg-on-tertiary-container/12">
                              <Icon name="notifications_active" />
                            </span>
                            <div className="min-w-0">
                              <Typography as="h2" variant="S2" className="wrap-anywhere">
                                {visit.lastServiceRequest?.label}
                              </Typography>
                              <Typography variant="Caption" className="opacity-80">
                                Request sent
                              </Typography>
                            </div>
                          </CardContent>
                        </Card>
                      </CarouselItem>
                    ) : null}
                  </CarouselContent>
                </Carousel>
            </section>
          )}

          {secondary.length > 0 ? (
            <section aria-labelledby="home-destinations" className="space-y-2">
              <Typography as="h2" id="home-destinations" variant="S2">
                At this table
              </Typography>
              <div className="grid gap-2">
                {secondary.map((action) => (
                  <DestinationRow
                    key={action.id}
                    href={action.href}
                    icon={action.icon}
                    label={action.label}
                    description={action.description}
                    unread={unseen.some((event) => event.groups.includes(action.id))}
                    toneKey={action.id}
                  />
                ))}
              </div>
            </section>
          ) : null}

          {home.howItWorks.length > 0 ? (
            <section aria-labelledby="home-how" className="space-y-2">
              <Typography as="h2" id="home-how" variant="S2">
                How ordering works
              </Typography>
              <Carousel opts={homeRailOpts} edgeFade={{ width: 48 }}
                className="-mx-4 px-4 min-[375px]:-mx-5 min-[375px]:px-5 sm:-mx-6 sm:px-6">
                  <CarouselContent className="-ml-2">
                    {home.howItWorks.map((step, index) => (
                      <CarouselItem
                        key={step.title}
                        className="basis-[12rem] pl-2 sm:basis-[13.5rem]"
                      >
                        <Card variant="elevated" className="h-full">
                          <CardContent className="grid gap-2.5">
                            <Shape
                              name="4-sided-cookie"
                              className="grid size-10 place-items-center bg-primary-container text-on-primary-container"
                            >
                              <Typography as="span" variant="S2">
                                {index + 1}
                              </Typography>
                            </Shape>
                            <div className="min-w-0 space-y-0.5">
                              <Typography as="h3" variant="S2" className="wrap-anywhere">
                                {step.title}
                              </Typography>
                              <Typography variant="Caption" tone="muted" className="text-pretty">
                                {step.description}
                              </Typography>
                            </div>
                          </CardContent>
                        </Card>
                      </CarouselItem>
                    ))}
                  </CarouselContent>
                </Carousel>
            </section>
          ) : null}

          {home.serviceEnabled && home.quickServices.length > 0 ? (
            <section aria-labelledby="home-services" className="space-y-2">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <Typography as="h2" id="home-services" variant="S2">
                  Need help?
                </Typography>
                <Button
                  nativeButton={false}
                  role="link"
                  render={<Link href={`${base}/request-service`} />}
                  variant="text"
                  size="sm"
                  onClick={() => hapticFeedback("selection")}
                >
                  All services
                </Button>
              </div>
              <Carousel opts={homeRailOpts} edgeFade={{ width: 48 }}
                className="-mx-4 px-4 min-[375px]:-mx-5 min-[375px]:px-5 sm:-mx-6 sm:px-6">
                  <CarouselContent className="-ml-2">
                    {home.quickServices.map((service) => (
                      <CarouselItem key={service.id} className="basis-[8.5rem] pl-2">
                        <Card
                          variant="filled"
                          interactive
                          className="h-full"
                          render={
                            <Link
                              href={`${base}/request-service?request=${encodeURIComponent(service.id)}`}
                            />
                          }
                          onClick={() => hapticFeedback("selection")}
                        >
                          <CardContent className="grid justify-items-center gap-2.5 text-center">
                            <Shape
                              name="6-sided-cookie"
                              className="grid size-14 place-items-center bg-surface-container-lowest"
                            >
                              <GuestServiceVisual service={service} />
                            </Shape>
                            <Typography as="h3" variant="S3" className="wrap-anywhere">
                              {service.name}
                            </Typography>
                          </CardContent>
                        </Card>
                      </CarouselItem>
                    ))}
                  </CarouselContent>
                </Carousel>
            </section>
          ) : null}

          {home.featured ? (
            <section aria-labelledby="home-featured" className="pt-1">
              <Card className="overflow-hidden">
                <CardContent className="grid items-center gap-4 sm:grid-cols-2 sm:gap-5">
                  <Shape
                    name="4-sided-cookie"
                    className="h-auto w-full max-w-56 justify-self-center bg-tertiary-container sm:order-last sm:max-w-64"
                  >
                    <CustomerMenuPhoto
                      src={home.featured.image}
                      alt={home.featured.item.imageAlt}
                      sizes="(max-width: 420px) 56vw, 256px"
                      className="object-contain p-2.5"
                      eager
                    />
                  </Shape>
                  <div className="grid min-w-0 justify-items-start gap-2">
                    <Badge variant="secondary">
                      <Icon name="restaurant" data-icon="inline-start" />
                      Featured
                    </Badge>
                    <Typography
                      as="h2"
                      id="home-featured"
                      variant="H1"
                      className="text-balance wrap-anywhere"
                    >
                      {home.featured.item.name}
                    </Typography>
                    {home.featured.item.description ? (
                      <Typography variant="B2" tone="muted" className="max-w-[34ch] text-pretty">
                        {home.featured.item.description}
                      </Typography>
                    ) : null}
                    <Typography variant="S2">
                      {menuPrice(
                        home.featured.item.basePrice ?? home.featured.item.price,
                        home.currency,
                      )}
                    </Typography>
                    <Button
                      nativeButton={false}
                      role="link"
                      render={
                        <Link
                          href={`${base}/items/${encodeURIComponent(home.featured.item.id)}?from=home`}
                        />
                      }
                      onClick={() => hapticFeedback("selection")}
                    >
                      View dish
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </section>
          ) : null}

          {home.favourites.length > 0 ? (
            <section aria-labelledby="home-favourites" className="space-y-2">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <Typography as="h2" id="home-favourites" variant="S2">
                  Guest favourites
                </Typography>
                <Button
                  nativeButton={false}
                  role="link"
                  render={<Link href={`${base}/menu`} />}
                  variant="text"
                  size="sm"
                  onClick={() => hapticFeedback("selection")}
                >
                  Full menu
                </Button>
              </div>
              <Carousel opts={homeRailOpts} edgeFade={{ width: 48 }}
                className="-mx-4 px-4 min-[375px]:-mx-5 min-[375px]:px-5 sm:-mx-6 sm:px-6">
                  <CarouselContent className="-ml-2">
                    {home.favourites.map((item) => (
                      <CarouselItem
                        key={item.id}
                        className="basis-[11.5rem] pl-2 sm:basis-52"
                      >
                        <FavouriteCard
                          item={item}
                          base={base}
                          quantity={cart[item.id] ?? 0}
                          onAdd={() => setFavouriteQuantity(item, 1)}
                          onChangeQuantity={(value) => setFavouriteQuantity(item, value)}
                        />
                      </CarouselItem>
                    ))}
                  </CarouselContent>
                </Carousel>
            </section>
          ) : null}

          {home.categories.length > 0 ? (
            <section aria-labelledby="home-categories" className="space-y-2">
              <Typography as="h2" id="home-categories" variant="S2">
                Categories
              </Typography>
              <Carousel opts={homeRailOpts} edgeFade={{ width: 48 }}
                className="-mx-4 px-4 min-[375px]:-mx-5 min-[375px]:px-5 sm:-mx-6 sm:px-6">
                  <CarouselContent className="-ml-2 items-stretch">
                    {home.categories.map((category) => (
                      <CarouselItem
                        key={category.id}
                        className="flex basis-[9.5rem] pl-2 sm:basis-44"
                      >
                        <Card
                          size="sm"
                          variant="elevated"
                          interactive
                          className="h-full w-full"
                          render={
                            <button type="button" onClick={() => openCategory(category.id)} />
                          }
                        >
                          <CardContent className="grid h-full grid-rows-[auto_minmax(0,1fr)] gap-1.5">
                            <div className="relative aspect-square w-full shrink-0 overflow-hidden rounded-lg bg-surface-container-high">
                              {category.image ? (
                                <CustomerMenuPhoto
                                  src={category.image}
                                  alt={category.imageAlt ?? category.label}
                                  className="object-contain p-1.5"
                                  sizes="(max-width: 640px) 38vw, 176px"
                                />
                              ) : (
                                <span className="grid size-full place-items-center text-on-surface-variant">
                                  <Icon name="restaurant" size={28} />
                                </span>
                              )}
                            </div>
                            <div className="min-w-0 self-end">
                              <Typography as="h3" variant="S2" className="wrap-anywhere">
                                {category.label}
                              </Typography>
                              <Typography variant="Caption" tone="muted">
                                {category.itemCount}{" "}
                                {category.itemCount === 1 ? "dish" : "dishes"}
                              </Typography>
                            </div>
                          </CardContent>
                        </Card>
                      </CarouselItem>
                    ))}
                  </CarouselContent>
                </Carousel>
            </section>
          ) : null}

          {(home.payment.methods.length > 0 ||
            home.payment.taxNote ||
            home.payment.serviceChargeNote) && (
            <Card variant="elevated">
              <CardHeader>
                <Typography as="h2" variant="S2" className="flex items-center gap-2">
                  <span className="grid size-8 place-items-center rounded-xl bg-secondary-container text-on-secondary-container">
                    <Icon name="payments" size={18} />
                  </span>
                  Paying here
                </Typography>
              </CardHeader>
              <CardContent className="space-y-2">
                {home.payment.methods.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {home.payment.methods.map((method) => (
                      <Badge key={method} variant="secondary">
                        <Icon name="payments" data-icon="inline-start" />
                        {method}
                      </Badge>
                    ))}
                  </div>
                ) : null}
                {home.payment.taxNote ? (
                  <Typography variant="Caption" tone="muted">
                    {home.payment.taxNote}
                  </Typography>
                ) : null}
                {home.payment.serviceChargeNote ? (
                  <Typography variant="Caption" tone="muted">
                    {home.payment.serviceChargeNote}
                  </Typography>
                ) : null}
              </CardContent>
            </Card>
          )}

          {(home.hours ||
            home.contact.phoneHref ||
            home.contact.whatsappHref ||
            home.contact.phone ||
            home.contact.whatsapp ||
            home.contact.address) && (
            <Card variant="elevated">
              <CardHeader>
                <Typography as="h2" variant="S2" className="flex items-center gap-2">
                  <span className="grid size-8 place-items-center rounded-xl bg-secondary-container text-on-secondary-container">
                    <Icon name="storefront" size={18} />
                  </span>
                  Restaurant info
                </Typography>
              </CardHeader>
              <CardContent className="space-y-3">
                {home.hours ? (
                  <div className="space-y-1.5">
                    <Badge variant={home.hours.open ? "tertiary" : "outline"}>
                      <Icon name="schedule" data-icon="inline-start" />
                      {home.hours.label}
                    </Badge>
                    <Typography variant="Caption" tone="muted" className="flex items-start gap-2">
                      <Icon name="schedule" size={16} className="mt-0.5 shrink-0" />
                      <span className="wrap-anywhere">{home.hours.detail}</span>
                    </Typography>
                  </div>
                ) : null}
                {(home.contact.phone || home.contact.whatsapp) && (
                  <div className="space-y-1">
                    {home.contact.phone ? (
                      <Typography variant="B2" className="flex items-center gap-2 wrap-anywhere">
                        <Icon name="call" size={16} className="shrink-0 text-on-surface-variant" />
                        {home.contact.phone}
                      </Typography>
                    ) : null}
                    {home.contact.whatsapp &&
                    home.contact.whatsapp !== home.contact.phone ? (
                      <Typography variant="B2" className="flex items-center gap-2 wrap-anywhere">
                        <Icon name="chat" size={16} className="shrink-0 text-on-surface-variant" />
                        {home.contact.whatsapp}
                      </Typography>
                    ) : null}
                  </div>
                )}
                {(home.contact.phoneHref || home.contact.whatsappHref) && (
                  <div className="flex flex-wrap gap-2">
                    {home.contact.phoneHref ? (
                      <Button
                        nativeButton={false}
                        role="link"
                        render={<a href={home.contact.phoneHref} />}
                        variant="tonal"
                        size="sm"
                        onClick={() => hapticFeedback("selection")}
                      >
                        Call
                      </Button>
                    ) : null}
                    {home.contact.whatsappHref ? (
                      <Button
                        nativeButton={false}
                        role="link"
                        render={
                          <a href={home.contact.whatsappHref} target="_blank" rel="noreferrer" />
                        }
                        variant="tonal"
                        size="sm"
                        onClick={() => hapticFeedback("selection")}
                      >
                        WhatsApp
                      </Button>
                    ) : null}
                  </div>
                )}
              </CardContent>
              {home.contact.address ? (
                <CardFooter className="border-t border-outline-variant">
                  <Typography variant="Caption" tone="muted" className="flex items-start gap-2">
                    <Icon name="location_on" size={16} className="mt-0.5 shrink-0" />
                    <span className="wrap-anywhere">{home.contact.address}</span>
                  </Typography>
                </CardFooter>
              ) : null}
            </Card>
          )}
        </div>
      </CustomerAppShell>
    </div>
  );
}

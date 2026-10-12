"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";

import { CustomerAppShell } from "@workspace/ui/components/app-shell";
import { Button } from "@workspace/ui/components/button";
import { Description, Text } from "@workspace/ui/components/typography";
import { ArrowRight, Bell, ChevronLeft, ChevronRight } from "lucide-react";

import { customerHomeBanners } from "@/data/static/customer-home";
import { customerMenu } from "@/data/static/customer-menu";

import { CustomerBottomBar } from "./customer-bottom-bar";
import { CustomerTopBar } from "./customer-top-bar";

export function CustomerHomeScreen({ restaurantSlug }: { restaurantSlug: string }) {
  const [slide, setSlide] = useState(0);
  const banner = customerHomeBanners[slide]!;
  const base = `/r/${restaurantSlug}`;
  return (
    <CustomerAppShell
      header={
        <CustomerTopBar
          restaurantName={customerMenu.restaurant.name}
          restaurantSlug={restaurantSlug}
          tableLabel={customerMenu.restaurant.tableLabel}
          subtitle="Welcome to your table"
        />
      }
      bottomNavigation={<CustomerBottomBar restaurantSlug={restaurantSlug} activeItem="home" />}
    >
      <div className="space-y-8 px-5 py-8 sm:px-6">
        <div>
          <Text as="h1" variant="title">
            Settle in. We’ll take care of you.
          </Text>
          <Description className="mt-2">
            Browse the menu, order at your own pace, or ask our team for a hand.
          </Description>
        </div>
        <section aria-label="Explore the restaurant" aria-roledescription="carousel">
          <div
            className="overflow-hidden rounded-card bg-card"
            role="group"
            aria-roledescription="slide"
            aria-label={`${slide + 1} of ${customerHomeBanners.length}`}
          >
            <div className="relative aspect-2/1">
              <Image
                src={banner.image}
                alt={banner.imageAlt}
                fill
                sizes="(max-width: 820px) 100vw, 772px"
                className="object-cover"
              />
            </div>
            <div className="space-y-3 p-5">
              <Text as="h2" variant="heading">
                {banner.title}
              </Text>
              <Description>{banner.description}</Description>
              <Button render={<Link href={base} />}>
                Explore menu <ArrowRight aria-hidden="true" />
              </Button>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between gap-4">
            <p className="text-caption text-muted-foreground tabular-nums" aria-live="polite">
              {slide + 1} / {customerHomeBanners.length}
            </p>
            <div className="flex gap-2">
              <Button
                size="icon-sm"
                variant="outline"
                aria-label="Previous banner"
                onClick={() =>
                  setSlide((slide + customerHomeBanners.length - 1) % customerHomeBanners.length)
                }
              >
                <ChevronLeft aria-hidden="true" />
              </Button>
              <Button
                size="icon-sm"
                variant="outline"
                aria-label="Next banner"
                onClick={() => setSlide((slide + 1) % customerHomeBanners.length)}
              >
                <ChevronRight aria-hidden="true" />
              </Button>
            </div>
          </div>
        </section>
        <section aria-labelledby="home-help-heading" className="rounded-card bg-secondary p-5">
          <Bell aria-hidden="true" className="mb-3 size-6 text-primary" />
          <Text as="h2" id="home-help-heading" variant="heading">
            Need a little help?
          </Text>
          <Description className="mt-2">
            Call staff, ask for water, or request something for your table.
          </Description>
          <Button
            className="mt-4"
            variant="outline"
            render={<Link href={`${base}/request-service`} />}
          >
            Request service <ArrowRight aria-hidden="true" />
          </Button>
        </section>
        <section aria-labelledby="home-start-heading">
          <Text as="h2" id="home-start-heading" variant="heading">
            Your table, your pace
          </Text>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-body text-muted-foreground">
            <li>Open Menu to choose dishes and add them to your cart.</li>
            <li>Review your choices in Cart before ordering.</li>
            <li>Follow submitted orders in Orders. Use Service whenever you need help.</li>
          </ol>
        </section>
      </div>
    </CustomerAppShell>
  );
}

"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";

import { Button } from "@workspace/ui/components/button";
import { Carousel } from "@workspace/ui/components/carousel";
import { Skeleton } from "@workspace/ui/components/skeleton";
import { Text } from "@workspace/ui/components/typography";
import { Tag } from "lucide-react";

import { customerHomeBanners } from "@/data/static/customer-home";
import { customerMenu } from "@/data/static/customer-menu";

import styles from "./customer-home-carousel.module.css";

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

function HomeBanner({
  banner,
  menuHref,
  eager,
}: {
  banner: (typeof customerHomeBanners)[number];
  menuHref: string;
  eager: boolean;
}) {
  const [imageState, setImageState] = useState<"loading" | "loaded" | "error">("loading");
  const item = customerMenu.items.find((item) => item.id === banner.menuItemId);
  const offerPrice = item ? Math.round(item.price * (1 - banner.discountPercent / 100)) : undefined;

  return (
    <div
      className={`${styles.banner} grid h-full min-h-52 grid-cols-1 items-center overflow-hidden rounded-card ${imageState !== "error" ? "@min-[18rem]:grid-cols-[44%_56%]" : ""}`}
      data-slot="customer-home-banner"
      data-tone={banner.tone}
    >
      <div className="flex min-w-0 flex-col items-start px-5 py-4 sm:px-6 @min-[18rem]:pr-0">
        <span
          className={`${styles.offer} mb-2.5 inline-flex items-center gap-1.5 rounded-control border px-2.5 py-1 text-caption font-semibold tabular-nums`}
        >
          <Tag aria-hidden="true" className="size-3.5" />
          {banner.discountPercent}% off
        </span>
        <Text as="h2" variant="title" weight="bold" className="wrap-anywhere">
          <span className="block">{banner.title}</span>
          <span className="block">{banner.highlight}</span>
        </Text>
        <Text variant="caption" tone="muted" className="mt-2">
          {banner.dishLabel}
        </Text>
        {item && offerPrice !== undefined ? (
          <div className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-1 tabular-nums">
            <span className="sr-only">
              Offer price {currency.format(offerPrice)}. Original price{" "}
              {currency.format(item.price)}.
            </span>
            <Text as="span" variant="heading" weight="bold" aria-hidden="true">
              {currency.format(offerPrice)}
            </Text>
            <s aria-hidden="true" className="text-caption text-muted-foreground">
              {currency.format(item.price)}
            </s>
          </div>
        ) : null}
        <Button
          size="sm"
          className="mt-3 h-auto min-h-(--height-sm) max-w-full px-3 py-2 whitespace-normal shadow-none"
          render={<Link href={menuHref} />}
          nativeButton={false}
          role="link"
        >
          {banner.buttonLabel}
        </Button>
      </div>
      {imageState !== "error" ? (
        <div className="px-2 pb-4 sm:pr-5 @min-[18rem]:py-3 @min-[18rem]:pl-0">
          <div
            className="relative ml-auto h-40 w-full max-w-72 sm:h-44"
            data-slot="customer-home-banner-image"
          >
            {imageState === "loading" ? (
              <Skeleton className="absolute inset-4 rounded-full motion-reduce:animate-none" />
            ) : null}
            <Image
              src={banner.image}
              alt={banner.imageAlt}
              fill
              loading={eager ? "eager" : "lazy"}
              sizes="(max-width: 820px) 46vw, 288px"
              className="object-contain"
              draggable={false}
              onLoad={() => setImageState("loaded")}
              onError={() => setImageState("error")}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function CustomerHomeCarousel({ restaurantSlug }: { restaurantSlug: string }) {
  return (
    <Carousel
      className="mx-1 sm:mx-2"
      label="From our kitchen"
      showControls={false}
      slides={customerHomeBanners.map((banner, index) => ({
        id: banner.id,
        label: `${banner.title} ${banner.highlight}`,
        content: (
          <HomeBanner banner={banner} menuHref={`/r/${restaurantSlug}`} eager={index === 0} />
        ),
      }))}
    />
  );
}

"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";

import { Button } from "@workspace/ui/components/button";
import { Carousel } from "@workspace/ui/components/carousel";
import { Skeleton } from "@workspace/ui/components/skeleton";
import { Text } from "@workspace/ui/components/typography";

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
      className={`${styles.banner} grid h-full min-h-52 grid-cols-1 items-center overflow-hidden rounded-card p-5 ${imageState !== "error" ? "@min-[18rem]:grid-cols-[52%_48%]" : ""}`}
      data-slot="customer-home-banner"
      data-tone={banner.tone}
    >
      <div className="relative z-10 flex min-w-0 flex-col items-start @min-[18rem]:pr-2">
        <p className={`${styles.offer} mb-2.5 tabular-nums`}>
          <span className={styles.offerLead}>Save</span>
          <strong>{banner.discountPercent}% off</strong>
        </p>
        <Text
          as="h2"
          variant="title"
          weight="bold"
          className="wrap-anywhere text-[1.625rem] leading-8 font-extrabold tracking-[-0.025em]"
        >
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
          className="mt-3 h-auto min-h-(--height-sm) max-w-full py-2 whitespace-normal shadow-none"
          render={<Link href={menuHref} />}
          nativeButton={false}
          role="link"
        >
          {banner.buttonLabel}
        </Button>
      </div>
      {imageState !== "error" ? (
        <div className="relative mt-3 min-w-0 @min-[18rem]:-ml-2 @min-[18rem]:mt-0">
          <div
            className={`${styles.artwork} relative mr-auto h-32 w-full max-w-48 @min-[24rem]:h-36 sm:h-40 sm:max-w-52`}
            data-slot="customer-home-banner-image"
          >
            <svg aria-hidden="true" className={styles.illustration} viewBox="0 0 72 52" fill="none">
              <path d="M12 23c7-2 11-7 12-15" />
              <path d="M28 20c5-5 7-10 6-17" />
              <path d="M44 22c3-4 4-8 3-13" />
              <path d="M55 34c5-2 9-1 13 2" />
            </svg>
            {imageState === "loading" ? (
              <Skeleton className="absolute inset-3 rounded-full motion-reduce:animate-none" />
            ) : null}
            <Image
              src={banner.image}
              alt={banner.imageAlt}
              fill
              loading={eager ? "eager" : "lazy"}
              sizes="(max-width: 430px) 38vw, 208px"
              className={`${styles.foodImage} object-contain`}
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

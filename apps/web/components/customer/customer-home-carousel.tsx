"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";

import { Button } from "@workspace/ui/components/button";
import { Carousel } from "@workspace/ui/components/carousel";
import { Skeleton } from "@workspace/ui/components/skeleton";
import { Text } from "@workspace/ui/components/typography";

import { customerHomeBanners } from "@/data/static/customer-home";

import styles from "./customer-home-carousel.module.css";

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

  return (
    <div
      className={`${styles.banner} grid h-full min-h-52 grid-cols-1 items-center overflow-hidden rounded-card p-5 ${imageState !== "error" ? "@min-[18rem]:grid-cols-[52%_48%]" : ""}`}
      data-slot="customer-home-banner"
      data-tone={banner.tone}
    >
      <div className="relative z-10 flex min-w-0 flex-col items-start @min-[18rem]:pr-2">
        <span className={styles.discountBadge}>
          <strong>{banner.discountPercent}%</strong>
          off
        </span>
        <Text
          as="h2"
          variant="title"
          weight="bold"
          className="text-[26px]/8 font-extrabold tracking-tight wrap-anywhere"
        >
          <span className="block">{banner.title}</span>
          <span className="block">{banner.highlight}</span>
        </Text>
        <Button
          size="sm"
          className="mt-5 h-auto min-h-(--height-sm) max-w-full py-2 whitespace-normal shadow-none"
          render={<Link href={menuHref} />}
          nativeButton={false}
          role="link"
        >
          {banner.buttonLabel}
        </Button>
      </div>
      {imageState !== "error" ? (
        <div className="mt-3 flex min-w-0 items-center justify-end @min-[18rem]:mt-0 @min-[18rem]:pl-2">
          <div
            className="grid w-full max-w-48 place-items-center sm:max-w-52"
            data-slot="customer-home-banner-image"
          >
            {imageState === "loading" ? (
              <Skeleton className="col-start-1 row-start-1 h-28 w-full rounded-full motion-reduce:animate-none" />
            ) : null}
            <Image
              src={banner.image}
              alt={banner.imageAlt}
              width={1536}
              height={1024}
              loading={eager ? "eager" : "lazy"}
              sizes="(max-width: 430px) 38vw, 208px"
              className={`${styles.foodImage} col-start-1 row-start-1 h-auto w-full object-contain object-right ${imageState === "loading" ? "opacity-0" : "opacity-100"}`}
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

export function CustomerHomeCarousel() {
  return (
    <Carousel
      label="From our kitchen"
      showControls={false}
      slides={customerHomeBanners.map((banner, index) => ({
        id: banner.id,
        label: `${banner.title} ${banner.highlight}`,
        content: <HomeBanner banner={banner} menuHref="#menu-search" eager={index === 0} />,
      }))}
    />
  );
}

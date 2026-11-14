"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";

import { Button } from "@workspace/ui/components/m3e/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/m3e/card";
import { Carousel, CarouselContent, CarouselItem } from "@workspace/ui/components/m3e/carousel";

import { customerHomeBanners } from "@/data/static/customer-home";

function Banner({
  banner,
  eager,
}: {
  banner: (typeof customerHomeBanners)[number];
  eager: boolean;
}) {
  const [failed, setFailed] = useState(false);
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          {banner.title} {banner.highlight}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {failed ? (
          <p>Image unavailable</p>
        ) : (
          <Image
            src={banner.image}
            alt={banner.imageAlt}
            width={1536}
            height={1024}
            loading={eager ? "eager" : "lazy"}
            sizes="(max-width: 820px) 100vw, 820px"
            onError={() => setFailed(true)}
          />
        )}
      </CardContent>
      <CardFooter>
        <Button render={<Link href="#menu-search" />} nativeButton={false}>
          {banner.buttonLabel}
        </Button>
      </CardFooter>
    </Card>
  );
}
export function CustomerHomeCarousel() {
  return (
    <Carousel aria-label="From our kitchen">
      <CarouselContent>
        {customerHomeBanners.map((banner, index) => (
          <CarouselItem key={banner.id} aria-label={`${banner.title} ${banner.highlight}`}>
            <Banner banner={banner} eager={index === 0} />
          </CarouselItem>
        ))}
      </CarouselContent>
    </Carousel>
  );
}

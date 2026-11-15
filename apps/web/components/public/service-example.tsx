"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import Autoplay from "embla-carousel-autoplay";

import { Badge } from "@workspace/ui/components/m3e/badge";
import { Card, CardContent } from "@workspace/ui/components/m3e/card";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  useCarousel,
} from "@workspace/ui/components/m3e/carousel";
import { cn } from "@workspace/ui/lib/m3e/cn";

import { publicFlowSteps } from "@/data/static/public-site";

function subscribeReducedMotion(onChange: () => void) {
  const media = window.matchMedia("(prefers-reduced-motion: reduce)");
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

function getReducedMotionSnapshot() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function getReducedMotionServerSnapshot() {
  return false;
}

function CarouselEdgeFades() {
  const { api } = useCarousel();
  const [edges, setEdges] = useState({ left: false, right: false });

  useEffect(() => {
    if (!api) return;

    const updateEdges = () => {
      const progress = api.scrollProgress();
      const scrollable = api.scrollSnapList().length > 1;
      const left = scrollable && progress > 0.001;
      const right = scrollable && progress < 0.999;
      setEdges((previous) =>
        previous.left === left && previous.right === right ? previous : { left, right },
      );
    };

    queueMicrotask(updateEdges);
    api.on("scroll", updateEdges);
    api.on("reInit", updateEdges);
    api.on("settle", updateEdges);
    return () => {
      api.off("scroll", updateEdges);
      api.off("reInit", updateEdges);
      api.off("settle", updateEdges);
    };
  }, [api]);

  return (
    <>
      {edges.left && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-12 bg-linear-to-r from-surface to-transparent sm:w-20"
        />
      )}
      {edges.right && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-12 bg-linear-to-l from-surface to-transparent sm:w-20"
        />
      )}
    </>
  );
}

export function ServiceExample({ className }: { className?: string }) {
  const prefersReducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot,
  );
  const plugins = useMemo(
    () =>
      prefersReducedMotion
        ? []
        : [
            Autoplay({
              delay: 3200,
              stopOnInteraction: true,
              stopOnMouseEnter: true,
            }),
          ],
    [prefersReducedMotion],
  );

  return (
    <Carousel
      aria-label="How Table Service works"
      tabIndex={0}
      className={cn("w-full px-5 focus-ring sm:px-8 lg:px-12", className)}
      opts={{
        align: "start",
        loop: !prefersReducedMotion,
        slidesToScroll: 1,
        breakpoints: { "(prefers-reduced-motion: reduce)": { duration: 0 } },
      }}
      plugins={plugins}
    >
      <div className="relative">
        <CarouselContent>
          {publicFlowSteps.map((step, index) => (
            <CarouselItem
              key={step.image}
              aria-label={`Step ${index + 1} of ${publicFlowSteps.length}`}
              className="basis-[88%] sm:basis-88"
            >
              <Card variant="elevated" className="relative h-full">
                <Badge
                  variant="secondary"
                  aria-hidden="true"
                  className="absolute top-(--card-spacing) left-(--card-spacing) z-1"
                >
                  Step {index + 1}
                </Badge>
                <CardContent>
                  <div className="grid min-h-72 grid-rows-[1fr_auto] gap-3 pb-6 sm:min-h-80">
                    <Image
                      src={step.image}
                      alt={step.imageAlt}
                      width={1254}
                      height={1254}
                      sizes="(max-width: 639px) 176px, 192px"
                      loading="eager"
                      className="size-44 place-self-center object-contain sm:size-48"
                    />
                    <h2 className="max-w-[18ch] justify-self-center text-center text-title-large text-balance whitespace-pre-line">
                      {step.title}
                    </h2>
                  </div>
                </CardContent>
              </Card>
            </CarouselItem>
          ))}
        </CarouselContent>
        <CarouselEdgeFades />
      </div>
    </Carousel>
  );
}

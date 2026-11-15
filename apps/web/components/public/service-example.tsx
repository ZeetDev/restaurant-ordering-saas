"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Image from "next/image";

import { useHaptics } from "@workspace/ui/behavior/haptics";
import { Badge } from "@workspace/ui/components/m3e/badge";
import { Button } from "@workspace/ui/components/m3e/button";
import { Card, CardContent } from "@workspace/ui/components/m3e/card";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  useCarousel,
} from "@workspace/ui/components/m3e/carousel";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from "@workspace/ui/components/m3e/dialog";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Shape, type ShapeName } from "@workspace/ui/components/m3e/shape";
import { cn } from "@workspace/ui/lib/m3e/cn";
import Autoplay from "embla-carousel-autoplay";

import { publicFlowSteps } from "@/data/static/public-site";

/** Soft expressive blobs behind the hover “View more” control. */
const flowHoverShapes = [
  "soft-burst",
  "puffy",
  "4-sided-cookie",
  "sunny",
  "soft-boom",
  "8-leaf-clover",
  "bun",
  "flower",
] as const satisfies ReadonlyArray<ShapeName>;

function FlowStepNavButton({
  label,
  icon,
  disabled,
  onClick,
}: {
  label: string;
  icon: "chevron_left" | "chevron_right";
  disabled?: boolean;
  onClick: () => void;
}) {
  const [pressed, setPressed] = useState(false);

  function release() {
    setPressed(false);
  }

  return (
    <div className={cn("relative size-12", disabled && "opacity-50")}>
      <Shape
        name={pressed && !disabled ? "square" : "12-sided-cookie"}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 size-full bg-primary"
      />
      <Button
        type="button"
        size="icon"
        variant="text"
        aria-label={label}
        disabled={disabled}
        className="absolute inset-0 z-1 size-full rounded-none text-on-primary hover:bg-transparent disabled:bg-transparent! disabled:text-on-primary! disabled:opacity-100! data-press:rounded-none"
        onPointerDown={() => {
          if (disabled) return;
          setPressed(true);
        }}
        onPointerUp={release}
        onPointerLeave={release}
        onPointerCancel={release}
        onBlur={release}
        onKeyDown={(event) => {
          if (disabled) return;
          if (event.key === " " || event.key === "Enter") setPressed(true);
        }}
        onKeyUp={(event) => {
          if (event.key === " " || event.key === "Enter") release();
        }}
        onClick={onClick}
      >
        <Icon name={icon} aria-hidden="true" />
      </Button>
    </div>
  );
}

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
  const haptics = useHaptics();
  const [openStep, setOpenStep] = useState<number | null>(null);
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
  const activeStep = openStep === null ? null : publicFlowSteps[openStep];
  const stepCount = publicFlowSteps.length;
  const canGoPrev = openStep !== null && openStep > 0;
  const canGoNext = openStep !== null && openStep < stepCount - 1;

  return (
    <>
      <Carousel
        aria-label="How Table Service works"
        tabIndex={0}
        className={cn("w-full px-5 focus-ring sm:px-8 lg:px-12", className)}
        opts={{
          align: "start",
          startIndex: 0,
          dragFree: true,
          loop: !prefersReducedMotion,
          slidesToScroll: 1,
          breakpoints: { "(prefers-reduced-motion: reduce)": { duration: 0 } },
        }}
        plugins={plugins}
      >
        <div className="relative">
          <CarouselContent>
            {publicFlowSteps.map((step, index) => {
              const hoverShape = flowHoverShapes[index % flowHoverShapes.length]!;

              return (
                <CarouselItem
                  key={step.image}
                  aria-label={`Step ${index + 1} of ${publicFlowSteps.length}`}
                  className="basis-[88%] sm:basis-88"
                >
                  <Card
                    variant="elevated"
                    className={cn(
                      "relative overflow-hidden transition-[background-color,box-shadow] motion-effects-default",
                      /* Hover-capable pointers only — keep sticker visible on touch. */
                      "[@media(hover:hover)_and_(pointer:fine)]:hover:bg-primary",
                      "[@media(hover:hover)_and_(pointer:fine)]:hover:shadow-elevation-2",
                      "[@media(hover:hover)_and_(pointer:fine)]:focus-within:bg-primary",
                      "[@media(hover:hover)_and_(pointer:fine)]:focus-within:shadow-elevation-2",
                    )}
                  >
                    <Badge
                      variant="secondary"
                      aria-hidden="true"
                      className={cn(
                        "absolute top-(--card-spacing) left-(--card-spacing) z-3",
                        "transition-opacity motion-effects-default",
                        "[@media(hover:hover)_and_(pointer:fine)]:group-hover/card:opacity-0",
                        "[@media(hover:hover)_and_(pointer:fine)]:group-focus-within/card:opacity-0",
                      )}
                    >
                      Step {index + 1}
                    </Badge>
                    <CardContent>
                      <div
                        className={cn(
                          "relative pt-2 pb-4",
                          /* Room for the always-visible details button on touch. */
                          "[@media(hover:none)]:pb-16",
                        )}
                      >
                        <div
                          className={cn(
                            "grid gap-3 transition-[opacity,transform] motion-spatial-default",
                            "[@media(hover:hover)_and_(pointer:fine)]:group-hover/card:pointer-events-none",
                            "[@media(hover:hover)_and_(pointer:fine)]:group-hover/card:scale-95",
                            "[@media(hover:hover)_and_(pointer:fine)]:group-hover/card:opacity-0",
                            "[@media(hover:hover)_and_(pointer:fine)]:group-focus-within/card:pointer-events-none",
                            "[@media(hover:hover)_and_(pointer:fine)]:group-focus-within/card:scale-95",
                            "[@media(hover:hover)_and_(pointer:fine)]:group-focus-within/card:opacity-0",
                            "motion-reduce:transition-opacity motion-reduce:group-focus-within/card:scale-100 motion-reduce:group-hover/card:scale-100",
                          )}
                        >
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

                        {/*
                          Shape is decorative only. The button sits on top so
                          focus rings are not clipped (DESIGN.md shapes rule).
                        */}
                        <div
                          className={cn(
                            "pointer-events-none absolute inset-0 z-2 grid place-items-center",
                            "scale-90 opacity-0 transition-[opacity,transform] motion-spatial-default",
                            "[@media(hover:hover)_and_(pointer:fine)]:group-hover/card:pointer-events-auto",
                            "[@media(hover:hover)_and_(pointer:fine)]:group-hover/card:scale-100",
                            "[@media(hover:hover)_and_(pointer:fine)]:group-hover/card:opacity-100",
                            "[@media(hover:hover)_and_(pointer:fine)]:group-focus-within/card:pointer-events-auto",
                            "[@media(hover:hover)_and_(pointer:fine)]:group-focus-within/card:scale-100",
                            "[@media(hover:hover)_and_(pointer:fine)]:group-focus-within/card:opacity-100",
                            "[@media(hover:none)]:hidden",
                            "motion-reduce:scale-100 motion-reduce:transition-opacity",
                          )}
                        >
                          <div className="relative size-56 sm:size-64">
                            <Shape
                              name={hoverShape}
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-0 size-full bg-on-primary"
                            />
                            <Button
                              type="button"
                              variant="text"
                              className="absolute inset-0 z-1 size-full rounded-none before:hidden hover:bg-transparent data-press:rounded-none"
                              onPointerDown={(event) => event.stopPropagation()}
                              onClick={() => {
                                haptics.feedback("tap");
                                setOpenStep(index);
                              }}
                            >
                              View more
                            </Button>
                          </div>
                        </div>

                        <div
                          className={cn(
                            "absolute inset-x-(--card-spacing) bottom-3 z-2 hidden justify-center",
                            "[@media(hover:none)]:flex",
                          )}
                        >
                          <Button
                            type="button"
                            size="sm"
                            variant="elevated"
                            className="font-semibold"
                            onPointerDown={(event) => event.stopPropagation()}
                            onClick={() => {
                              haptics.feedback("tap");
                              setOpenStep(index);
                            }}
                          >
                            View more
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </CarouselItem>
              );
            })}
          </CarouselContent>
          <CarouselEdgeFades />
        </div>
      </Carousel>

      <Dialog
        open={openStep !== null}
        onOpenChange={(open) => {
          if (!open) setOpenStep(null);
        }}
      >
        <DialogContent
          showCloseButton={false}
          className="h-[min(33rem,calc(100dvh-3rem))] gap-2 overflow-hidden"
        >
          {activeStep ? (
            <>
              <DialogClose
                render={
                  <Button
                    variant="ghost"
                    size="icon"
                    className="absolute top-(--dialog-padding) right-(--dialog-padding) bg-on-surface/12 before:hidden hover:bg-on-surface/20"
                  />
                }
                onClick={() => haptics.feedback("tap")}
              >
                <Icon name="close" aria-hidden="true" />
                <span className="sr-only">Close</span>
              </DialogClose>

              <div className="shrink-0 pr-10">
                <Badge variant="secondary" className="w-fit">
                  Step {(openStep ?? 0) + 1}
                </Badge>
              </div>

              <div className="flex min-h-0 flex-1 flex-col items-center justify-start gap-3 overflow-hidden pt-1 text-center">
                <div className="relative aspect-square w-44 shrink-0 sm:w-48">
                  <Image
                    src={activeStep.image}
                    alt={activeStep.imageAlt}
                    fill
                    sizes="192px"
                    className="object-contain"
                  />
                </div>

                <DialogTitle className="max-w-[22ch] whitespace-pre-line">
                  {activeStep.title}
                </DialogTitle>

                <DialogDescription className="max-w-md text-pretty">
                  {activeStep.description}
                </DialogDescription>
              </div>

              <DialogFooter className="mt-0 w-full shrink-0 justify-center gap-5 sm:justify-center">
                <FlowStepNavButton
                  label="Previous step"
                  icon="chevron_left"
                  disabled={!canGoPrev}
                  onClick={() => {
                    if (!canGoPrev || openStep === null) return;
                    haptics.feedback("selection");
                    setOpenStep(openStep - 1);
                  }}
                />
                <FlowStepNavButton
                  label="Next step"
                  icon="chevron_right"
                  disabled={!canGoNext}
                  onClick={() => {
                    if (!canGoNext || openStep === null) return;
                    haptics.feedback("selection");
                    setOpenStep(openStep + 1);
                  }}
                />
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}

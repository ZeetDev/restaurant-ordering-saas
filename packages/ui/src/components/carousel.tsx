"use client";

import { type KeyboardEvent, type ReactNode, useEffect, useId, useState } from "react";

import { Button } from "@workspace/ui/components/button";
import { SlidingNumber } from "@workspace/ui/components/sliding-number";
import { cn } from "@workspace/ui/lib/m3e/cn";
import useEmblaCarousel from "embla-carousel-react";
import { useReducedMotion } from "motion/react";

type CarouselProps = {
  label: string;
  slides: { id: string; label: string; content: ReactNode }[];
  className?: string;
  showControls?: boolean;
};

/** A manually controlled, single-slide Embla carousel with accessible pagination. */
function Carousel({ label, slides, className, showControls = true }: CarouselProps) {
  const viewportId = useId();
  const instructionsId = useId();
  const reducedMotion = useReducedMotion();
  const [viewportRef, api] = useEmblaCarousel({
    align: "start",
    loop: slides.length > 1,
    duration: reducedMotion ? 0 : 20,
  });
  const [selected, setSelected] = useState(0);

  useEffect(() => {
    if (!api) return;
    const update = () => setSelected(api.selectedScrollSnap());
    api.on("select", update).on("reInit", update);
    return () => {
      api.off("select", update).off("reInit", update);
    };
  }, [api]);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget || !api) return;
    const jump = Boolean(reducedMotion);
    switch (event.key) {
      case "ArrowLeft":
        api.scrollPrev(jump);
        break;
      case "ArrowRight":
        api.scrollNext(jump);
        break;
      case "Home":
        api.scrollTo(0, jump);
        break;
      case "End":
        api.scrollTo(slides.length - 1, jump);
        break;
      default:
        return;
    }
    event.preventDefault();
  }

  if (slides.length === 0) return null;

  return (
    <div
      role="region"
      aria-label={label}
      aria-roledescription="carousel"
      aria-describedby={instructionsId}
      className={cn(
        "@container rounded-card outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background",
        className,
      )}
      tabIndex={slides.length > 1 ? 0 : undefined}
      onKeyDown={onKeyDown}
      data-slot="carousel"
    >
      <p id={instructionsId} className="sr-only">
        Swipe to browse. When the carousel is focused, use the left and right arrow keys to change
        slides.
      </p>
      <div id={viewportId} ref={viewportRef} className="overflow-hidden rounded-card">
        <div className="flex touch-pan-y touch-pinch-zoom items-stretch">
          {slides.map((slide, index) => (
            <div
              key={slide.id}
              role="group"
              aria-roledescription="slide"
              aria-label={`${index + 1} of ${slides.length}: ${slide.label}`}
              aria-hidden={index !== selected}
              inert={index !== selected}
              className="mr-4 min-w-0 flex-[0_0_100%]"
              data-slot="carousel-slide"
              data-selected={index === selected}
            >
              {slide.content}
            </div>
          ))}
        </div>
      </div>
      {!showControls ? (
        <p className="sr-only" aria-live="polite" aria-atomic="true">
          {slides[selected]?.label}
        </p>
      ) : null}
      {showControls && slides.length > 1 ? (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <div
            className="text-caption text-muted-foreground tabular-nums"
            aria-live="polite"
            aria-atomic="true"
          >
            <span className="sr-only">
              Slide {selected + 1} of {slides.length}
            </span>
            <div aria-hidden="true" className="inline-flex items-center gap-1.5">
              <SlidingNumber value={selected + 1} padStart />
              <span>/ {String(slides.length).padStart(2, "0")}</span>
            </div>
          </div>
          <div className="flex items-center" aria-label="Choose a slide">
            {slides.map((slide, index) => (
              <Button
                key={slide.id}
                variant="ghost"
                size="icon-sm"
                type="button"
                aria-label={`Show slide ${index + 1}: ${slide.label}`}
                aria-current={selected === index ? "true" : undefined}
                aria-controls={viewportId}
                disabled={!api}
                onClick={() => api?.scrollTo(index, Boolean(reducedMotion))}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "h-1.5 rounded-control",
                    selected === index ? "w-5 bg-primary" : "w-1.5 bg-muted-foreground/50",
                  )}
                />
              </Button>
            ))}
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="icon-sm"
              type="button"
              aria-label="Previous slide"
              aria-controls={viewportId}
              disabled={!api}
              onClick={() => api?.scrollPrev(Boolean(reducedMotion))}
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
              >
                <path d="m14 6-6 6 6 6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Button>
            <Button
              variant="outline"
              size="icon-sm"
              type="button"
              aria-label="Next slide"
              aria-controls={viewportId}
              disabled={!api}
              onClick={() => api?.scrollNext(Boolean(reducedMotion))}
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
              >
                <path d="m10 6 6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export { Carousel, type CarouselProps };

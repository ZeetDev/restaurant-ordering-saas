import { useCallback, useState, useSyncExternalStore } from "react";
import Image from "next/image";

import { useHaptics } from "@workspace/ui/behavior/haptics";
import { SlidingNumber } from "@workspace/ui/behavior/sliding-number";
import { Badge } from "@workspace/ui/components/m3e/badge";
import { Button } from "@workspace/ui/components/m3e/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/m3e/card";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Typography } from "@workspace/ui/components/m3e/typography";
import { useEmblaCarousel } from "@workspace/ui/hooks/use-embla-carousel";

import { currencyDigits, parseBusinessPrice } from "@/lib/business-money";
import { type BusinessMenuDraft, menuItemPhotos } from "@/lib/business-setup";

import { BusinessMoneyValue } from "./business-money-value";

function PreviewPhoto({ src, alt }: { src: string; alt: string }) {
  const [failedImage, setFailedImage] = useState<string>();
  return src && src !== failedImage ? (
    <Image
      src={src}
      alt={alt}
      width={640}
      height={480}
      sizes="(min-width: 352px) 304px, calc(100vw - 48px)"
      unoptimized={src.startsWith("data:")}
      className="aspect-4/3 w-full bg-surface-container-low object-cover"
      draggable={false}
      onError={() => setFailedImage(src)}
    />
  ) : (
    <div className="grid aspect-4/3 place-content-center justify-items-center gap-2 rounded-md bg-surface-container text-on-surface-variant">
      <span className="grid size-11 place-items-center rounded-full bg-secondary-container text-on-secondary-container">
        <Icon name="image" aria-hidden="true" />
      </span>
      <Typography as="span" variant="Caption">
        {src ? "Photo unavailable" : "No photo added"}
      </Typography>
    </div>
  );
}

const firstSlide = () => 0;

function PreviewPhotoSlider({ photos }: { photos: { src: string; alt: string }[] }) {
  const [emblaRef, embla] = useEmblaCarousel({
    breakpoints: { "(prefers-reduced-motion: reduce)": { duration: 0 } },
  });
  const { feedback } = useHaptics();
  const subscribe = useCallback(
    (notify: () => void) => {
      embla?.on("select", notify).on("reInit", notify);
      return () => {
        embla?.off("select", notify).off("reInit", notify);
      };
    },
    [embla],
  );
  const selected = useSyncExternalStore(
    subscribe,
    embla?.selectedScrollSnap ?? firstSlide,
    firstSlide,
  );
  const current = Math.min(selected, photos.length - 1);

  return (
    <div
      role="group"
      aria-roledescription="carousel"
      aria-label="Item photos"
      className="grid gap-2"
    >
      <div ref={emblaRef} className="cursor-grab overflow-hidden rounded-md active:cursor-grabbing">
        <div className="flex touch-pan-y touch-pinch-zoom">
          {photos.map(({ src, alt }, index) => (
            <div
              key={`${index}-${src}`}
              aria-hidden={index !== current}
              className="min-w-0 flex-[0_0_100%]"
            >
              <PreviewPhoto src={src} alt={alt} />
            </div>
          ))}
        </div>
      </div>
      <div className="flex items-center justify-between gap-2">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Previous photo"
          disabled={!embla || current === 0}
          onClick={() => {
            embla?.scrollPrev();
            feedback("selection");
          }}
        >
          <Icon name="chevron_left" aria-hidden="true" />
        </Button>
        <span role="status" className="sr-only">
          Photo {current + 1} of {photos.length}
        </span>
        <Typography
          as="span"
          variant="Caption"
          tone="muted"
          aria-hidden="true"
          className="flex items-center gap-1 tabular-nums"
        >
          <SlidingNumber value={current + 1} /> / <SlidingNumber value={photos.length} />
        </Typography>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Next photo"
          disabled={!embla || current === photos.length - 1}
          onClick={() => {
            embla?.scrollNext();
            feedback("selection");
          }}
        >
          <Icon name="chevron_right" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}

export function BusinessMenuCardPreview({
  draft,
  category,
  currency,
  price,
  fromPrice,
}: {
  draft: BusinessMenuDraft;
  category: string;
  currency: string;
  price: string | null;
  fromPrice: boolean;
}) {
  const { shortDescription, tags, visible, available } = draft.details;
  const name = draft.name.trim();
  const minor = price === null ? null : parseBusinessPrice(price.trim(), currency);
  const photos = menuItemPhotos(draft.details).map((src, index) => ({
    src,
    alt: index === 0 ? (name ? `${name} cover photo` : "Cover photo") : `Photo ${index + 1}`,
  }));

  return (
    <aside aria-labelledby="setup-menu-preview" className="min-w-0">
      <Typography
        as="h2"
        variant="S2"
        id="setup-menu-preview"
        tabIndex={-1}
        className="mb-3 scroll-mt-4 text-on-surface"
      >
        Menu card preview
      </Typography>
      <Card variant="outlined">
        <CardContent>
          {photos.length > 1 ? (
            <PreviewPhotoSlider key={photos[0]?.src} photos={photos} />
          ) : (
            <div className="overflow-hidden rounded-md">
              <PreviewPhoto src={photos[0]?.src ?? ""} alt={photos[0]?.alt ?? ""} />
            </div>
          )}
        </CardContent>
        <CardHeader>
          <Typography variant="Caption" tone="muted" className="wrap-anywhere">
            {category}
          </Typography>
          <CardTitle className="wrap-anywhere">{name || "Item name"}</CardTitle>
          {shortDescription.trim() && (
            <CardDescription className="line-clamp-2 wrap-anywhere">
              {shortDescription.trim()}
            </CardDescription>
          )}
          {tags.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {tags.map((tag) => (
                <Badge key={tag} variant="secondary">
                  {tag}
                </Badge>
              ))}
            </div>
          )}
        </CardHeader>
        <CardFooter className="flex-wrap justify-between">
          <Typography variant="S3" className="text-primary">
            {minor === null ? (
              <Typography as="span" variant="B2" tone="muted">
                Price not set
              </Typography>
            ) : (
              <>
                {fromPrice && "From "}
                <BusinessMoneyValue
                  amount={minor / 10 ** currencyDigits(currency)}
                  currency={currency}
                />
              </>
            )}
          </Typography>
          {!visible && <Badge variant="outline">Hidden from menu</Badge>}
          {visible && !available && <Badge variant="tertiary">Sold out</Badge>}
        </CardFooter>
      </Card>
    </aside>
  );
}

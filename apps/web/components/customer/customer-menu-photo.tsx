"use client";

import { useState } from "react";
import Image from "next/image";

import { Icon } from "@workspace/ui/components/m3e/icon";
import { Typography } from "@workspace/ui/components/m3e/typography";

export function CustomerMenuPhoto({
  src,
  alt,
  sizes,
  eager = false,
  className = "object-contain",
}: {
  src: string;
  alt: string;
  sizes: string;
  eager?: boolean;
  className?: string;
}) {
  const [failed, setFailed] = useState<string>();
  if (failed === src) {
    return (
      <div className="grid size-full place-items-center text-on-surface-variant">
        <Icon name="hide_image" />
        <Typography as="span" variant="Caption" className="sr-only">
          Image unavailable
        </Typography>
      </div>
    );
  }
  return (
    <Image
      fill
      alt={alt}
      className={className}
      loading={eager ? "eager" : "lazy"}
      sizes={sizes}
      src={src}
      onError={() => setFailed(src)}
    />
  );
}

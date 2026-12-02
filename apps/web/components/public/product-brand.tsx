import Link from "next/link";

import { Icon } from "@workspace/ui/components/m3e/icon";
import { Typography } from "@workspace/ui/components/m3e/typography";

import { publicProduct } from "@/data/static/public-site";

export function ProductBrand() {
  return (
    <Typography
      as={Link}
      variant="S3"
      href="/"
      className="inline-flex min-h-11 items-center gap-3 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4"
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
        <Icon name="restaurant" aria-hidden="true" className="size-5" />
      </span>
      <Typography as="span" variant="S1">
        {publicProduct.name}
      </Typography>
    </Typography>
  );
}

import Link from "next/link";

import { IconToolsKitchen2 } from "@tabler/icons-react";

import { publicProduct } from "@/data/static/public-site";

export function ProductBrand() {
  return (
    <Link
      href="/"
      className="inline-flex min-h-11 items-center gap-3 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4"
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
        <IconToolsKitchen2 aria-hidden="true" className="size-5" stroke={1.7} />
      </span>
      <span className="text-title-large font-bold">{publicProduct.name}</span>
    </Link>
  );
}

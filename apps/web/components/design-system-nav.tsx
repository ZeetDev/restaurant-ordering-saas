import Link from "next/link";

import { Button } from "@workspace/ui/components/m3e/button";

export function DesignSystemNav({
  current,
}: {
  current: "m3e" | "typography" | "colors" | "snackbar" | "price-input";
}) {
  return (
    <nav aria-label="Design system">
      <div className="flex flex-wrap gap-3">
        <Button
          variant={current === "m3e" ? "filled" : "tonal"}
          render={<Link href="/design-system/m3e" />}
          nativeButton={false}
          aria-current={current === "m3e" ? "page" : undefined}
        >
          Material 3 Expressive
        </Button>
        <Button
          variant={current === "typography" ? "filled" : "tonal"}
          aria-current={current === "typography" ? "page" : undefined}
          render={<Link href="/design-system/typography" />}
          nativeButton={false}
        >
          Typography
        </Button>
        <Button
          variant={current === "colors" ? "filled" : "tonal"}
          aria-current={current === "colors" ? "page" : undefined}
          render={<Link href="/design-system/colors" />}
          nativeButton={false}
        >
          Theme
        </Button>
        <Button
          variant={current === "snackbar" ? "filled" : "tonal"}
          aria-current={current === "snackbar" ? "page" : undefined}
          render={<Link href="/design-system/snackbar" />}
          nativeButton={false}
        >
          Snackbar statuses
        </Button>
        <Button
          variant={current === "price-input" ? "filled" : "tonal"}
          aria-current={current === "price-input" ? "page" : undefined}
          render={<Link href="/design-system/price-input" />}
          nativeButton={false}
        >
          Price input
        </Button>
        <Button
          variant="tonal"
          render={<Link href="/design-system/checkout" />}
          nativeButton={false}
        >
          Checkout preview
        </Button>
      </div>
    </nav>
  );
}

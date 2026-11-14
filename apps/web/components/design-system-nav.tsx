import Link from "next/link";

import { Button } from "@workspace/ui/components/m3e/button";
import { ButtonGroup } from "@workspace/ui/components/m3e/button-group";

export function DesignSystemNav({ current }: { current: "m3e" }) {
  return (
    <nav aria-label="Design system">
      <ButtonGroup>
        <Button
          render={<Link href="/design-system/m3e" />}
          nativeButton={false}
          aria-current={current === "m3e" ? "page" : undefined}
        >
          Material 3 Expressive
        </Button>
        <Button variant="tonal" render={<Link href="/design-system/colors" />} nativeButton={false}>
          Theme
        </Button>
        <Button
          variant="tonal"
          render={<Link href="/design-system/checkout" />}
          nativeButton={false}
        >
          Checkout preview
        </Button>
      </ButtonGroup>
    </nav>
  );
}

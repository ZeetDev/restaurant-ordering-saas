import { pageMetadata } from "@/lib/page-metadata";

import { DesignSystemNav } from "@/components/design-system-nav";
import { DesignSystemQuantityExamples } from "@/components/design-system-quantity-examples";

export const metadata = pageMetadata("Quantity controls", "Design system");

export default function QuantityControlPage() {
  return (
    <main className="min-h-dvh bg-background text-foreground">
      <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16 lg:px-12 lg:py-20">
        <header className="max-w-3xl">
          <h1 className="text-4xl font-semibold tracking-[-0.03em] sm:text-5xl">
            Quantity control
          </h1>
          <p className="mt-4 text-base/7 text-muted-foreground">
            A shared pill control for adding and removing items. Uses the selected brand color,
            symmetric spacing, and accessible action labels.
          </p>
        </header>
        <DesignSystemNav current="quantity-control" />
        <div className="mt-12">
          <DesignSystemQuantityExamples />
        </div>
        <section
          className="mt-12 space-y-4 border-t border-border pt-8"
          aria-labelledby="quantity-usage"
        >
          <h2 id="quantity-usage" className="text-2xl font-semibold">
            Usage
          </h2>
          <p className="text-body text-muted-foreground">
            Pass a controlled value, onValueChange callback, and item label. Optional min, max,
            disabled, size (xs, sm, md, lg), and className props support other screens. Small is the
            default.
          </p>
          <p className="text-body text-muted-foreground">
            Button circles are 36, 40, 44, and 52 px for extra small through large. Compact variants
            keep at least 44 px touch targets, with tighter padding and symmetric gaps.
          </p>
          <pre className="overflow-x-auto rounded-inset bg-muted p-4 text-sm">
            <code>{`import { QuantityControl } from "@workspace/ui/components/quantity-control";

<QuantityControl
  label="Paneer tikka"
  value={quantity}
  size="md"
  onValueChange={setQuantity}
  min={0}
  max={10}
/>`}</code>
          </pre>
        </section>
      </div>
    </main>
  );
}

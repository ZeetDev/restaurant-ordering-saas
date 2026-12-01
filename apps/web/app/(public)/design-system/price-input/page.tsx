import { pageMetadata } from "@/lib/page-metadata";

import { PriceInputShowcase } from "@/components/design-system/price-input-showcase";
import { DesignSystemNav } from "@/components/design-system-nav";
import { PageContainer } from "@/components/layout/page-container";

export const metadata = pageMetadata("Price input", "Design system");

export default function PriceInputPage() {
  return (
    <main className="min-h-dvh bg-surface text-on-surface">
      <PageContainer className="space-y-8 py-10 sm:py-14">
        <header className="max-w-2xl space-y-3">
          <h1 className="text-headline-large">Price input</h1>
          <p className="text-body-large text-on-surface-variant">
            Enter a price in full or use shorthand like 1th, 1.25m, or 1 lakh.
          </p>
        </header>
        <DesignSystemNav current="price-input" />
        <PriceInputShowcase />
      </PageContainer>
    </main>
  );
}

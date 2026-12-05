import { pageMetadata } from "@/lib/page-metadata";

import { DesignSystemHeader } from "@/components/design-system/design-system-header";
import { PriceInputShowcase } from "@/components/design-system/price-input-showcase";
import { DesignSystemNav } from "@/components/design-system-nav";
import { PageContainer } from "@/components/layout/page-container";

export const metadata = pageMetadata("Price input", "Design system");
export default function PriceInputPage() {
  return (
    <PageContainer as="main" className="grid gap-6 py-8 sm:gap-8 sm:py-10">
      <DesignSystemHeader
        title="Price input"
        description="Localized amounts, shorthand entry, and formatted prices."
      />
      <DesignSystemNav current="price-input">
        <PriceInputShowcase />
      </DesignSystemNav>
    </PageContainer>
  );
}

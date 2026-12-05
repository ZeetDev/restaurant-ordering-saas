import { pageMetadata } from "@/lib/page-metadata";

import { DesignSystemHeader } from "@/components/design-system/design-system-header";
import { DesignSystemNav } from "@/components/design-system-nav";
import { PageContainer } from "@/components/layout/page-container";
import { ThemeCustomizer } from "@/components/theme/theme-customizer";

export const metadata = pageMetadata("Theme", "Design system");
export default function Colors() {
  return (
    <PageContainer as="main" className="grid gap-6 py-8 sm:gap-8 sm:py-10">
      <DesignSystemHeader
        title="Theme"
        description="Color, appearance, and tactile feedback across the design system."
      />
      <DesignSystemNav current="colors">
        <ThemeCustomizer />
      </DesignSystemNav>
    </PageContainer>
  );
}

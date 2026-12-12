import { pageMetadata } from "@/lib/page-metadata";

import { BulkActionBarShowcase } from "@/components/design-system/bulk-action-bar-showcase";
import { DesignSystemHeader } from "@/components/design-system/design-system-header";
import { DesignSystemNav } from "@/components/design-system-nav";
import { PageContainer } from "@/components/layout/page-container";

export const metadata = pageMetadata("Bulk action bar", "Design system");

export default function BulkActionBarPage() {
  return (
    <PageContainer as="main" className="grid gap-6 py-8 sm:gap-8 sm:py-10">
      <DesignSystemHeader
        title="Bulk action bar"
        description="Select sample items to show the bottom dock, then change their availability."
      />
      <DesignSystemNav current="bulk-action-bar">
        <BulkActionBarShowcase />
      </DesignSystemNav>
    </PageContainer>
  );
}

import { pageMetadata } from "@/lib/page-metadata";

import { DesignSystemHeader } from "@/components/design-system/design-system-header";
import { RecordActionsShowcase } from "@/components/design-system/record-actions-showcase";
import { DesignSystemNav } from "@/components/design-system-nav";
import { PageContainer } from "@/components/layout/page-container";

export const metadata = pageMetadata("Record actions", "Design system");

export default function RecordActionsPage() {
  return (
    <PageContainer as="main" className="grid gap-6 py-8 sm:gap-8 sm:py-10">
      <DesignSystemHeader
        title="Record actions"
        description="Select, update, and reorder sample menu records."
      />
      <DesignSystemNav current="record-actions">
        <RecordActionsShowcase />
      </DesignSystemNav>
    </PageContainer>
  );
}

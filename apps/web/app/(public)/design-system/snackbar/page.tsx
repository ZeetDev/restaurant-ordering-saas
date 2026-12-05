import { pageMetadata } from "@/lib/page-metadata";

import { DesignSystemHeader } from "@/components/design-system/design-system-header";
import { SnackbarShowcase } from "@/components/design-system/snackbar-showcase";
import { DesignSystemNav } from "@/components/design-system-nav";
import { PageContainer } from "@/components/layout/page-container";

export const metadata = pageMetadata("Snackbars", "Design system");
export default function SnackbarPage() {
  return (
    <PageContainer as="main" className="grid gap-6 pt-8 pb-40 sm:gap-8 sm:pt-10">
      <DesignSystemHeader
        title="Snackbars"
        description="Success, progress, warnings, and action feedback."
      />
      <DesignSystemNav current="snackbar">
        <SnackbarShowcase />
      </DesignSystemNav>
    </PageContainer>
  );
}

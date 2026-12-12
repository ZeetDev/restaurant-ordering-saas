import { pageMetadata } from "@/lib/page-metadata";

import { DesignSystemHeader } from "@/components/design-system/design-system-header";
import { SearchFiltersShowcase } from "@/components/design-system/search-filters-showcase";
import { DesignSystemNav } from "@/components/design-system-nav";
import { PageContainer } from "@/components/layout/page-container";

export const metadata = pageMetadata("Search & filters", "Design system");

export default function SearchFiltersPage() {
  return (
    <PageContainer as="main" className="grid gap-6 py-8 sm:gap-8 sm:py-10">
      <DesignSystemHeader
        title="Search & filters"
        description="Try search, selection, and range filters with sample menu items and payments."
      />
      <DesignSystemNav current="search-filters">
        <SearchFiltersShowcase />
      </DesignSystemNav>
    </PageContainer>
  );
}

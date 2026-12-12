import { pageMetadata } from "@/lib/page-metadata";

import { CardGallery } from "@/components/design-system/card-gallery";
import { DesignSystemHeader } from "@/components/design-system/design-system-header";
import { DesignSystemNav } from "@/components/design-system-nav";
import { PageContainer } from "@/components/layout/page-container";

export const metadata = pageMetadata("Cards", "Design system");

export default async function CardPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string | string[] }>;
}) {
  const { view } = await searchParams;
  const initialView =
    view === "guest" || view === "staff" || view === "owner" || view === "states"
      ? view
      : "foundations";
  return (
    <PageContainer as="main" className="grid gap-6 py-8 sm:gap-8 sm:py-10">
      <DesignSystemHeader title="Cards" description="Material 3 Expressive card patterns." />
      <DesignSystemNav current="card">
        <CardGallery key={initialView} initialView={initialView} />
      </DesignSystemNav>
    </PageContainer>
  );
}

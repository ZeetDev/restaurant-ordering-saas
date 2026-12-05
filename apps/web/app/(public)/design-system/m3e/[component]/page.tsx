import { notFound } from "next/navigation";

import { pageMetadata } from "@/lib/page-metadata";

import { DesignSystemHeader } from "@/components/design-system/design-system-header";
import { M3eComponentBrowser } from "@/components/design-system/m3e-component-browser";
import { DesignSystemNav } from "@/components/design-system-nav";
import { PageContainer } from "@/components/layout/page-container";

import { componentCatalog } from "@/data/static/design-system-catalog";

export async function generateMetadata({ params }: { params: Promise<{ component: string }> }) {
  const { component } = await params;
  return pageMetadata(
    componentCatalog.find(({ id }) => id === component)?.label ?? "Components",
    "Design system",
  );
}

export default async function ComponentPage({
  params,
}: {
  params: Promise<{ component: string }>;
}) {
  const { component } = await params;
  if (!componentCatalog.some(({ id }) => id === component)) notFound();
  return (
    <PageContainer as="main" className="grid gap-6 py-8 sm:gap-8 sm:py-10">
      <DesignSystemHeader />
      <DesignSystemNav current="m3e">
        <M3eComponentBrowser component={component} />
      </DesignSystemNav>
    </PageContainer>
  );
}

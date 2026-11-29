import { Skeleton } from "@workspace/ui/components/m3e/skeleton";

import { PageContainer } from "@/components/layout/page-container";

export default function Loading() {
  return (
    <PageContainer
      as="main"
      size="md"
      className="grid gap-6 py-10"
      role="status"
      aria-label="Loading business details"
    >
      <Skeleton />
      <Skeleton />
      <Skeleton />
    </PageContainer>
  );
}

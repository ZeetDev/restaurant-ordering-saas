import Link from "next/link";

import { pageMetadata } from "@/lib/page-metadata";

export const metadata = pageMetadata("Design system");

export default function DesignSystemPage() {
  return (
    <main className="grid min-h-dvh place-items-center px-5 py-16">
      <div className="max-w-lg text-center">
        <p className="text-sm font-semibold tracking-[0.12em] text-primary uppercase">
          Restaurant ordering
        </p>
        <h1 className="mt-3 text-headline-large font-bold tracking-[-0.035em]">
          Shared design system
        </h1>
        <p className="mt-4 text-base/7 text-muted-foreground">
          Review the reusable foundations for customer, staff, and restaurant administration
          surfaces.
        </p>
        <Link
          href="/design-system/foundations"
          className="mt-8 inline-flex h-12 items-center justify-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
        >
          Open foundations
        </Link>
      </div>
    </main>
  );
}

import { pageMetadata } from "@/lib/page-metadata";

import { SnackbarShowcase } from "@/components/design-system/snackbar-showcase";
import { DesignSystemNav } from "@/components/design-system-nav";

export const metadata = pageMetadata("Snackbar statuses", "Design system");

export default function SnackbarPage() {
  return (
    <main className="min-h-dvh bg-surface text-on-surface">
      <div className="mx-auto max-w-7xl space-y-8 px-5 pt-10 pb-40 sm:px-8 lg:px-12 lg:pt-14">
        <header className="max-w-3xl space-y-4">
          <h1 className="text-headline-large">Snackbar statuses</h1>
          <p className="text-body-large text-on-surface-variant">
            Success, a small heads-up, or something to fix. Explore the full feedback collection in
            Material 3 Expressive.
          </p>
        </header>
        <DesignSystemNav current="snackbar" />
        <SnackbarShowcase />
      </div>
    </main>
  );
}

import { pageMetadata } from "@/lib/page-metadata";

import { DesignSystemNav } from "@/components/design-system-nav";
import { ThemeCustomizer } from "@/components/theme/theme-customizer";

export const metadata = pageMetadata("Colors and theme", "Design system");

export default function Colors() {
  return (
    <main className="mx-auto min-h-dvh max-w-5xl space-y-10 px-5 py-12 sm:px-8">
      <header className="max-w-prose space-y-3">
        <h1 className="text-headline-large">Colors and theme</h1>
        <p className="text-body-large text-on-surface-variant">
          Make the app your own with Material 3 Expressive. Start with a color or take inspiration
          from an image.
        </p>
      </header>
      <DesignSystemNav current="colors" />
      <ThemeCustomizer />
    </main>
  );
}

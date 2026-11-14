import { pageMetadata } from "@/lib/page-metadata";

import { M3eShowcase } from "@/components/design-system/m3e-showcase";
import { DesignSystemNav } from "@/components/design-system-nav";
import { ThemeCustomizer } from "@/components/theme/theme-customizer";

import { m3eComponents } from "@/data/static/m3e-components";

export const metadata = pageMetadata("Material 3 Expressive", "Design system");

export default function M3ePage() {
  return (
    <main className="min-h-dvh bg-background text-foreground">
      <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 lg:px-12">
        <header className="max-w-3xl">
          <h1 className="text-headline-large">Material 3 Expressive</h1>
          <p className="mt-4 text-body-large text-on-surface-variant">
            The app&apos;s shared UI system: Material colors, Roboto Flex, expressive shape
            transitions, and components built on Base UI. Controls below are design previews.
          </p>
        </header>
        <DesignSystemNav current="m3e" />
        <ThemeCustomizer />
        <M3eShowcase />
        <section className="mt-14 border-t border-border pt-8" aria-labelledby="m3e-library">
          <h2 id="m3e-library" className="text-headline-small">
            Installed component library
          </h2>
          <p className="mt-3 text-body-large text-on-surface-variant">
            The complete @m3e/all source is available in the shared UI package. Image-derived themes
            remain an optional upstream extension.
          </p>
          <ul className="mt-6 grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-4">
            {m3eComponents.map((name) => (
              <li key={name} className="min-w-0 border-b border-border pb-3">
                <code className="text-body-medium">@m3e/{name}</code>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  );
}

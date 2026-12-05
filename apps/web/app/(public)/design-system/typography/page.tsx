import Link from "next/link";

import { Typography } from "@workspace/ui/components/m3e/typography";

import { pageMetadata } from "@/lib/page-metadata";

import { DesignSystemHeader } from "@/components/design-system/design-system-header";
import { DesignSystemNav } from "@/components/design-system-nav";
import { PageContainer } from "@/components/layout/page-container";

import { typographySpecimens } from "@/data/static/typography";

export const metadata = pageMetadata("Typography", "Design system");

export default function TypographyPage() {
  return (
    <PageContainer as="main" className="grid gap-6 py-8 sm:gap-8 sm:py-10">
      <DesignSystemHeader
        title="Typography"
        description="Fraunces for headings, DM Sans for controls, and JetBrains Mono for code."
      />

      <DesignSystemNav current="typography">
        <div className="grid gap-8">
          <section className="space-y-4" aria-labelledby="type-scale">
            <header className="space-y-2">
              <Typography as="h2" id="type-scale" variant="S1">
                Type scale
              </Typography>
              <Typography variant="B2" tone="muted" className="max-w-[65ch]">
                Measurements show size and line height in CSS pixels at the default browser text
                size. Responsive specimens change as the viewport widens.
              </Typography>
            </header>
            <dl className="divide-y divide-outline-variant rounded-xl bg-surface-container-low px-4 sm:px-6">
              {typographySpecimens.map((specimen) => (
                <div
                  key={specimen.name}
                  className="grid gap-3 py-5 md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] md:items-baseline md:gap-6"
                >
                  <dt className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-baseline gap-x-2">
                      <Typography as="span" variant="S3">
                        {specimen.name}
                      </Typography>
                      <Typography as="code" variant="Code" tone="muted">
                        {specimen.variant}
                      </Typography>
                    </div>
                    <Typography as="span" variant="Caption" tone="muted" className="block">
                      {specimen.measurements}
                    </Typography>
                  </dt>
                  <dd className="min-w-0 space-y-2">
                    <Typography
                      as="div"
                      variant={specimen.variant}
                      tabular={specimen.tabular}
                      className="max-w-[65ch] wrap-anywhere"
                    >
                      {specimen.example}
                    </Typography>
                    <Typography variant="B2" tone="muted" className="max-w-[65ch]">
                      {specimen.usage}
                    </Typography>
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="max-w-[65ch] space-y-2" aria-labelledby="type-spacing">
            <Typography as="h2" id="type-spacing" variant="S1">
              Spacing and readability
            </Typography>
            <Typography>
              Keep natural letter and word spacing. Leave 4–8 px between related text blocks, 8–12
              px between headings and their copy, and 24–32 px between content groups.
            </Typography>
            <Typography>
              Aim for 55–65 characters per line in longer desktop prose. Let names and instructions
              wrap, and check layouts at narrow widths, 200% text resize, and with user-set spacing.
            </Typography>
            <Typography as={Link} href="/design-system/m3e" variant="B2" tone="link">
              Browse Material components
            </Typography>
          </section>
        </div>
      </DesignSystemNav>
    </PageContainer>
  );
}

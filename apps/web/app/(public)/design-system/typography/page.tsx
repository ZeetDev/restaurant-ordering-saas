import { Description, Text } from "@workspace/ui/components/typography";

import { DesignSystemNav } from "@/components/design-system-nav";

const scale = [
  {
    name: "Display",
    variant: "display",
    specification: "32 / 38 · 700",
    sample: "Order confirmed",
    guidance: "Rare, short moments with strong emotional or task significance.",
  },
  {
    name: "Title",
    variant: "title",
    specification: "24 / 30 · 700",
    sample: "Your table order",
    guidance: "Primary page titles on customer and compact product surfaces.",
  },
  {
    name: "Heading",
    variant: "heading",
    specification: "18 / 24 · 700",
    sample: "Popular this evening",
    guidance: "Section headings, panel titles, and prominent item names.",
  },
  {
    name: "Body",
    variant: "body",
    specification: "14 / 21 · 400",
    sample: "Fresh ingredients, clear choices, and a comfortable reading rhythm.",
    guidance: "Default prose, supporting content, and most interface copy.",
  },
  {
    name: "Label",
    variant: "label",
    specification: "14 / 19 · 600",
    sample: "Payment method",
    guidance: "Controls, persistent field labels, navigation, and compact actions.",
  },
  {
    name: "Caption",
    variant: "caption",
    specification: "12 / 18 · 400",
    sample: "Updated a moment ago",
    guidance: "Metadata and tertiary context. Never use interface text below this size.",
  },
] as const;

const textExamples = [
  ["Semantic title", '<Text as="h2" variant="title">'],
  ["Inline label", '<Text as="span" variant="label">'],
  ["Quiet metadata", '<Text variant="caption" tone="muted">'],
  ["Order total", '<Text variant="heading" numeric>'],
] as const;

function SectionIntro({
  description,
  id,
  title,
}: Readonly<{ description: string; id: string; title: string }>) {
  return (
    <div className="max-w-2xl">
      <Text as="h2" id={id} variant="title" balance>
        {title}
      </Text>
      <Description className="mt-3">{description}</Description>
    </div>
  );
}

export default function TypographyPage() {
  return (
    <main className="min-h-dvh bg-background text-foreground">
      <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16 lg:px-12 lg:py-20">
        <header className="grid gap-8 border-b border-border pb-12 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
          <div className="max-w-3xl">
            <Text as="p" variant="label" tone="brand" className="tracking-[0.12em] uppercase">
              Restaurant ordering
            </Text>
            <Text as="h1" variant="display" balance className="mt-3">
              Typography that stays clear everywhere
            </Text>
            <Description className="mt-4" size="body">
              One deliberate DM Sans scale for calm customer ordering, fast staff decisions, and
              accessible administration on every supported screen.
            </Description>
          </div>

          <dl className="grid grid-cols-2 gap-x-8 gap-y-2">
            <Text as="dt" variant="caption" tone="muted">
              Family
            </Text>
            <Text as="dd" variant="label">
              DM Sans
            </Text>
            <Text as="dt" variant="caption" tone="muted">
              Base size
            </Text>
            <Text as="dd" variant="label" numeric>
              14 px
            </Text>
            <Text as="dt" variant="caption" tone="muted">
              Minimum size
            </Text>
            <Text as="dd" variant="label" numeric>
              12 px
            </Text>
          </dl>
        </header>

        <DesignSystemNav current="typography" />

        <section className="mt-14" aria-labelledby="type-scale">
          <SectionIntro
            id="type-scale"
            title="A compact, dependable scale"
            description="The sizes stay fixed across viewports so hierarchy remains predictable. Responsive layout and line length do the adapting, not shrinking type."
          />

          <div className="mt-8 border-y border-border">
            {scale.map((item) => (
              <div
                key={item.name}
                className="grid gap-4 border-b border-border py-7 last:border-b-0 md:grid-cols-[8rem_minmax(0,1fr)_15rem] md:items-baseline md:gap-8"
              >
                <div>
                  <Text variant="label">{item.name}</Text>
                  <Text variant="caption" tone="muted" numeric className="mt-1">
                    {item.specification}
                  </Text>
                </div>
                <Text variant={item.variant}>{item.sample}</Text>
                <Description size="caption" measure="compact">
                  {item.guidance}
                </Description>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-20 border-t border-border pt-16" aria-labelledby="type-primitives">
          <SectionIntro
            id="type-primitives"
            title="Two primitives, one visual language"
            description="Use Text for semantic hierarchy and Description for supporting copy. Both accept native HTML attributes, render without client JavaScript, and can be extended with className when a composition needs it."
          />

          <div className="mt-10 grid gap-12 lg:grid-cols-2 lg:gap-16">
            <div>
              <div className="border-b border-border pb-5">
                <Text as="h3" variant="heading">
                  Text
                </Text>
                <Description className="mt-2">
                  Choose the semantic element with{" "}
                  <code className="font-mono text-[0.92em]">as</code>, then choose its visual role
                  with <code className="font-mono text-[0.92em]">variant</code>.
                </Description>
              </div>
              <ul className="divide-y divide-border">
                {textExamples.map(([label, code]) => (
                  <li key={label} className="grid gap-2 py-5 sm:grid-cols-[8rem_minmax(0,1fr)]">
                    <Text variant="caption" tone="muted">
                      {label}
                    </Text>
                    <code className="overflow-x-auto font-mono text-xs leading-5 text-foreground">
                      {code}
                    </code>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <div className="border-b border-border pb-5">
                <Text as="h3" variant="heading">
                  Description
                </Text>
                <Description className="mt-2">
                  Supporting copy defaults to a readable 70 character measure and the secondary text
                  color. Use caption size only for metadata.
                </Description>
              </div>
              <div className="space-y-7 py-5">
                <div>
                  <Text variant="label">Body description</Text>
                  <Description className="mt-2">
                    Add a note for the kitchen if you have an allergy or a preparation preference.
                    The restaurant will confirm whether the request can be accommodated.
                  </Description>
                </div>
                <div>
                  <Text variant="label">Caption description</Text>
                  <Description size="caption" className="mt-2">
                    Prices include applicable restaurant taxes.
                  </Description>
                </div>
                <div>
                  <Text variant="label">Semantic feedback</Text>
                  <Description tone="error" weight="medium" className="mt-2">
                    Choose at least one preparation option before continuing.
                  </Description>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="mt-20 border-t border-border pt-16" aria-labelledby="type-composition">
          <SectionIntro
            id="type-composition"
            title="Hierarchy in real product moments"
            description="The same tokens support relaxed guest reading and denser restaurant operations without creating a second type system."
          />

          <div className="mt-10 grid gap-10 lg:grid-cols-2 lg:gap-16">
            <article aria-labelledby="customer-example">
              <Text
                variant="caption"
                tone="brand"
                weight="semibold"
                className="tracking-[0.12em] uppercase"
              >
                Customer
              </Text>
              <Text as="h3" id="customer-example" variant="title" className="mt-3">
                Dinner menu
              </Text>
              <Description className="mt-3" measure="compact">
                Browse dishes prepared for tonight. Dietary details and availability appear with
                each item.
              </Description>
              <div className="mt-7 border-y border-border py-5">
                <div className="flex items-start justify-between gap-6">
                  <div className="min-w-0">
                    <Text variant="heading">Charred paneer tikka</Text>
                    <Description size="caption" measure="compact" className="mt-1.5">
                      Mint chutney, pickled onion, and roasted peppers
                    </Description>
                  </div>
                  <Text as="span" variant="label" numeric className="shrink-0">
                    ₹320
                  </Text>
                </div>
              </div>
            </article>

            <article aria-labelledby="staff-example">
              <Text
                variant="caption"
                tone="brand"
                weight="semibold"
                className="tracking-[0.12em] uppercase"
              >
                Staff
              </Text>
              <div className="mt-3 flex items-start justify-between gap-6">
                <div>
                  <Text as="h3" id="staff-example" variant="heading">
                    Table 08
                  </Text>
                  <Description size="caption" className="mt-1">
                    Order 1048 · received 4 min ago
                  </Description>
                </div>
                <Text as="span" variant="label" tone="warning">
                  Preparing
                </Text>
              </div>
              <div className="mt-7 border-y border-border py-5">
                <div className="flex items-baseline justify-between gap-6">
                  <Text weight="medium">2 × Charred paneer tikka</Text>
                  <Text as="span" variant="label" numeric className="shrink-0">
                    ₹640
                  </Text>
                </div>
                <Description size="caption" className="mt-2">
                  One mild, one regular. Serve mint chutney separately.
                </Description>
              </div>
            </article>
          </div>
        </section>

        <section className="mt-20 border-y border-border py-12" aria-labelledby="type-rules">
          <div className="grid gap-10 lg:grid-cols-[minmax(0,0.75fr)_minmax(0,1.25fr)] lg:gap-16">
            <SectionIntro
              id="type-rules"
              title="Usage rules"
              description="Small constraints keep typography consistent as the product grows."
            />
            <ul className="grid gap-x-10 gap-y-6 sm:grid-cols-2">
              {[
                [
                  "Keep semantics separate",
                  "Choose h1–h6 for document structure, then apply the matching visual variant.",
                ],
                [
                  "Protect reading width",
                  "Use readable for prose and compact for short supporting copy.",
                ],
                [
                  "Use stable numbers",
                  "Apply numeric to prices, quantities, times, totals, and order identifiers.",
                ],
                [
                  "Let layout respond",
                  "Keep type sizes stable while columns, gutters, and measures adapt to the viewport.",
                ],
              ].map(([title, description]) => (
                <li key={title} className="border-t border-border pt-4">
                  <Text variant="label">{title}</Text>
                  <Description size="caption" className="mt-2" measure="compact">
                    {description}
                  </Description>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <footer className="flex flex-col gap-2 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <Description size="caption">
            Shared across customer, staff, and administration experiences.
          </Description>
          <Text variant="caption" tone="muted" numeric>
            DM Sans · 12 px minimum · 70ch maximum prose
          </Text>
        </footer>
      </div>
    </main>
  );
}

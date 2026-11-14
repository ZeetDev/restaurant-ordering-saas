import { Description, Text } from "@workspace/ui/components/typography";

import { pageMetadata } from "@/lib/page-metadata";

import { DesignSystemNav } from "@/components/design-system-nav";

const scale = [
  {
    name: "Display",
    variant: "display",
    specification: "32 / 40 · 700",
    sample: "Order confirmed",
    description: "Short, high-significance product moments.",
  },
  {
    name: "Title",
    variant: "title",
    specification: "24 / 32 · 700",
    sample: "Tonight’s service",
    description: "Page titles and primary content headings.",
  },
  {
    name: "Heading",
    variant: "heading",
    specification: "22 / 28 · 700",
    sample: "Orders needing attention",
    description: "Sections, panels, and prominent item names.",
  },
  {
    name: "Body",
    variant: "body",
    specification: "14 / 20 · 400",
    sample: "Clear supporting copy for every product surface.",
    description: "Default prose and interface information.",
  },
  {
    name: "Label",
    variant: "label",
    specification: "14 / 20 · 500",
    sample: "Payment method",
    description: "Controls, fields, navigation, and actions.",
  },
  {
    name: "Caption",
    variant: "caption",
    specification: "12 / 16 · 400",
    sample: "Updated a moment ago",
    description: "Metadata and quiet supporting context.",
  },
] as const;

function SectionIntro({
  description,
  id,
  title,
}: Readonly<{ description: string; id: string; title: string }>) {
  return (
    <div className="grid gap-3 lg:grid-cols-[minmax(0,0.7fr)_minmax(24rem,0.8fr)] lg:items-end lg:gap-16">
      <Text as="h2" id={id} variant="title" balance>
        {title}
      </Text>
      <Description className="lg:justify-self-end" measure="compact">
        {description}
      </Description>
    </div>
  );
}

export const metadata = pageMetadata("Typography", "Design system");

export default function TypographyPage() {
  return (
    <main className="min-h-dvh bg-background text-foreground">
      <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16 lg:px-12 lg:py-20">
        <header className="grid gap-10 border-b border-border pb-12 lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-end lg:gap-20 lg:pb-16">
          <div>
            <Text as="p" variant="label" tone="brand" className="tracking-[0.12em] uppercase">
              Restaurant ordering
            </Text>
            <h1 className="mt-4 max-w-4xl text-4xl/11 font-bold tracking-[-0.04em] text-balance lg:text-5xl/14">
              One type system for every service moment
            </h1>
            <p className="mt-5 max-w-2xl text-base/7 text-muted-foreground sm:text-lg/8">
              Roboto Flex keeps guest ordering calm on a phone and restaurant operations clear
              across wide desktop workspaces.
            </p>
          </div>

          <dl className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-8 gap-y-3 border-t border-border pt-5 lg:border-t-0 lg:pt-0">
            <Text as="dt" variant="caption" tone="muted">
              Family
            </Text>
            <Text as="dd" variant="label">
              Roboto Flex
            </Text>
            <Text as="dt" variant="caption" tone="muted">
              Base
            </Text>
            <Text as="dd" variant="label" numeric>
              14 / 20
            </Text>
            <Text as="dt" variant="caption" tone="muted">
              Minimum
            </Text>
            <Text as="dd" variant="label" numeric>
              12 / 16
            </Text>
          </dl>
        </header>

        <DesignSystemNav current="typography" />

        <section className="mt-16 lg:mt-20" aria-labelledby="type-scale">
          <SectionIntro
            id="type-scale"
            title="Type scale"
            description="Six stable roles create hierarchy without changing size between customer, staff, and administration surfaces."
          />

          <div className="mt-9 border-y border-border lg:mt-12">
            {scale.map((item) => (
              <div
                key={item.name}
                className="grid gap-4 border-b border-border py-7 last:border-b-0 md:grid-cols-[8rem_minmax(0,1fr)] md:items-baseline md:gap-8 lg:grid-cols-[9rem_minmax(0,1fr)_18rem] lg:gap-12 lg:py-8"
              >
                <div>
                  <Text variant="label">{item.name}</Text>
                  <Text variant="caption" tone="muted" numeric className="mt-1">
                    {item.specification}
                  </Text>
                </div>
                <Text variant={item.variant}>{item.sample}</Text>
                <Description
                  size="caption"
                  measure="compact"
                  className="md:col-start-2 lg:col-start-3"
                >
                  {item.description}
                </Description>
              </div>
            ))}
          </div>
        </section>

        <section
          className="mt-20 border-t border-border pt-16 lg:mt-28 lg:pt-20"
          aria-labelledby="desktop-hierarchy"
        >
          <SectionIntro
            id="desktop-hierarchy"
            title="Desktop hierarchy"
            description="A wider canvas adds structure and breathing room while the familiar type roles stay readable at operational speed."
          />

          <div className="mt-9 overflow-hidden rounded-card border border-border bg-card lg:mt-12">
            <div className="flex flex-col gap-2 border-b border-border px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7 lg:px-10">
              <Text variant="label">Spice Garden workspace</Text>
              <Text variant="caption" tone="muted" numeric>
                Tuesday · 7:42 pm · Dinner service
              </Text>
            </div>

            <div className="px-5 py-8 sm:px-7 sm:py-10 lg:px-10 lg:py-12">
              <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_16rem] lg:items-end lg:gap-16">
                <div>
                  <Text
                    variant="caption"
                    tone="brand"
                    weight="semibold"
                    className="tracking-[0.12em] uppercase"
                  >
                    Service overview
                  </Text>
                  <Text as="h3" variant="display" balance className="mt-3 max-w-2xl">
                    Keep tonight’s service moving
                  </Text>
                  <Description className="mt-4" measure="readable">
                    Live orders, table requests, and payment issues are grouped by the next action
                    your team needs to take.
                  </Description>
                </div>

                <div className="grid grid-cols-2 gap-x-6 gap-y-2 border-t border-border pt-5 lg:border-t-0 lg:pt-0">
                  <Text variant="caption" tone="muted">
                    Open tables
                  </Text>
                  <Text variant="heading" numeric className="text-right">
                    18
                  </Text>
                  <Text variant="caption" tone="muted">
                    Active orders
                  </Text>
                  <Text variant="heading" numeric className="text-right">
                    7
                  </Text>
                </div>
              </div>

              <div className="mt-10 grid border-t border-border pt-8 md:grid-cols-2 md:gap-10 lg:mt-12 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] lg:gap-16 lg:pt-10">
                <section aria-labelledby="desktop-orders">
                  <Text as="h4" id="desktop-orders" variant="heading">
                    Orders needing attention
                  </Text>
                  <Description className="mt-2" measure="compact">
                    Three accepted orders are waiting for a kitchen update.
                  </Description>
                  <div className="mt-6 flex items-baseline justify-between gap-6 border-t border-border pt-4">
                    <Text weight="medium">Table 12 · Order 1084</Text>
                    <Text as="span" variant="label" tone="warning" numeric className="shrink-0">
                      11 min
                    </Text>
                  </div>
                </section>

                <section
                  aria-labelledby="desktop-dining-room"
                  className="mt-8 border-t border-border pt-8 md:mt-0 md:border-t-0 md:pt-0"
                >
                  <Text as="h4" id="desktop-dining-room" variant="heading">
                    Dining room
                  </Text>
                  <Description className="mt-2" measure="compact">
                    Two tables requested assistance. The oldest request arrived four minutes ago.
                  </Description>
                  <Text variant="caption" tone="muted" numeric className="mt-6">
                    Last synced 24 seconds ago
                  </Text>
                </section>
              </div>
            </div>
          </div>
        </section>

        <footer className="mt-20 flex flex-col gap-2 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between">
          <Description size="caption">
            Shared across customer, staff, and administration experiences.
          </Description>
          <Text variant="caption" tone="muted" numeric>
            Roboto Flex · 12 px minimum · 70ch maximum prose
          </Text>
        </footer>
      </div>
    </main>
  );
}

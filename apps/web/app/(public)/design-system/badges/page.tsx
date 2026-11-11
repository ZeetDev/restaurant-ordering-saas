import Link from "next/link";

import {
  IconAlertCircle,
  IconCheck,
  IconFlame,
  IconInfoCircle,
  IconLeaf,
  IconSalad,
  IconSparkles,
  IconTag,
} from "@tabler/icons-react";
import { Badge } from "@workspace/ui/components/badge";
import { Surface } from "@workspace/ui/components/surface";

import { pageMetadata } from "@/lib/page-metadata";

import { BadgeDisplayVariants } from "@/components/design-system/badge-display-variants";
import { DesignSystemNav } from "@/components/design-system-nav";

const interfaceBadges = [
  { variant: "default", label: "Featured", icon: IconSparkles },
  { variant: "secondary", label: "New", icon: IconTag },
  { variant: "neutral", label: "Draft", icon: IconInfoCircle },
  { variant: "outline", label: "Table 08", icon: IconTag },
  { variant: "ghost", label: "Optional", icon: IconInfoCircle },
  { variant: "destructive", label: "Unavailable", icon: IconAlertCircle },
] as const;

const semanticBadges = [
  { variant: "success", label: "Order accepted", icon: IconCheck },
  { variant: "warning", label: "Preparing", icon: IconAlertCircle },
  { variant: "info", label: "Kitchen update", icon: IconInfoCircle },
] as const;

const menuBadges = [
  { variant: "vegetarian", label: "Vegetarian", icon: IconLeaf },
  { variant: "nonVegetarian", label: "Non-vegetarian", icon: IconSalad },
  { variant: "mild", label: "Mild", icon: IconFlame },
  { variant: "medium", label: "Medium", icon: IconFlame },
  { variant: "hot", label: "Hot", icon: IconFlame },
] as const;

function BadgeGroup({
  items,
}: Readonly<{
  items: ReadonlyArray<{
    variant: React.ComponentProps<typeof Badge>["variant"];
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }>;
}>) {
  return (
    <div className="flex flex-wrap gap-3">
      {items.map(({ variant, label, icon: Icon }) => (
        <Badge key={variant} variant={variant}>
          <Icon aria-hidden="true" />
          {label}
        </Badge>
      ))}
    </div>
  );
}

function SectionHeading({
  children,
  description,
  id,
}: Readonly<{ children: React.ReactNode; description: string; id: string }>) {
  return (
    <div className="max-w-2xl">
      <p className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">Component</p>
      <h2 id={id} className="mt-2 text-title font-bold tracking-tight">
        {children}
      </h2>
      <p className="mt-2 text-sm/6 text-muted-foreground">{description}</p>
    </div>
  );
}

export const metadata = pageMetadata("Badges", "Design system");

export default function BadgesPage() {
  return (
    <main className="min-h-dvh bg-background text-foreground">
      <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16 lg:px-12 lg:py-20">
        <header className="max-w-3xl border-b border-border pb-12">
          <p className="text-sm font-semibold tracking-[0.14em] text-primary uppercase">
            Restaurant ordering
          </p>
          <h1 className="mt-3 text-4xl font-bold tracking-[-0.04em] sm:text-5xl">Badges</h1>
          <p className="mt-4 max-w-2xl text-base/7 text-muted-foreground sm:text-lg/8">
            Compact labels for category, dietary and operational context. Pair every semantic color
            with a clear label and an icon.
          </p>
        </header>

        <DesignSystemNav current="badges" />

        <section className="mt-16" aria-labelledby="badge-interface">
          <SectionHeading
            id="badge-interface"
            description="Use these low-emphasis badges for labels and lightweight metadata. Choose a semantic badge whenever status is the message."
          >
            Interface variants
          </SectionHeading>
          <Surface variant="flat" className="mt-8">
            <BadgeGroup items={interfaceBadges} />
            <div className="mt-6 border-t border-border pt-6">
              <Badge render={<Link href="/design-system/foundations" />} variant="link">
                View foundations
              </Badge>
            </div>
          </Surface>
        </section>

        <section className="mt-20 border-t border-border pt-16" aria-labelledby="badge-display">
          <SectionHeading
            id="badge-display"
            description="Badges can be text-only, use a compact status dot, or include a close button when people can remove the label."
          >
            Display variants
          </SectionHeading>
          <Surface variant="flat" className="mt-8">
            <BadgeDisplayVariants />
          </Surface>
        </section>

        <section className="mt-20 border-t border-border pt-16" aria-labelledby="badge-semantic">
          <SectionHeading
            id="badge-semantic"
            description="Semantic badges communicate live service state. Keep the icon and label together so meaning never relies on color alone."
          >
            Operational status
          </SectionHeading>
          <Surface variant="flat" className="mt-8">
            <BadgeGroup items={semanticBadges} />
          </Surface>
        </section>

        <section className="mt-20 border-t border-border pt-16" aria-labelledby="badge-menu">
          <SectionHeading
            id="badge-menu"
            description="Menu badges make dietary and spice details easy to scan before an item is added to an order."
          >
            Menu metadata
          </SectionHeading>
          <Surface variant="flat" className="mt-8">
            <BadgeGroup items={menuBadges} />
          </Surface>
        </section>

        <section className="mt-20 border-t border-border pt-16" aria-labelledby="badge-size">
          <SectionHeading
            id="badge-size"
            description="Use small badges only in dense supporting UI. Default is the standard choice; large is reserved for prominent menu or order context."
          >
            Sizes
          </SectionHeading>
          <Surface variant="flat" className="mt-8 flex flex-wrap items-center gap-4">
            <Badge size="sm" variant="success">
              <IconCheck aria-hidden="true" /> Ready
            </Badge>
            <Badge variant="success">
              <IconCheck aria-hidden="true" /> Ready
            </Badge>
            <Badge size="lg" variant="success">
              <IconCheck aria-hidden="true" /> Ready to serve
            </Badge>
          </Surface>
        </section>
      </div>
    </main>
  );
}

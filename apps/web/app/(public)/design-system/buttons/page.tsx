import {
  IconArrowRight,
  IconCheck,
  IconDots,
  IconDownload,
  IconPlus,
  IconRefresh,
  IconTrash,
} from "@tabler/icons-react";
import { Button } from "@workspace/ui/components/button";
import type { ReactNode } from "react";

import { pageMetadata } from "@/lib/page-metadata";

import { DesignSystemNav } from "@/components/design-system-nav";

const variants = [
  { name: "Primary", variant: "default", use: "The main action in a view" },
  { name: "Ink", variant: "ink", use: "High-emphasis neutral action" },
  { name: "Tonal", variant: "secondary", use: "Supportive or repeated actions" },
  { name: "Outline", variant: "outline", use: "Secondary actions on surfaces" },
  { name: "Ghost", variant: "ghost", use: "Low-emphasis toolbar actions" },
  { name: "Destructive", variant: "destructive", use: "Removal and irreversible actions" },
  { name: "Link", variant: "link", use: "Inline navigation or disclosure" },
] as const;

function Specimen({ label, children }: { label: string; children: ReactNode }) {
  return (
    <li className="flex min-h-28 flex-col items-start justify-between gap-5 border-t border-border py-5">
      <span className="text-sm text-muted-foreground">{label}</span>
      {children}
    </li>
  );
}

export const metadata = pageMetadata("Buttons", "Design system");

export default function ButtonsPage() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16 lg:px-12 lg:py-20">
        <header className="grid gap-8 border-b border-border pb-12 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
          <div className="max-w-3xl">
            <h1 className="text-4xl font-semibold tracking-[-0.03em] text-balance sm:text-5xl">
              Button system
            </h1>
            <p className="mt-4 max-w-2xl text-base/7 text-muted-foreground sm:text-lg">
              Calm, touch-friendly actions with clear hierarchy for customer ordering and busy
              restaurant operations.
            </p>
          </div>
          <dl className="grid grid-cols-2 gap-x-8 gap-y-2 text-sm tabular-nums">
            <dt className="text-muted-foreground">Source</dt>
            <dd className="font-medium">Penpot-inspired</dd>
            <dt className="text-muted-foreground">Default height</dt>
            <dd className="font-medium">48 px</dd>
            <dt className="text-muted-foreground">Shape</dt>
            <dd className="font-medium">Full pill</dd>
          </dl>
        </header>

        <DesignSystemNav current="buttons" />

        <section className="mt-14" aria-labelledby="button-hierarchy">
          <div className="mb-8 max-w-2xl">
            <h2 id="button-hierarchy" className="text-2xl font-semibold tracking-[-0.02em]">
              Clear action hierarchy
            </h2>
            <p className="mt-3 text-sm/6 text-muted-foreground">
              Use one strong primary action per view. Choose quieter variants as the importance of
              an action decreases.
            </p>
          </div>

          <ul className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
            {variants.map((item) => (
              <li
                key={item.name}
                className="grid min-h-36 grid-cols-[minmax(0,1fr)_auto] items-center gap-5 border-t border-border py-6"
              >
                <div>
                  <h3 className="font-semibold">{item.name}</h3>
                  <p className="mt-1 max-w-48 text-sm/6 text-muted-foreground">{item.use}</p>
                </div>
                <Button variant={item.variant}>
                  {item.variant === "destructive" ? "Remove" : "Continue"}
                </Button>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-16 border-t border-border pt-12" aria-labelledby="button-sizes">
          <div className="grid gap-8 lg:grid-cols-[minmax(0,0.75fr)_minmax(0,1.25fr)] lg:gap-16">
            <div className="max-w-xl">
              <h2 id="button-sizes" className="text-2xl font-semibold tracking-[-0.02em]">
                Five purposeful sizes
              </h2>
              <p className="mt-3 text-sm/6 text-muted-foreground">
                Height, padding, type, and icon scale together in 4 px steps. Medium is the default;
                large is reserved for checkout and primary submit moments.
              </p>
            </div>

            <ul className="space-y-7">
              <li className="grid items-center gap-4 sm:grid-cols-[7rem_1fr_auto]">
                <span className="font-medium">Small</span>
                <Button size="xs">Add note</Button>
                <code className="text-sm text-muted-foreground">40 px</code>
              </li>
              <li className="grid items-center gap-4 sm:grid-cols-[7rem_1fr_auto]">
                <span className="font-medium">Compact</span>
                <Button size="sm">View details</Button>
                <code className="text-sm text-muted-foreground">44 px</code>
              </li>
              <li className="grid items-center gap-4 sm:grid-cols-[7rem_1fr_auto]">
                <span className="font-medium">Medium</span>
                <Button>Accept order</Button>
                <code className="text-sm text-muted-foreground">48 px</code>
              </li>
              <li className="grid items-center gap-4 sm:grid-cols-[7rem_1fr_auto]">
                <span className="font-medium">Comfortable</span>
                <Button size="lg">Save changes</Button>
                <code className="text-sm text-muted-foreground">52 px</code>
              </li>
              <li className="grid items-center gap-4 sm:grid-cols-[7rem_1fr_auto]">
                <span className="font-medium">Large</span>
                <Button size="xl">Place order</Button>
                <code className="text-sm text-muted-foreground">56 px</code>
              </li>
            </ul>
          </div>
        </section>

        <section className="mt-16 border-t border-border pt-12" aria-labelledby="button-states">
          <div className="mb-8 max-w-2xl">
            <h2 id="button-states" className="text-2xl font-semibold tracking-[-0.02em]">
              Interaction states
            </h2>
            <p className="mt-3 text-sm/6 text-muted-foreground">
              Every state remains recognizable without relying on movement alone. Use Tab to try the
              real keyboard focus treatment.
            </p>
          </div>

          <ul className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
            <Specimen label="Default">
              <Button>Continue</Button>
            </Specimen>
            <Specimen label="Hover preview">
              <Button className="bg-restaurant-hover">Continue</Button>
            </Specimen>
            <Specimen label="Focus preview">
              <Button className="ring-2 ring-ring ring-offset-2 ring-offset-background">
                Continue
              </Button>
            </Specimen>
            <Specimen label="Pressed preview">
              <Button className="translate-y-px bg-restaurant-hover">Continue</Button>
            </Specimen>
            <Specimen label="Disabled">
              <Button disabled>Continue</Button>
            </Specimen>
            <Specimen label="Loading">
              <Button isLoading loadingText="Processing">
                Place order
              </Button>
            </Specimen>
          </ul>
        </section>

        <section className="mt-16 border-t border-border pt-12" aria-labelledby="button-icons">
          <div className="grid gap-8 lg:grid-cols-[minmax(0,0.75fr)_minmax(0,1.25fr)] lg:gap-16">
            <div className="max-w-xl">
              <h2 id="button-icons" className="text-2xl font-semibold tracking-[-0.02em]">
                Icons support the label
              </h2>
              <p className="mt-3 text-sm/6 text-muted-foreground">
                Use one icon when it improves recognition. Icon-only controls always need an
                accessible name.
              </p>
            </div>

            <div className="space-y-8">
              <div className="flex flex-wrap items-center gap-3">
                <Button variant="ink">
                  <IconPlus data-icon="inline-start" />
                  Add item
                </Button>
                <Button>
                  Continue
                  <IconArrowRight data-icon="inline-end" />
                </Button>
                <Button variant="outline">
                  <IconDownload data-icon="inline-start" />
                  Export report
                </Button>
                <Button variant="destructive">
                  <IconTrash data-icon="inline-start" />
                  Remove item
                </Button>
              </div>

              <div className="flex flex-wrap items-end gap-5 border-t border-border pt-7">
                <div className="grid justify-items-center gap-2">
                  <Button size="icon-xs" variant="outline" aria-label="Add item">
                    <IconPlus />
                  </Button>
                  <span className="text-xs text-muted-foreground">40 px</span>
                </div>
                <div className="grid justify-items-center gap-2">
                  <Button size="icon-sm" variant="secondary" aria-label="Download order">
                    <IconDownload />
                  </Button>
                  <span className="text-xs text-muted-foreground">44 px</span>
                </div>
                <div className="grid justify-items-center gap-2">
                  <Button size="icon" variant="ink" aria-label="More options">
                    <IconDots />
                  </Button>
                  <span className="text-xs text-muted-foreground">48 px</span>
                </div>
                <div className="grid justify-items-center gap-2">
                  <Button size="icon-lg" variant="outline" aria-label="Refresh orders">
                    <IconRefresh />
                  </Button>
                  <span className="text-xs text-muted-foreground">52 px</span>
                </div>
                <div className="grid justify-items-center gap-2">
                  <Button size="icon-xl" aria-label="Confirm order">
                    <IconCheck />
                  </Button>
                  <span className="text-xs text-muted-foreground">56 px</span>
                </div>
                <div className="grid justify-items-center gap-2">
                  <Button
                    size="icon"
                    variant="secondary"
                    aria-label="Refreshing orders"
                    isLoading
                    loadingText="Refreshing orders"
                  >
                    <IconRefresh />
                  </Button>
                  <span className="text-xs text-muted-foreground">Loading</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section
          className="mt-16 border-y border-border py-10"
          aria-labelledby="button-composition"
        >
          <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_auto]">
            <div className="max-w-2xl">
              <h2 id="button-composition" className="text-xl font-semibold tracking-[-0.02em]">
                Compose by priority, not symmetry
              </h2>
              <p className="mt-2 text-sm/6 text-muted-foreground">
                Keep the decisive action visually strongest. On narrow screens, allow the group to
                wrap while preserving reading order.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button variant="ghost">Cancel</Button>
              <Button variant="outline">Save draft</Button>
              <Button>
                Publish menu
                <IconArrowRight data-icon="inline-end" />
              </Button>
            </div>
          </div>
        </section>

        <footer className="mt-8 flex flex-col gap-2 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>Inspired by the Penpot system, refined for accessibility and production use.</p>
          <p>Prefer action-led labels: “Accept order,” not “Yes.”</p>
        </footer>
      </div>
    </main>
  );
}

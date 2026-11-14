import {
  IconAlertCircle,
  IconBell,
  IconBuildingStore,
  IconCheck,
  IconChecklist,
  IconChevronLeft,
  IconHome,
  IconInfoCircle,
  IconMenu2,
  IconReceipt,
  IconSearch,
  IconToolsKitchen2,
} from "@tabler/icons-react";
import { Button } from "@workspace/ui/components/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@workspace/ui/components/m3e/field";
import { Input } from "@workspace/ui/components/m3e/input";
import { Skeleton } from "@workspace/ui/components/m3e/skeleton";
import { Textarea } from "@workspace/ui/components/m3e/textarea";
import { Notice } from "@workspace/ui/components/notice";
import { StatusBadge } from "@workspace/ui/components/status-badge";
import { Surface } from "@workspace/ui/components/surface";

import { pageMetadata } from "@/lib/page-metadata";

import { DesignSystemNav } from "@/components/design-system-nav";

const typeSamples = [
  { token: "Display", className: "text-display font-bold", sample: "Fresh food, clear choices." },
  { token: "Title", className: "text-title font-bold", sample: "Kitchen queue" },
  { token: "Heading", className: "text-heading font-bold", sample: "Orders in this visit" },
  {
    token: "Body",
    className: "text-body",
    sample: "Every accepted order remains visible to the restaurant team.",
  },
  { token: "Label", className: "text-label font-semibold", sample: "Payment method" },
  { token: "Caption", className: "text-caption", sample: "Updated just now" },
] as const;

const colorSamples = [
  ["Material primary", "var(--restaurant-color-primary)"],
  ["Action ink", "var(--restaurant-color-accent)"],
  ["Background", "var(--restaurant-color-bg)"],
  ["Surface", "var(--restaurant-color-surface)"],
  ["Success", "var(--restaurant-color-success)"],
  ["Warning", "var(--restaurant-color-warning)"],
  ["Error", "var(--restaurant-color-error)"],
  ["Info", "var(--restaurant-color-info)"],
] as const;

function SectionHeading({
  children,
  description,
  id,
}: Readonly<{ children: React.ReactNode; description: string; id: string }>) {
  return (
    <div className="max-w-2xl">
      <p className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">Foundation</p>
      <h2 id={id} className="mt-2 text-title font-bold tracking-tight">
        {children}
      </h2>
      <p className="mt-2 text-sm/6 text-muted-foreground">{description}</p>
    </div>
  );
}

export const metadata = pageMetadata("Foundations", "Design system");

export default function FoundationsPage() {
  return (
    <main className="min-h-dvh bg-background text-foreground">
      <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16 lg:px-12 lg:py-20">
        <header className="grid gap-8 border-b border-border pb-12 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
          <div className="max-w-3xl">
            <p className="text-sm font-semibold tracking-[0.14em] text-primary uppercase">
              Restaurant ordering
            </p>
            <h1 className="mt-3 text-4xl font-bold tracking-[-0.04em] text-balance sm:text-5xl">
              Shared foundations
            </h1>
            <p className="mt-4 max-w-2xl text-base/7 text-muted-foreground sm:text-lg/8">
              Accessible tokens and components shared across customer ordering, live service, and
              restaurant administration.
            </p>
          </div>
          <dl className="grid grid-cols-2 gap-x-8 gap-y-2 text-sm tabular-nums">
            <dt className="text-muted-foreground">Source</dt>
            <dd className="font-semibold">shadcn M3E</dd>
            <dt className="text-muted-foreground">Type family</dt>
            <dd className="font-semibold">Roboto Flex</dd>
            <dt className="text-muted-foreground">Target</dt>
            <dd className="font-semibold">WCAG 2.2 AA</dd>
          </dl>
        </header>

        <DesignSystemNav current="foundations" />

        <section className="mt-16" aria-labelledby="foundation-color">
          <SectionHeading
            id="foundation-color"
            description="Material color roles support identity and primary actions. Semantic colors always appear with a label or icon."
          >
            Color roles
          </SectionHeading>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {colorSamples.map(([name, value]) => (
              <li key={name} className="border-t border-border pt-4">
                <div
                  aria-hidden="true"
                  className="h-20 rounded-control border border-foreground/5"
                  style={{ backgroundColor: value }}
                />
                <p className="mt-3 text-sm font-semibold">{name}</p>
                <code className="mt-1 block text-xs text-muted-foreground">{value}</code>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-20 border-t border-border pt-16" aria-labelledby="foundation-type">
          <SectionHeading
            id="foundation-type"
            description="One family carries the whole product. Captions remain at 12 pixels or larger, including dense staff views."
          >
            Typography
          </SectionHeading>
          <div className="mt-8 divide-y divide-border border-y border-border">
            {typeSamples.map((item) => (
              <div
                key={item.token}
                className="grid gap-3 py-6 sm:grid-cols-[8rem_minmax(0,1fr)] sm:items-baseline"
              >
                <p className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
                  {item.token}
                </p>
                <p className={item.className}>{item.sample}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-20 border-t border-border pt-16" aria-labelledby="foundation-form">
          <SectionHeading
            id="foundation-form"
            description="Labels stay visible, error messages are linked to their fields, and every control is at least 44 pixels tall."
          >
            Fields and actions
          </SectionHeading>
          <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,0.72fr)] lg:items-start">
            <Surface variant="flat" className="grid gap-6">
              <Field>
                <FieldLabel htmlFor="foundation-email">Work email</FieldLabel>
                <Input
                  id="foundation-email"
                  type="email"
                  placeholder="you@restaurant.com"
                  aria-describedby="foundation-email-description"
                />
                <FieldDescription id="foundation-email-description">
                  Use the address linked to your restaurant workspace.
                </FieldDescription>
              </Field>
              <Field>
                <FieldLabel htmlFor="foundation-note">Visit note</FieldLabel>
                <Textarea id="foundation-note" placeholder="Add a useful note for the team." />
              </Field>
              <Field>
                <FieldLabel htmlFor="foundation-error">Required field</FieldLabel>
                <Input
                  id="foundation-error"
                  aria-invalid="true"
                  aria-describedby="foundation-error-message"
                  defaultValue="Incomplete value"
                />
                <FieldError id="foundation-error-message">
                  Check this value and try again.
                </FieldError>
              </Field>
              <div className="flex flex-wrap gap-3 border-t border-border pt-6">
                <Button variant="ghost">Cancel</Button>
                <Button variant="outline">Save draft</Button>
                <Button>Save changes</Button>
              </div>
            </Surface>

            <div className="grid gap-5">
              <p className="text-sm font-semibold">Button hierarchy</p>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
                <Button>Accept order</Button>
                <Button variant="ink">Continue securely</Button>
                <Button variant="secondary">View table bill</Button>
                <Button variant="outline">Request service</Button>
                <Button variant="destructive">Remove item</Button>
                <Button disabled>Unavailable</Button>
              </div>
            </div>
          </div>
        </section>

        <section className="mt-20 border-t border-border pt-16" aria-labelledby="foundation-status">
          <SectionHeading
            id="foundation-status"
            description="Operational state is readable without relying on color. Notices use a full tinted surface instead of decorative stripes."
          >
            Status and feedback
          </SectionHeading>
          <div className="mt-8 flex flex-wrap gap-3">
            <StatusBadge tone="info">New</StatusBadge>
            <StatusBadge tone="warning">Preparing</StatusBadge>
            <StatusBadge tone="success" icon={<IconCheck className="size-3.5" />}>
              Ready
            </StatusBadge>
            <StatusBadge>Served</StatusBadge>
            <StatusBadge tone="error" icon={<IconAlertCircle className="size-3.5" />}>
              Needs attention
            </StatusBadge>
          </div>
          <div className="mt-8 grid gap-4 lg:grid-cols-3">
            <Notice
              tone="success"
              title="Everything looks good"
              icon={<IconCheck className="size-4" />}
            >
              The kitchen is connected and receiving live orders.
            </Notice>
            <Notice
              tone="warning"
              title="Attention needed"
              icon={<IconAlertCircle className="size-4" />}
            >
              Two orders are waiting longer than expected.
            </Notice>
            <Notice
              tone="info"
              title="Helpful information"
              icon={<IconInfoCircle className="size-4" />}
            >
              Only accepted orders join the customer&apos;s table bill.
            </Notice>
          </div>
        </section>

        <section className="mt-20 border-t border-border pt-16" aria-labelledby="foundation-shells">
          <SectionHeading
            id="foundation-shells"
            description="The customer shell prioritizes touch and food. The staff shell keeps live work anchored beside persistent role navigation."
          >
            Responsive shell anatomy
          </SectionHeading>
          <div className="mt-8 grid gap-8 xl:grid-cols-[23rem_minmax(0,1fr)]">
            <div className="mx-auto w-full max-w-92 overflow-hidden rounded-hero border border-border bg-background shadow-[0_20px_60px_color-mix(in_srgb,var(--foreground)_10%,transparent)]">
              <div className="flex h-20 items-center justify-between px-5">
                <Button size="icon-sm" variant="outline" aria-label="Go back">
                  <IconChevronLeft />
                </Button>
                <p className="font-bold">Menu</p>
                <StatusBadge tone="brand">Table 07</StatusBadge>
              </div>
              <div className="space-y-5 px-5 pt-4 pb-7">
                <div className="relative">
                  <IconSearch className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input aria-label="Search dishes" className="pl-11" placeholder="Search dishes" />
                </div>
                <Surface variant="flat" className="flex items-center gap-4">
                  <div className="size-16 rounded-control bg-restaurant-soft" />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">Manchow Soup</p>
                    <p className="mt-1 text-xs text-muted-foreground">Crispy noodles · Spicy</p>
                    <p className="mt-2 font-semibold tabular-nums">₹160</p>
                  </div>
                  <Button size="sm" variant="ink">
                    Add
                  </Button>
                </Surface>
              </div>
              <nav aria-label="Example customer navigation" className="p-5 pt-0">
                <div className="grid grid-cols-4 rounded-full bg-(--restaurant-color-brand) p-1.5 text-primary-foreground">
                  {[IconHome, IconToolsKitchen2, IconReceipt, IconBell].map((Icon, index) => (
                    <span
                      key={index}
                      className="grid min-h-11 place-items-center rounded-full first:bg-card first:text-foreground"
                    >
                      <Icon className="size-5" />
                    </span>
                  ))}
                </div>
              </nav>
            </div>

            <div className="overflow-hidden rounded-card border border-border bg-card shadow-[0_20px_60px_color-mix(in_srgb,var(--foreground)_8%,transparent)]">
              <div className="grid min-h-120 sm:grid-cols-[13rem_minmax(0,1fr)]">
                <aside className="hidden bg-sidebar p-5 text-sidebar-foreground sm:flex sm:flex-col">
                  <div className="flex items-center gap-3">
                    <span className="grid size-10 place-items-center rounded-full bg-(--restaurant-color-brand) text-xs font-bold">
                      SG
                    </span>
                    <div>
                      <p className="font-semibold">Spice Garden</p>
                      <p className="text-xs text-sidebar-foreground/65">Kitchen workspace</p>
                    </div>
                  </div>
                  <p className="mt-10 text-xs font-semibold tracking-[0.12em] text-sidebar-foreground/55 uppercase">
                    Operations
                  </p>
                  <div className="mt-3 grid gap-2 text-sm">
                    <span className="flex min-h-11 items-center gap-3 rounded-control bg-sidebar-accent px-3 font-semibold">
                      <IconChecklist className="size-4" /> Order queue
                    </span>
                    <span className="flex min-h-11 items-center gap-3 px-3 text-sidebar-foreground/75">
                      <IconMenu2 className="size-4" /> Menu availability
                    </span>
                  </div>
                  <div className="mt-auto flex items-center gap-3 border-t border-sidebar-border pt-5">
                    <IconBuildingStore className="size-4" />
                    <span className="text-sm">Kitchen A</span>
                  </div>
                </aside>
                <div className="min-w-0">
                  <header className="flex min-h-20 items-center justify-between border-b border-border px-5 sm:px-6">
                    <div>
                      <p className="text-heading font-bold">Kitchen queue</p>
                      <p className="text-xs text-muted-foreground">Live orders by next action</p>
                    </div>
                    <StatusBadge tone="success">Live</StatusBadge>
                  </header>
                  <div className="grid gap-4 p-5 sm:p-6">
                    <div className="grid grid-cols-3 gap-3">
                      {[
                        ["New", "3"],
                        ["Preparing", "4"],
                        ["Ready", "2"],
                      ].map(([label, value]) => (
                        <Surface key={label} variant="flat" padding="sm">
                          <p className="text-xs text-muted-foreground">{label}</p>
                          <p className="mt-1 text-title font-bold tabular-nums">{value}</p>
                        </Surface>
                      ))}
                    </div>
                    <Surface variant="flat">
                      <div className="flex items-center justify-between gap-4">
                        <div>
                          <StatusBadge tone="warning">Preparing</StatusBadge>
                          <p className="mt-3 font-bold">Table 03</p>
                          <p className="mt-1 text-xs text-muted-foreground">2 items · 6 min</p>
                        </div>
                        <Button variant="ink">Mark ready</Button>
                      </div>
                    </Surface>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section
          className="mt-20 border-t border-border pt-16"
          aria-labelledby="foundation-loading"
        >
          <SectionHeading
            id="foundation-loading"
            description="Skeletons preserve the shape of incoming content so live work does not jump when data arrives."
          >
            Loading state
          </SectionHeading>
          <Surface variant="flat" className="mt-8 max-w-2xl">
            <div className="flex items-center gap-4">
              <Skeleton className="size-12 rounded-full" />
              <div className="flex-1 space-y-3">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-3 w-64 max-w-full" />
              </div>
            </div>
            <div className="mt-6 grid grid-cols-3 gap-3">
              <Skeleton className="h-20" />
              <Skeleton className="h-20" />
              <Skeleton className="h-20" />
            </div>
          </Surface>
        </section>

        <footer className="mt-20 flex flex-col gap-2 border-t border-border pt-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>Shared by customer, staff, and administration experiences.</p>
          <p>Minimum touch target: 44 px · Minimum caption: 12 px</p>
        </footer>
      </div>
    </main>
  );
}

import { IconCheck, IconChefHat, IconClipboardList } from "@tabler/icons-react";
import { StatusBadge } from "@workspace/ui/components/status-badge";
import { Tabs, TabsList, TabsTrigger } from "@workspace/ui/components/tabs";
import type { ReactNode } from "react";

import { pageMetadata } from "@/lib/page-metadata";

import { AnimatedTabsContent as TabsContent } from "@/components/design-system/animated-tabs-content";
import { DesignSystemNav } from "@/components/design-system-nav";

import { orderTabExamples, tabSizeExamples } from "@/data/static/design-system-tabs";

const tabIcons = { new: IconClipboardList, preparing: IconChefHat, served: IconCheck };

function OrderPanels() {
  return orderTabExamples.map((tab) => (
    <TabsContent key={tab.value} value={tab.value}>
      <h3 className="text-heading font-bold">{tab.heading}</h3>
      <p className="mt-2 max-w-xl text-body text-muted-foreground">{tab.description}</p>
      <ul className="mt-6 divide-y divide-border">
        {tab.rows.map((row) => (
          <li key={row.table} className="flex flex-wrap items-center justify-between gap-4 py-4">
            <div>
              <p className="text-label font-semibold tabular-nums">{row.table}</p>
              <p className="mt-1 text-body text-muted-foreground">{row.detail}</p>
            </div>
            <StatusBadge tone={tab.value === "served" ? "success" : "neutral"}>
              {row.status}
            </StatusBadge>
          </li>
        ))}
      </ul>
    </TabsContent>
  ));
}

function OrderTabs({
  variant = "default",
  icons = false,
}: {
  variant?: "default" | "line";
  icons?: boolean;
}) {
  return (
    <Tabs defaultValue="new">
      <TabsList variant={variant} aria-label="Sample order status">
        {orderTabExamples.map((tab) => {
          const Icon = tabIcons[tab.value];
          return (
            <TabsTrigger key={tab.value} value={tab.value}>
              {icons ? <Icon aria-hidden="true" /> : null}
              {tab.label}
              <span className="grid min-w-5 place-items-center rounded-full bg-current/10 px-1 text-caption tabular-nums">
                {tab.rows.length}
              </span>
            </TabsTrigger>
          );
        })}
      </TabsList>
      <OrderPanels />
    </Tabs>
  );
}

function Example({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0">
      <h3 className="text-heading font-semibold">{title}</h3>
      <p className="mt-2 max-w-xl text-body text-muted-foreground">{description}</p>
      <div className="mt-6 rounded-card border border-border bg-card p-5 sm:p-8">{children}</div>
    </div>
  );
}

export const metadata = pageMetadata("Tabs", "Design system");

export default function TabsPage() {
  return (
    <main className="min-h-dvh bg-background text-foreground">
      <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16 lg:px-12 lg:py-20">
        <header className="grid gap-8 border-b border-border pb-12 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
          <div className="max-w-3xl">
            <h1 className="text-4xl font-semibold tracking-[-0.03em] text-balance sm:text-5xl">
              Tab system
            </h1>
            <p className="mt-4 max-w-2xl text-base/7 text-muted-foreground sm:text-lg">
              Clear ways to switch context. Fully rounded controls, quiet surfaces, and one
              unmistakable selection.
            </p>
          </div>
          <dl className="grid grid-cols-2 gap-x-8 gap-y-2 text-sm">
            <dt className="text-muted-foreground">Shape</dt>
            <dd className="font-medium">Full pill</dd>
            <dt className="text-muted-foreground">Touch target</dt>
            <dd className="font-medium tabular-nums">48 px</dd>
            <dt className="text-muted-foreground">Examples</dt>
            <dd className="font-medium">Sample data</dd>
          </dl>
        </header>

        <DesignSystemNav current="tabs" />

        <section className="mt-14" aria-labelledby="tab-variants">
          <h2 id="tab-variants" className="text-2xl font-semibold tracking-[-0.02em]">
            Two levels of emphasis
          </h2>
          <p className="mt-3 max-w-2xl text-sm/6 text-muted-foreground">
            Use a filled group for a focused switch. Choose an underline when the content should
            lead.
          </p>
          <div className="mt-8 grid gap-10 xl:grid-cols-2">
            <Example
              title="Pill group"
              description="A soft track and a filled selection keep related views together."
            >
              <OrderTabs />
            </Example>
            <Example
              title="Underlined"
              description="An open surface with a precise active indicator. The controls stay fully rounded."
            >
              <OrderTabs variant="line" />
            </Example>
          </div>
        </section>

        <section className="mt-16 border-t border-border pt-12" aria-labelledby="tab-sizes">
          <h2 id="tab-sizes" className="text-2xl font-semibold tracking-[-0.02em]">
            Five shared sizes
          </h2>
          <p className="mt-3 max-w-2xl text-sm/6 text-muted-foreground">
            One height scale for tabs, buttons, fields, and future controls. Set the size on the
            list; every tab inherits it. Heights below describe each trigger, excluding track
            padding.
          </p>
          <ul className="mt-8 divide-y divide-border">
            {tabSizeExamples.map((item) => (
              <li key={item.size} className="grid gap-6 py-8 lg:grid-cols-[12rem_minmax(0,1fr)]">
                <div>
                  <h3 className="text-heading font-semibold">{item.label}</h3>
                  <p className="mt-1 text-caption text-muted-foreground tabular-nums">
                    {item.height} px
                  </p>
                  <code className="mt-2 block text-caption text-muted-foreground">
                    {item.token}
                  </code>
                </div>
                <div className="grid min-w-0 gap-6 sm:grid-cols-2">
                  {(["default", "line"] as const).map((variant) => (
                    <Tabs key={variant} defaultValue="new">
                      <TabsList
                        size={item.size}
                        variant={variant}
                        aria-label={`${item.label} ${variant === "line" ? "underlined" : "pill"} tabs`}
                      >
                        <TabsTrigger value="new">New</TabsTrigger>
                        <TabsTrigger value="preparing">Preparing</TabsTrigger>
                      </TabsList>
                      <TabsContent value="new">
                        <p className="text-caption text-muted-foreground">New orders selected.</p>
                      </TabsContent>
                      <TabsContent value="preparing">
                        <p className="text-caption text-muted-foreground">
                          Preparing orders selected.
                        </p>
                      </TabsContent>
                    </Tabs>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-16 border-t border-border pt-12" aria-labelledby="tab-details">
          <h2 id="tab-details" className="text-2xl font-semibold tracking-[-0.02em]">
            Useful detail, calm by default
          </h2>
          <div className="mt-8 grid gap-10 xl:grid-cols-2">
            <Example
              title="Icons and counts"
              description="Icons help recognition. Counts stay compact and use tabular numerals."
            >
              <OrderTabs icons />
            </Example>
            <Example
              title="Disabled and focused"
              description="Unavailable views keep a readable label. Tab through the controls to see the focus ring."
            >
              <Tabs defaultValue="overview">
                <TabsList aria-label="Tab interaction states">
                  <TabsTrigger value="overview">Overview</TabsTrigger>
                  <TabsTrigger value="details" className="ring-2 ring-ring ring-inset">
                    Details
                  </TabsTrigger>
                  <TabsTrigger
                    value="reports"
                    disabled
                    title="Reports are unavailable in this example"
                  >
                    Reports
                  </TabsTrigger>
                </TabsList>
                <TabsContent value="overview">
                  <h3 className="text-heading font-bold">A visible place to start</h3>
                  <p className="mt-2 text-body text-muted-foreground">
                    Selected, unselected, focus-preview, and disabled states share one shape and
                    spacing rhythm.
                  </p>
                </TabsContent>
                <TabsContent value="details">
                  <h3 className="text-heading font-bold">Details in focus</h3>
                  <p className="mt-2 text-body text-muted-foreground">
                    The ring shown on Details is a focus preview. Real keyboard focus follows the
                    active control.
                  </p>
                </TabsContent>
              </Tabs>
            </Example>
          </div>
        </section>

        <section className="mt-16 border-t border-border pt-12" aria-labelledby="tab-vertical">
          <div className="grid gap-8 lg:grid-cols-[minmax(0,0.75fr)_minmax(0,1.25fr)] lg:gap-16">
            <div>
              <h2 id="tab-vertical" className="text-2xl font-semibold tracking-[-0.02em]">
                A vertical option
              </h2>
              <p className="mt-3 max-w-xl text-sm/6 text-muted-foreground">
                Use a short vertical group when the surrounding layout has room. Arrow keys follow
                its orientation.
              </p>
            </div>
            <div className="min-w-0 rounded-card border border-border bg-card p-5 sm:p-8">
              <Tabs orientation="vertical" defaultValue="profile">
                <TabsList aria-label="Sample restaurant settings">
                  <TabsTrigger value="profile">Profile</TabsTrigger>
                  <TabsTrigger value="service">Service</TabsTrigger>
                  <TabsTrigger value="team">Team</TabsTrigger>
                </TabsList>
                <TabsContent value="profile">
                  <h3 className="text-heading font-bold">Restaurant profile</h3>
                  <p className="mt-2 text-body text-muted-foreground">
                    Name, address, and contact details in one place.
                  </p>
                </TabsContent>
                <TabsContent value="service">
                  <h3 className="text-heading font-bold">Service preferences</h3>
                  <p className="mt-2 text-body text-muted-foreground">
                    Organize dine-in availability and table service.
                  </p>
                </TabsContent>
                <TabsContent value="team">
                  <h3 className="text-heading font-bold">Your team</h3>
                  <p className="mt-2 text-body text-muted-foreground">
                    Keep staff roles and responsibilities clear.
                  </p>
                </TabsContent>
              </Tabs>
            </div>
          </div>
        </section>

        <footer className="mt-12 border-t border-border pt-8 text-sm/6 text-muted-foreground">
          Arrow keys move between tabs. Home and End reach the first and last tab. Keep labels
          short; long groups scroll within their own track.
        </footer>
      </div>
    </main>
  );
}

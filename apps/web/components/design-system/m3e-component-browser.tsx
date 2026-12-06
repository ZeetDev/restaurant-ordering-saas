"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { hapticFeedback } from "@workspace/ui/behavior/haptics";
import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/m3e/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@workspace/ui/components/m3e/tabs";
import { Typography } from "@workspace/ui/components/m3e/typography";

import {
  componentCatalog,
  componentFamilies,
  componentHref,
} from "@/data/static/design-system-catalog";
import { m3eComponents } from "@/data/static/m3e-components";

import { M3eActionSpecimens } from "./m3e-action-specimens";
import { SpecimenScope } from "./m3e-control-specimen";
import { M3eFieldSpecimens, M3eSearchSpecimens } from "./m3e-entry-specimens";
import { M3eFeedbackSpecimens } from "./m3e-feedback-specimens";
import { M3eNavigationSpecimens } from "./m3e-navigation-specimens";
import { M3eShowcase } from "./m3e-showcase";

export function M3eComponentBrowser({ component }: { component: string }) {
  const router = useRouter();
  const entry = componentCatalog.find(({ id }) => id === component)!;
  const siblings = componentCatalog.filter(({ family }) => family === entry.family);
  return (
    <Tabs
      className="min-w-0"
      value={entry.family}
      onValueChange={(value) => {
        const first = componentCatalog.find(({ family }) => family === value);
        if (!first || first.family === entry.family) return;
        hapticFeedback("selection");
        router.push(componentHref(first.id));
      }}
    >
      <div className="min-w-0 scrollbar-thin overflow-x-auto">
        <TabsList aria-label="Component families" variant="segmented" activateOnFocus={false}>
          {componentFamilies.map(({ id, label, icon }) => (
            <TabsTrigger key={id} value={id}>
              <Icon name={icon} />
              {label}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>
      <TabsContent value={entry.family} className="min-w-0">
        <div className="grid min-w-0 gap-6 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-8">
          <aside className="min-w-0 lg:sticky lg:top-6 lg:self-start">
            <Typography variant="S3" tone="muted" className="mb-3 hidden lg:block">
              {componentFamilies.find(({ id }) => id === entry.family)!.label}
            </Typography>
            <div className="lg:hidden">
              <Select
                items={siblings.map(({ id, label }) => ({ value: id, label }))}
                value={entry.id}
                onValueChange={(value) => {
                  if (!value || value === entry.id) return;
                  hapticFeedback("selection");
                  router.push(componentHref(value), { scroll: false });
                }}
              >
                <SelectTrigger
                  aria-label="Browse components"
                  label="Component"
                  leadingIcon={<Icon name="widgets" />}
                >
                  <SelectValue placeholder="Choose a component" />
                </SelectTrigger>
                <SelectContent>
                  {siblings.map(({ id, label }) => (
                    <SelectItem key={id} value={id}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <nav
              aria-label="Components"
              className="hidden gap-2 pb-2 lg:flex lg:flex-col lg:items-start"
            >
              {siblings.map(({ id, label }) => (
                <Button
                  key={id}
                  variant={id === entry.id ? "tonal" : "text"}
                  aria-current={id === entry.id ? "page" : undefined}
                  render={<Link href={componentHref(id)} scroll={false} />}
                  nativeButton={false}
                  onClick={() => {
                    if (id !== entry.id) hapticFeedback("selection");
                  }}
                >
                  {label}
                </Button>
              ))}
            </nav>
          </aside>
          <section key={entry.id} aria-labelledby="component-heading" className="min-w-0">
            <header className="mb-6 grid gap-2 border-b border-outline-variant pb-5">
              <Typography as="h2" variant="H2" id="component-heading">
                {entry.label}
              </Typography>
              <Typography variant="B2" tone="muted">
                {entry.description}
              </Typography>
              {entry.family !== "resources" && (
                <Typography variant="Caption" tone="muted">
                  {entry.id === "textareas"
                    ? "Resizable fields with comfortable vertical padding."
                    : "xs 32 px · sm 40 px · md/default 48 px · lg 56 px."}{" "}
                  Dimensions are measured from the rendered controls.
                </Typography>
              )}
            </header>
            <SpecimenScope value={entry}>
              <div className="grid min-w-0 gap-8">
                {entry.family === "actions" && (
                  <M3eActionSpecimens
                    showAppearance={entry.id === "buttons" || entry.id === "icon-buttons"}
                  />
                )}
                {entry.family === "fields" && <M3eFieldSpecimens />}
                {entry.family === "search" && <M3eSearchSpecimens />}
                {entry.family === "navigation" && <M3eNavigationSpecimens />}
                {entry.family === "feedback" && <M3eFeedbackSpecimens />}
                {entry.section && <M3eShowcase />}
                {entry.id === "library" && (
                  <ul className="grid gap-x-6 gap-y-3 sm:grid-cols-2 xl:grid-cols-3">
                    {m3eComponents.map((name) => (
                      <li key={name} className="border-b border-outline-variant py-3">
                        <Typography as="code" variant="Code">
                          @m3e/{name}
                        </Typography>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </SpecimenScope>
          </section>
        </div>
      </TabsContent>
    </Tabs>
  );
}

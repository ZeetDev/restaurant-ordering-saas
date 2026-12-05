"use client";

import { useSyncExternalStore } from "react";
/* import Image from "next/image"; */
import Link from "next/link";

import { useHaptics } from "@workspace/ui/behavior/haptics";
/* import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@workspace/ui/components/m3e/accordion"; */
import { Badge } from "@workspace/ui/components/m3e/badge";
import { Button } from "@workspace/ui/components/m3e/button";
/* import { Card, CardHeader } from "@workspace/ui/components/m3e/card"; */
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Typography } from "@workspace/ui/components/m3e/typography";

/* import { publicFaqs, publicPanels, publicSetupSteps } from "@/data/static/public-site"; */
import { PageContainer } from "@/components/layout/page-container";
/* import { Shape, type ShapeName } from "@workspace/ui/components/m3e/shape"; */
/* import { Tabs, TabsContent, TabsList, TabsTrigger } from "@workspace/ui/components/m3e/tabs"; */
/* import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@workspace/ui/components/m3e/tooltip"; */
/* import { useTheme } from "next-themes"; */
/* import { previewMode } from "@/lib/deployment-mode"; */
import { TextLoop } from "@/components/motion-primitives/text-loop";

import { ProductBrand } from "./product-brand";
import { ServiceExample } from "./service-example";

const heroLoopWords = ["rest.", "kitchen.", "floor.", "bill.", "tables."] as const;

/* const panelShapes: Record<string, ShapeName> = {
  customer: "flower",
  admin: "gem",
  kitchen: "bun",
  floor: "8-leaf-clover",
  cashier: "soft-burst",
};

const panelShapeClass: Record<string, string> = {
  customer: "size-full bg-primary-container group-data-active/feature-tab:bg-primary",
  admin: "size-full bg-secondary-container group-data-active/feature-tab:bg-primary",
  kitchen: "size-full bg-tertiary-container group-data-active/feature-tab:bg-primary",
  floor: "size-full bg-primary-fixed group-data-active/feature-tab:bg-primary",
  cashier: "size-full bg-tertiary-fixed group-data-active/feature-tab:bg-primary",
};

const panelFeatureSpan = {
  4: "lg:col-span-4",
  5: "lg:col-span-5",
  6: "lg:col-span-6",
  7: "lg:col-span-7",
  12: "lg:col-span-12",
} as const;

*/

function subscribeReducedMotion(onChange: () => void) {
  const media = window.matchMedia("(prefers-reduced-motion: reduce)");
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

function getReducedMotionSnapshot() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function getReducedMotionServerSnapshot() {
  return false;
}

export function PublicHome({ workspaceHref }: { workspaceHref?: string }) {
  const haptics = useHaptics();
  const workspaceLabel = "Open workspace";
  // const { resolvedTheme, setTheme } = useTheme();
  const prefersReducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot,
  );

  return (
    <div className="min-h-dvh overflow-x-clip bg-surface text-on-surface selection:bg-primary-container selection:text-on-primary-container">
      <Typography
        as="a"
        variant="S3"
        tone="default"
        href="#main-content"
        className="sr-only fixed top-3 left-3 z-50 rounded-full bg-primary px-5 py-3 text-on-primary focus-ring focus:not-sr-only"
      >
        Skip to content
      </Typography>
      <div className="flex min-h-svh flex-col">
        <PageContainer
          as="header"
          className="flex shrink-0 flex-wrap items-center justify-between gap-3 py-5"
        >
          <ProductBrand />
          {/* Navigation to hidden sections.
          <nav
            aria-label="Main navigation"
            className="order-last w-full md:order-0 md:ml-auto md:w-auto"
          >
            <div className="flex flex-wrap items-center justify-center md:justify-end">
              <Link
                href="#features"
                className="inline-flex min-h-10 items-center rounded-full px-3 text-label-large text-on-surface-variant underline-offset-4 focus-ring outline-none hover:text-primary"
              >
                Features
              </Link>
              <TooltipProvider delay={200}>
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <Link
                        href="#pricing"
                        className="inline-flex min-h-10 items-center rounded-full px-3 text-label-large text-on-surface-variant underline-offset-4 focus-ring outline-none hover:text-primary"
                      />
                    }
                  >
                    Pricing
                  </TooltipTrigger>
                  <TooltipContent side="bottom">One month free trial</TooltipContent>
                </Tooltip>
              </TooltipProvider>
              <Link
                href="#questions"
                className="inline-flex min-h-10 items-center rounded-full px-3 text-label-large text-on-surface-variant underline-offset-4 focus-ring outline-none hover:text-primary"
              >
                FAQs
              </Link>
            </div>
          </nav>
          */}
          <Button
            nativeButton={false}
            render={<Link href={workspaceHref ?? "/sign-in"} />}
            variant="filled"
            onClick={() => haptics.feedback("tap")}
          >
            {workspaceHref ? "Workspace" : "Sign in"}
          </Button>
        </PageContainer>

        <main
          id="main-content"
          tabIndex={-1}
          aria-labelledby="hero-title"
          className="flex flex-1 flex-col items-center justify-center gap-8 pt-6 pb-8 sm:gap-10 sm:pt-10 sm:pb-12"
        >
          <PageContainer size="md" className="text-center">
            <div className="mb-4 flex justify-center">
              <Badge variant="secondary" className="gap-1.5 pr-3 pl-2">
                <Icon name="qr_code_2" size={16} aria-hidden="true" />
                QR ordering for food businesses
              </Badge>
            </div>
            <Typography as="h1" id="hero-title" variant="Display" className="text-balance">
              You make the food.
              <br />
              <span className="text-primary" aria-hidden="true">
                We connect the{" "}
                {prefersReducedMotion ? (
                  <span>rest.</span>
                ) : (
                  <TextLoop
                    className="align-bottom text-primary"
                    interval={2.4}
                    transition={{
                      type: "spring",
                      stiffness: 900,
                      damping: 80,
                      mass: 0.2,
                    }}
                    variants={{
                      initial: { y: 14, opacity: 0, filter: "blur(4px)" },
                      animate: { y: 0, opacity: 1, filter: "blur(0px)" },
                      exit: { y: -14, opacity: 0, filter: "blur(4px)" },
                    }}
                  >
                    {heroLoopWords.map((word) => (
                      <span key={word}>{word}</span>
                    ))}
                  </TextLoop>
                )}
              </span>
              <Typography as="span" variant="Display" className="sr-only">
                We connect the rest.
              </Typography>
            </Typography>
            <Typography tone="muted" className="mx-auto mt-3 max-w-xl text-pretty">
              QR table ordering, kitchen tickets, and billing in one workspace for your café,
              restaurant, or food stall.
            </Typography>
            <div className="mx-auto mt-7 grid w-full max-w-md grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-5">
              <Button
                nativeButton={false}
                render={<Link href={workspaceHref ?? "/sign-up"} />}
                size="md"
                variant="filled"
                className="w-full min-w-0"
                onClick={() => haptics.feedback("tap")}
              >
                {workspaceHref ? workspaceLabel : "Create account"}
              </Button>
              <Button
                nativeButton={false}
                render={<Link href="#setup" />}
                size="md"
                variant="outlined"
                className="w-full min-w-0"
                onClick={() => haptics.feedback("tap")}
              >
                <Icon
                  name="arrow_downward"
                  aria-hidden="true"
                  className="transition-transform motion-spatial-fast motion-safe:group-hover/button:scale-110 motion-safe:group-focus-visible/button:scale-110 motion-safe:group-active/button:scale-95"
                />
                See how it works
              </Button>
            </div>
          </PageContainer>

          <PageContainer
            as="section"
            id="setup"
            aria-labelledby="setup-heading"
            tabIndex={-1}
            className="shrink-0 scroll-mt-4"
          >
            <Typography as="h2" variant="S1" id="setup-heading" className="mb-4">
              How it works
            </Typography>
            <ServiceExample
              accountAction={{
                href: workspaceHref ?? "/sign-up",
                label: workspaceHref ? workspaceLabel : "Create account",
                signedIn: !!workspaceHref,
              }}
            />
          </PageContainer>
        </main>
      </div>

      {/* Additional landing sections and footer temporarily hidden.
      <main id="main-content" tabIndex={-1}>
        <section
          id="features"
          aria-labelledby="features-title"
          className="scroll-mt-8 bg-surface-container-low"
        >
          <div className="mx-auto max-w-6xl px-5 py-12 sm:px-8 lg:py-20">
          <div className="mx-auto max-w-2xl text-center">
            <Badge variant="secondary" className="gap-1.5 pr-3 pl-2">
              <Icon name="grid_view" size={16} aria-hidden="true" />
              Features
            </Badge>
            <h2 id="features-title" className="mt-4 text-headline-large-emphasized text-balance">
              A screen for every part of service.
            </h2>
            <p className="mt-4 text-body-large text-on-surface-variant">
              Guests order from the customer screen. Admin, kitchen, floor staff and cashier each
              work from their own panel. Open one to see what’s on it.
            </p>
          </div>
          <Tabs
            defaultValue={publicPanels[0].id}
            className="mt-8"
            onValueChange={() => haptics.feedback("selection")}
          >
            <div className="-mx-5 overflow-x-auto px-5 sm:mx-0 sm:px-0">
              <TabsList
                aria-label="Product screens"
                variant="primary"
                className="h-auto w-max min-w-full justify-center gap-2 border-0 bg-transparent p-0 group-data-horizontal/tabs:h-auto group-data-horizontal/tabs:border-b-0 **:data-[slot=tabs-indicator]:hidden sm:w-full sm:gap-6"
              >
                {publicPanels.map((panel) => (
                  <TabsTrigger
                    key={panel.id}
                    value={panel.id}
                    className="group/feature-tab size-auto flex-none flex-col gap-3 overflow-visible bg-transparent p-1 text-label-large text-on-surface group-data-horizontal/tabs:my-0 group-data-horizontal/tabs:h-auto group-data-horizontal/tabs:flex-none data-active:bg-transparent"
                  >
                    <span className="relative grid size-32 place-items-center sm:size-40">
                      <Shape
                        name={panelShapes[panel.id] ?? "flower"}
                        className={
                          panelShapeClass[panel.id] ??
                          "size-full bg-primary-container group-data-active/feature-tab:bg-primary"
                        }
                      />
                      <Image
                        src={panel.image}
                        alt=""
                        width={240}
                        height={240}
                        className="pointer-events-none absolute size-[92%] object-contain"
                      />
                    </span>
                    {panel.label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </div>
            {publicPanels.map((panel) => (
              <TabsContent key={panel.id} value={panel.id}>
                <p className="mt-6 max-w-2xl text-body-large text-on-surface-variant">
                  {panel.summary}
                </p>
                <ul className="mt-6 grid gap-4 lg:grid-cols-12">
                  {panel.features.map((feature) => (
                    <li key={feature.title} className={panelFeatureSpan[feature.span]}>
                      <Card
                        variant={feature.span === 7 ? "filled" : "outlined"}
                        size={feature.span === 7 ? "lg" : "default"}
                        className="h-full"
                      >
                        <CardHeader>
                          <h3
                            className={
                              feature.span === 7 ? "text-headline-small" : "text-title-medium"
                            }
                          >
                            {feature.title}
                          </h3>
                          <p className="text-body-medium text-on-surface-variant">
                            {feature.description}
                          </p>
                        </CardHeader>
                      </Card>
                    </li>
                  ))}
                </ul>
              </TabsContent>
            ))}
          </Tabs>
          </div>
        </section>

        <section id="setup" aria-labelledby="setup-title" className="scroll-mt-8 bg-surface">
          <div className="mx-auto grid max-w-6xl gap-8 px-5 py-12 sm:px-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16 lg:py-20">
            <div>
              <h2 id="setup-title" className="text-headline-large-emphasized text-balance">
                Start with what’s on your menu.
              </h2>
              <p className="mt-4 max-w-sm text-body-large text-on-surface-variant">
                Build your workspace a little at a time. You don’t have to finish everything in one
                sitting.
              </p>
            </div>
            <ol className="grid gap-6 sm:grid-cols-3">
              {publicSetupSteps.map((step, index) => (
                <li key={step.title} className="border-t border-outline-variant pt-4">
                  <span
                    className="text-headline-small text-primary"
                    aria-label={`Step ${index + 1}`}
                  >
                    {index + 1}
                  </span>
                  <h3 className="mt-3 text-title-medium">{step.title}</h3>
                  <p className="mt-2 text-body-medium text-on-surface-variant">
                    {step.description}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section
          id="questions"
          aria-labelledby="questions-title"
          className="scroll-mt-8 bg-surface-container-low"
        >
          <div className="mx-auto grid max-w-6xl gap-8 px-5 py-12 sm:px-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16 lg:py-16">
            <div>
              <h2 id="questions-title" className="text-headline-large-emphasized text-balance">
                A few things you might be wondering.
              </h2>
              <p className="mt-4 max-w-sm text-body-large text-on-surface-variant">
                A simple start, with a clear picture of what comes next.
              </p>
              <div id="pricing" className="mt-8 scroll-mt-8 border-t border-outline-variant pt-6">
                <h3 className="text-title-large">Pricing</h3>
                <p className="mt-2 text-body-large text-on-surface-variant">Pricing coming soon.</p>
              </div>
            </div>
            <Accordion aria-label="Frequently asked questions">
              {publicFaqs.map((faq) => (
                <AccordionItem key={faq.question} value={faq.question}>
                  <AccordionTrigger onClick={() => haptics.feedback("selection")}>
                    {faq.question}
                  </AccordionTrigger>
                  <AccordionContent>
                    <p>{faq.answer}</p>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </section>

        <section aria-labelledby="start-title" className="bg-surface">
          <div className="mx-auto max-w-5xl px-5 py-14 text-center sm:px-8 lg:py-20">
          <h2
            id="start-title"
            className="text-display-small-emphasized text-balance sm:text-display-medium-emphasized"
          >
            Made for your food.
            <br />
            <span className="text-primary">Built around your people.</span>
          </h2>
          <p className="mx-auto mt-5 max-w-lg text-body-large text-on-surface-variant">
            Give your business one place for the menu, the team and everything in between.
          </p>
          <div className="mt-7 flex justify-center">
            <Button
              nativeButton={false}
              render={<Link href="/sign-up" />}
              size="md"
              variant="filled"
              className="font-semibold"
              onClick={() => haptics.feedback("tap")}
            >
              Set up your business
            </Button>
          </div>
          </div>
        </section>
      </main>

      <footer className="mx-auto max-w-7xl px-5 pb-7 sm:px-8 lg:px-12">
        <div className="flex flex-wrap items-center justify-between gap-5 border-t border-outline-variant pt-6">
          <ProductBrand />
          <Button
            variant="text"
            onClick={() => {
              setTheme(resolvedTheme === "dark" ? "light" : "dark");
              haptics.feedback("selection");
            }}
          >
            Change light / dark mode
          </Button>
        </div>
        <div className="mt-5 flex flex-wrap justify-between gap-x-8 gap-y-3 text-body-small text-on-surface-variant">
          <p className="max-w-xl">
            {previewMode
              ? "Interactive design preview. No live accounts, orders or payments in this build."
              : "Business setup is available. Live service tools and online payments aren’t enabled yet."}
          </p>
        </div>
      </footer>
      */}
    </div>
  );
}

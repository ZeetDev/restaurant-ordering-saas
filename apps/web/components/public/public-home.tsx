"use client";

import { useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";

import { useHaptics } from "@workspace/ui/behavior/haptics";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@workspace/ui/components/m3e/accordion";
import { Button } from "@workspace/ui/components/m3e/button";
import { Card, CardContent, CardHeader } from "@workspace/ui/components/m3e/card";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { useTheme } from "next-themes";

import { previewMode } from "@/lib/deployment-mode";

import { TextLoop } from "@/components/motion-primitives/text-loop";

import {
  publicCapabilities,
  publicFaqs,
  publicServiceSteps,
  publicSetupSteps,
  serviceExample,
} from "@/data/static/public-site";

import { ProductBrand } from "./product-brand";
import { ServiceExample } from "./service-example";

const heroLoopWords = ["rest.", "kitchen.", "floor.", "bill.", "tables."] as const;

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

export function PublicHome() {
  const haptics = useHaptics();
  const { resolvedTheme, setTheme } = useTheme();
  const prefersReducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot,
  );

  return (
    <div className="min-h-dvh overflow-x-clip bg-surface text-on-surface selection:bg-primary-container selection:text-on-primary-container">
      <a
        href="#main-content"
        className="sr-only fixed top-3 left-3 z-50 rounded-full bg-primary px-5 py-3 text-on-primary focus-ring focus:not-sr-only"
      >
        Skip to content
      </a>
      <div className="flex h-svh max-h-svh flex-col overflow-hidden">
        <header className="mx-auto flex w-full max-w-7xl shrink-0 flex-wrap items-center justify-between gap-3 p-5 sm:px-8 lg:px-12">
          <ProductBrand />
          <nav
            aria-label="Main navigation"
            className="order-last w-full md:order-0 md:ml-auto md:w-auto"
          >
            <div className="flex flex-wrap items-center justify-center md:justify-end">
              <Link
                href="#the-story"
                className="inline-flex min-h-10 items-center rounded-full px-3 text-label-large text-on-surface-variant underline-offset-4 focus-ring outline-none hover:text-primary"
              >
                How it works
              </Link>
              <Link
                href="#features"
                className="inline-flex min-h-10 items-center rounded-full px-3 text-label-large text-on-surface-variant underline-offset-4 focus-ring outline-none hover:text-primary"
              >
                Features
              </Link>
              <Link
                href="#pricing"
                className="inline-flex min-h-10 items-center rounded-full px-3 text-label-large text-on-surface-variant underline-offset-4 focus-ring outline-none hover:text-primary"
              >
                Pricing
              </Link>
              <Link
                href="#questions"
                className="inline-flex min-h-10 items-center rounded-full px-3 text-label-large text-on-surface-variant underline-offset-4 focus-ring outline-none hover:text-primary"
              >
                FAQs
              </Link>
            </div>
          </nav>
          <Button
            nativeButton={false}
            render={<Link href="/sign-in" />}
            variant="filled"
            className="font-semibold"
            onClick={() => haptics.feedback("tap")}
          >
            Sign in
          </Button>
        </header>

        <section
          aria-labelledby="hero-title"
          className="flex min-h-0 flex-1 flex-col items-center justify-center gap-8 px-0 py-4 sm:gap-10 sm:py-6"
        >
          <div className="w-full max-w-3xl px-5 text-center sm:px-8">
            <h1
              id="hero-title"
              className="text-display-small-emphasized text-balance sm:text-display-large-emphasized"
            >
              You make the food.
              <br />
              <span className="text-primary">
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
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-body-large text-on-surface-variant">
              From QR menus to kitchen orders and the final bill. One workspace for your café,
              restaurant or food stall.
            </p>
            <div className="mx-auto mt-7 grid w-full max-w-md grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-5">
              <Button
                nativeButton={false}
                render={<Link href="/sign-up" />}
                size="md"
                variant="filled"
                className="w-full min-w-0 font-semibold"
                onClick={() => haptics.feedback("tap")}
              >
                Create account
              </Button>
              <Button
                nativeButton={false}
                render={<Link href="#setup" />}
                size="md"
                variant="outlined"
                className="w-full min-w-0 font-semibold"
                onClick={() => haptics.feedback("tap")}
              >
                <Icon
                  name="play_circle"
                  aria-hidden="true"
                  className="transition-transform motion-spatial-fast motion-safe:group-hover/button:scale-110 motion-safe:group-focus-visible/button:scale-110 motion-safe:group-active/button:scale-95"
                />
                See setup
              </Button>
            </div>
          </div>

          <ServiceExample className="mt-0 w-full shrink-0 sm:mt-0" />
        </section>
      </div>

      <main id="main-content" tabIndex={-1}>
        <section
          id="the-story"
          aria-labelledby="story-title"
          className="scroll-mt-8 bg-surface-container-low"
        >
          <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 lg:px-12 lg:py-16">
            <div className="mx-auto max-w-2xl text-center">
              <h2 id="story-title" className="text-headline-large-emphasized text-balance">
                A smoother day, from the first order.
              </h2>
              <p className="mt-4 text-body-large text-on-surface-variant">
                Less chasing between the table, kitchen and counter. A clear next step for everyone.
              </p>
            </div>
            <ol className="mt-9 grid gap-9 md:grid-cols-3 md:gap-10">
              {publicServiceSteps.map((step, index) => (
                <li
                  key={step.title}
                  className="grid grid-cols-[5rem_minmax(0,1fr)] items-start gap-x-4 md:block"
                >
                  <div className="relative aspect-square w-full md:mx-auto md:mb-5 md:max-w-52">
                    <Image
                      src={step.image}
                      alt=""
                      fill
                      sizes="(max-width: 767px) 80px, 208px"
                      className="object-contain"
                    />
                  </div>
                  <div>
                    <div className="flex items-start gap-3">
                      <span
                        className="grid size-7 shrink-0 place-items-center rounded-full bg-secondary-container text-label-large text-on-secondary-container"
                        aria-hidden="true"
                      >
                        {index + 1}
                      </span>
                      <h3 className="text-title-large text-balance">{step.title}</h3>
                    </div>
                    <p className="mt-3 text-body-large text-on-surface-variant">
                      {step.description}
                    </p>
                    <ul className="mt-4 space-y-2 text-body-medium text-on-surface-variant">
                      {step.details.map((detail) => (
                        <li key={detail} className="flex gap-2">
                          <Icon
                            name="check"
                            size={18}
                            className="shrink-0 text-primary"
                            aria-hidden="true"
                          />
                          <span>{detail}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section
          id="features"
          aria-labelledby="features-title"
          className="mx-auto max-w-7xl scroll-mt-8 px-5 py-12 sm:px-8 lg:px-12 lg:py-20"
        >
          <div className="mx-auto mb-9 max-w-2xl text-center">
            <h2 id="features-title" className="text-headline-large-emphasized text-balance">
              Everything behind a good service.
            </h2>
            <p className="mt-4 text-body-large text-on-surface-variant">
              From your first menu upload to a closer look at the day’s orders. The details have a
              place, too.
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-12">
            {publicCapabilities.map((capability, index) => (
              <Card
                key={capability.id}
                variant={index === 0 || index === 3 ? "filled" : "outlined"}
                size="lg"
                className={
                  index === 0 || index === 3
                    ? "lg:col-span-7"
                    : index === 1 || index === 2
                      ? "lg:col-span-5"
                      : "lg:col-span-6"
                }
              >
                <CardHeader>
                  <h3 className="text-title-large text-balance">{capability.title}</h3>
                  <p className="mt-2 text-body-medium text-on-surface-variant">
                    {capability.description}
                  </p>
                </CardHeader>
                <CardContent>
                  {capability.id === "menu" && (
                    <div className="mb-5 grid max-w-sm grid-cols-3 gap-2">
                      {serviceExample.menuPhotos.map((photo) => (
                        <div
                          key={photo.src}
                          className="relative aspect-square overflow-hidden rounded-md bg-surface"
                        >
                          <Image
                            src={photo.src}
                            alt={photo.name}
                            fill
                            sizes="(max-width: 767px) 25vw, 120px"
                            className="object-contain"
                          />
                        </div>
                      ))}
                    </div>
                  )}
                  {capability.id === "billing" && (
                    <div className="mb-5 flex items-end justify-between gap-3 border-b border-outline-variant pb-4">
                      <span className="text-body-medium">
                        {serviceExample.table} · Item subtotal
                      </span>
                      <span className="text-headline-small tabular-nums">
                        ₹{serviceExample.subtotal}
                      </span>
                    </div>
                  )}
                  <ul className="space-y-3 text-body-medium">
                    {capability.features.map((feature) => (
                      <li key={feature} className="flex gap-2">
                        <Icon
                          name="check"
                          size={18}
                          className="shrink-0 text-primary"
                          aria-hidden="true"
                        />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        <section
          id="setup"
          aria-labelledby="setup-title"
          className="mx-auto max-w-6xl scroll-mt-8 px-5 pb-12 sm:px-8 lg:pb-20"
        >
          <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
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

        <section
          aria-labelledby="start-title"
          className="mx-auto max-w-5xl px-5 py-14 text-center sm:px-8 lg:py-20"
        >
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
    </div>
  );
}

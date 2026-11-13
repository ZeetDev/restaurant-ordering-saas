import Link from "next/link";

import { IconArrowRight, IconCheck } from "@tabler/icons-react";
import { Button } from "@workspace/ui/components/button";

import { previewMode } from "@/lib/deployment-mode";

import { publicFaqs, publicServiceSteps } from "@/data/static/public-site";

import { ProductBrand } from "./product-brand";
import { ServiceExample } from "./service-example";

export function PublicHome() {
  return (
    <div className="min-h-dvh bg-background">
      <a
        href="#main-content"
        className="sr-only fixed top-3 left-3 z-50 rounded-control bg-primary px-5 py-3 text-primary-foreground focus:not-sr-only"
      >
        Skip to content
      </a>
      <header className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 p-5 sm:px-8 lg:px-12">
        <ProductBrand />
        <nav aria-label="Main navigation" className="flex items-center gap-2 sm:gap-5">
          <Link
            href="#how-it-works"
            className="hidden min-h-11 items-center rounded-control px-2 text-label font-semibold outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring sm:inline-flex"
          >
            How it works
          </Link>
          <Button variant="ghost" nativeButton={false} render={<Link href="/sign-in" />}>
            Sign in
          </Button>
          <Button
            className="hidden sm:inline-flex"
            nativeButton={false}
            render={<Link href="/sign-up" />}
          >
            Get started
            <IconArrowRight aria-hidden="true" />
          </Button>
        </nav>
      </header>
      <main id="main-content">
        <section className="mx-auto grid max-w-7xl items-center gap-12 px-5 pt-12 pb-20 sm:px-8 sm:pt-20 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-16 lg:px-12 lg:py-24">
          <div className="max-w-xl">
            <h1 className="text-4xl font-bold tracking-tight text-balance sm:text-5xl/14 lg:text-6xl/17">
              A smoother service,
              <br />
              from order to bill.
            </h1>
            <p className="mt-6 max-w-lg text-lg/8 text-muted-foreground">
              Bring your menu, tables and team together. Give guests a simple way to order and your
              staff a clear way to keep service moving.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button size="xl" nativeButton={false} render={<Link href="/sign-up" />}>
                Set up your restaurant
                <IconArrowRight aria-hidden="true" />
              </Button>
              {previewMode && (
                <Button
                  size="xl"
                  variant="outline"
                  nativeButton={false}
                  render={<Link href="/demo" />}
                >
                  Explore a sample restaurant
                </Button>
              )}
            </div>
            <p className="mt-4 text-body text-muted-foreground">
              Start with your restaurant. Add your menu and team at your own pace.
            </p>
          </div>
          <ServiceExample />
        </section>
        <section id="how-it-works" className="border-y border-border bg-card">
          <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:px-12">
            <h2 className="max-w-xl text-display font-bold tracking-tight text-balance">
              Every table has a flow.
              <br />
              Keep everyone on the same page.
            </h2>
            <ol className="mt-10 grid gap-8 md:grid-cols-3 md:gap-10">
              {publicServiceSteps.map((step) => (
                <li key={step.title} className="border-t border-border pt-5">
                  <h3 className="text-heading font-bold">{step.title}</h3>
                  <p className="mt-3 text-sm/7 text-muted-foreground">{step.description}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
        <section className="mx-auto grid max-w-7xl gap-10 px-5 py-16 sm:px-8 lg:grid-cols-2 lg:gap-24 lg:px-12 lg:py-24">
          <div>
            <h2 className="text-display font-bold tracking-tight text-balance">
              Make it yours.
              <br />
              One useful step at a time.
            </h2>
            <p className="mt-5 max-w-md text-sm/7 text-muted-foreground">
              A new restaurant starts with a clean workspace. Set up what you need for your first
              service, and come back to the rest when you’re ready.
            </p>
            <Button className="mt-7" nativeButton={false} render={<Link href="/sign-up" />}>
              Create your owner account
              <IconArrowRight aria-hidden="true" />
            </Button>
          </div>
          <ul className="divide-y divide-border">
            {[
              "Add your restaurant and outlet details",
              "Build your menu with your own prices",
              "Set up tables for QR ordering",
              "Give each team member the right role",
            ].map((item) => (
              <li key={item} className="flex items-center gap-4 py-5 first:pt-0">
                <IconCheck aria-hidden="true" className="size-5 shrink-0 text-primary" />
                <span className="text-body font-semibold">{item}</span>
              </li>
            ))}
          </ul>
        </section>
        <section
          className="mx-auto max-w-3xl px-5 pb-16 sm:px-8 lg:pb-24"
          aria-labelledby="questions-title"
        >
          <h2 id="questions-title" className="mb-8 text-title font-bold">
            Before you get started
          </h2>
          <div className="divide-y divide-border border-y border-border">
            {publicFaqs.map((faq) => (
              <details key={faq.question} className="py-2">
                <summary className="min-h-14 cursor-pointer content-center rounded-inset py-3 pr-3 text-label font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  {faq.question}
                </summary>
                <p className="pb-4 text-sm/7 text-muted-foreground">{faq.answer}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-5 px-5 py-8 sm:px-8 lg:px-12">
          <ProductBrand />
          <p className="max-w-lg text-caption text-muted-foreground">
            {previewMode
              ? "Interactive UI preview. Live accounts, restaurant operations and payments aren’t enabled in this build."
              : "Restaurant workspace setup. Ordering and online payments become available after service activation."}
          </p>
        </div>
      </footer>
    </div>
  );
}

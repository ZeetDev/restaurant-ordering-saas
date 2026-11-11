import { pageMetadata } from "@/lib/page-metadata";

import { AccordionExamples } from "@/components/design-system/accordion-examples";
import { DesignSystemNav } from "@/components/design-system-nav";

export const metadata = pageMetadata("Accordions", "Design system");

export default function AccordionPage() {
  return (
    <main className="min-h-dvh bg-background text-foreground">
      <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16 lg:px-12 lg:py-20">
        <header className="grid gap-8 border-b border-border pb-10 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
          <div className="max-w-3xl">
            <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">Accordion</h1>
            <p className="mt-4 max-w-2xl text-base/7 text-muted-foreground">
              Reveal just what’s needed. Shared surfaces, accessible controls, and smooth expansion
              for content of any length.
            </p>
          </div>
          <dl className="grid grid-cols-2 gap-x-8 gap-y-2 text-sm">
            <dt className="text-muted-foreground">Variants</dt>
            <dd>Four</dd>
            <dt className="text-muted-foreground">Motion</dt>
            <dd className="tabular-nums">250 ms · ease out</dd>
            <dt className="text-muted-foreground">Touch target</dt>
            <dd className="tabular-nums">48 px minimum</dd>
          </dl>
        </header>
        <DesignSystemNav current="accordion" />
        <AccordionExamples />
        <section className="mt-16 border-t border-border pt-10" aria-labelledby="accordion-usage">
          <h2 id="accordion-usage" className="text-2xl font-semibold">
            Usage
          </h2>
          <p className="mt-3 max-w-3xl text-body text-muted-foreground">
            Use a unique value for each item. Choose multiple to allow independent expansion, or
            pass value and onValueChange to control it. Set headingLevel on triggers to match the
            surrounding heading hierarchy.
          </p>
          <pre className="mt-5 overflow-x-auto rounded-inset bg-muted p-5 text-sm">
            <code>{`import { Accordion, AccordionItem, AccordionTrigger, AccordionContent }
  from "@workspace/ui/components/accordion";

<Accordion variant="outline" size="md" defaultValue={["payment"]}>
  <AccordionItem value="payment">
    <AccordionTrigger>When do I pay?</AccordionTrigger>
    <AccordionContent>Settle your table bill after your meal.</AccordionContent>
  </AccordionItem>
</Accordion>`}</code>
          </pre>
          <p className="mt-4 text-body text-muted-foreground">
            Tab moves between triggers; Enter or Space toggles a section. CSS owns the height and
            indicator transition. Motion adds a small content slide, using the same timing tokens.
            Reduced motion removes both animations.
          </p>
        </section>
      </div>
    </main>
  );
}

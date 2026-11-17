"use client";

import { useState } from "react";

import { IconClipboardList, IconCreditCard, IconLeaf } from "@tabler/icons-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  type AccordionProps,
  AccordionTrigger,
} from "@workspace/ui/components/accordion";
import { Button } from "@workspace/ui/components/button";
import { SlidingNumber } from "@workspace/ui/components/sliding-number";

import {
  accordionExamples,
  accordionSizes,
  accordionVariants,
} from "@/data/static/design-system-accordion";

const icons = { ordering: IconClipboardList, payment: IconCreditCard, allergies: IconLeaf };

function ExampleAccordion({
  icons: showIcons = false,
  indicator = "chevron",
  ...props
}: AccordionProps & { icons?: boolean; indicator?: "chevron" | "plus" }) {
  return (
    <Accordion {...props}>
      {accordionExamples.map((item) => {
        const Icon = icons[item.id];
        return (
          <AccordionItem key={item.id} value={item.id}>
            <AccordionTrigger icon={showIcons ? <Icon /> : undefined} indicator={indicator}>
              {item.title}
            </AccordionTrigger>
            <AccordionContent>{item.content}</AccordionContent>
          </AccordionItem>
        );
      })}
    </Accordion>
  );
}

export function AccordionExamples() {
  const [openItems, setOpenItems] = useState<string[]>(["ordering"]);
  const [checklistReviewed, setChecklistReviewed] = useState(false);
  return (
    <>
      <section className="mt-14" aria-labelledby="accordion-variants">
        <h2 id="accordion-variants" className="text-2xl font-semibold tracking-tight">
          Four surface treatments
        </h2>
        <p className="mt-3 max-w-2xl text-body text-muted-foreground">
          The same interaction, with a different level of emphasis. Open a row to compare the
          motion.
        </p>
        <div className="mt-8 grid gap-x-12 gap-y-10 lg:grid-cols-2">
          {accordionVariants.map((example) => (
            <div key={example.variant} data-example={example.variant} className="min-w-0">
              <h3 className="text-heading font-semibold">{example.title}</h3>
              <p className="mt-2 text-body text-muted-foreground">{example.description}</p>
              <div className="mt-5">
                <ExampleAccordion
                  variant={example.variant}
                  defaultValue={["ordering"]}
                  aria-label={`${example.title} accordion`}
                />
              </div>
            </div>
          ))}
        </div>
      </section>
      <section className="mt-16 border-t border-border pt-10" aria-labelledby="accordion-sizes">
        <h2 id="accordion-sizes" className="text-2xl font-semibold tracking-tight">
          Three sizes
        </h2>
        <p className="mt-3 text-body text-muted-foreground">
          Small, medium, and large keep the same generous touch targets. Labels wrap instead of
          clipping.
        </p>
        <div className="mt-8 space-y-6">
          {accordionSizes.map((example) => (
            <div key={example.size} className="grid gap-4 md:grid-cols-[10rem_minmax(0,1fr)]">
              <div>
                <h3 className="text-label font-semibold">{example.label}</h3>
                <p className="mt-1 text-caption text-muted-foreground">
                  Minimum height: {example.height} px
                </p>
              </div>
              <Accordion
                size={example.size}
                variant="outline"
                aria-label={`${example.label} accordion`}
              >
                <AccordionItem value="size">
                  <AccordionTrigger>
                    {example.label} accordion with a long title that stays readable on a narrow
                    screen
                  </AccordionTrigger>
                  <AccordionContent>
                    Use size="{example.size}" on the accordion. Every item inherits its spacing and
                    label size.
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </div>
          ))}
        </div>
      </section>
      <section className="mt-16 border-t border-border pt-10" aria-labelledby="accordion-details">
        <h2 id="accordion-details" className="text-2xl font-semibold tracking-tight">
          Indicators and useful detail
        </h2>
        <div className="mt-8 grid gap-10 lg:grid-cols-2">
          <div>
            <h3 className="text-heading font-semibold">Icons and chevrons</h3>
            <p className="mt-2 text-body text-muted-foreground">
              An optional leading icon supports recognition. The chevron flips as the panel expands.
            </p>
            <div className="mt-5">
              <ExampleAccordion variant="outline" icons aria-label="Accordion with icons" />
            </div>
          </div>
          <div>
            <h3 className="text-heading font-semibold">Plus and minus</h3>
            <p className="mt-2 text-body text-muted-foreground">
              A compact alternative: the vertical stroke disappears when the section is open.
            </p>
            <div className="mt-5">
              <ExampleAccordion
                variant="soft"
                indicator="plus"
                aria-label="Plus indicator accordion"
              />
            </div>
          </div>
        </div>
      </section>
      <section className="mt-16 border-t border-border pt-10" aria-labelledby="accordion-behaviour">
        <h2 id="accordion-behaviour" className="text-2xl font-semibold tracking-tight">
          Choose the expansion behaviour
        </h2>
        <div className="mt-8 grid gap-10 lg:grid-cols-2">
          <div>
            <h3 className="text-heading font-semibold">One at a time</h3>
            <p className="mt-2 text-body text-muted-foreground">
              Opening another row closes the previous one. Press the open row again to collapse it.
            </p>
            <div className="mt-5">
              <ExampleAccordion
                variant="outline"
                defaultValue={["ordering"]}
                aria-label="Single expansion accordion"
              />
            </div>
          </div>
          <div>
            <h3 className="text-heading font-semibold">Multiple, controlled</h3>
            <p className="mt-2 text-body text-muted-foreground">
              Keep related answers open. The buttons below control the same state as the triggers.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => setOpenItems(accordionExamples.map((item) => item.id))}
              >
                Expand all
              </Button>
              <Button size="sm" variant="outline" onClick={() => setOpenItems([])}>
                Collapse all
              </Button>
              <p className="text-caption text-muted-foreground" role="status">
                <span className="sr-only">{openItems.length} open sections</span>
                <span aria-hidden="true" className="inline-flex">
                  <SlidingNumber value={openItems.length} />
                  &nbsp;open
                </span>
              </p>
            </div>
            <div className="mt-5">
              <ExampleAccordion
                variant="separated"
                multiple
                value={openItems}
                onValueChange={setOpenItems}
                aria-label="Multiple expansion accordion"
              />
            </div>
          </div>
        </div>
      </section>
      <section className="mt-16 border-t border-border pt-10" aria-labelledby="accordion-states">
        <h2 id="accordion-states" className="text-2xl font-semibold tracking-tight">
          Interaction states and rich content
        </h2>
        <div className="mt-8 grid gap-10 lg:grid-cols-2">
          <div>
            <h3 className="text-heading font-semibold">Disabled and keyboard focus</h3>
            <p className="mt-2 text-body text-muted-foreground">
              Tab to a trigger to see its focus ring. Unavailable sections keep readable labels.
            </p>
            <Accordion variant="outline" className="mt-5" aria-label="Accordion interaction states">
              <AccordionItem value="available">
                <AccordionTrigger>Available section</AccordionTrigger>
                <AccordionContent>
                  This content can be opened with Enter, Space, or a pointer.
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="disabled" disabled>
                <AccordionTrigger>
                  <span className="flex flex-wrap items-center gap-2">
                    Payment reports
                    <span className="text-caption font-normal">Unavailable in this example</span>
                  </span>
                </AccordionTrigger>
                <AccordionContent>Disabled content cannot be opened.</AccordionContent>
              </AccordionItem>
            </Accordion>
          </div>
          <div>
            <h3 className="text-heading font-semibold">Content with actions</h3>
            <p className="mt-2 text-body text-muted-foreground">
              A panel can contain lists and controls. Collapsed content leaves the tab order.
            </p>
            <Accordion variant="outline" className="mt-5" aria-label="Rich content accordion">
              <AccordionItem value="service">
                <AccordionTrigger>Prepare for table service</AccordionTrigger>
                <AccordionContent>
                  <ul className="list-disc space-y-2 pl-5">
                    <li>Check the table number and order notes.</li>
                    <li>Confirm dietary requests with the guest.</li>
                    <li>Keep water and cutlery within reach.</li>
                  </ul>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-4"
                    disabled={checklistReviewed}
                    onClick={() => setChecklistReviewed(true)}
                  >
                    {checklistReviewed ? "Checklist reviewed" : "Mark checklist reviewed"}
                  </Button>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </div>
        </div>
      </section>
    </>
  );
}

"use client";

import type { ComponentProps, ReactNode } from "react";

import { cn } from "../lib/m3e/cn";

import {
  Accordion as M3Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger as M3AccordionTrigger,
} from "./m3e/accordion";

type AccordionProps = ComponentProps<typeof M3Accordion> & {
  variant?: "default" | "outline" | "separated" | "soft";
  size?: "sm" | "md" | "lg";
};
function Accordion({ variant = "default", size = "md", className, ...props }: AccordionProps) {
  return (
    <M3Accordion
      {...props}
      className={cn(
        variant === "outline" && "rounded-lg border border-outline-variant p-1",
        variant === "separated" && "gap-3",
        variant === "soft" && "rounded-lg bg-surface-container p-1",
        size === "sm" &&
          "**:data-[slot=accordion-trigger]:min-h-12 **:data-[slot=accordion-trigger]:text-label-large",
        size === "lg" &&
          "**:data-[slot=accordion-trigger]:min-h-16 **:data-[slot=accordion-trigger]:text-title-large",
        className,
      )}
    />
  );
}
function AccordionTrigger({
  icon,
  indicator = "chevron",
  headingLevel = 3,
  children,
  className,
  ...props
}: ComponentProps<typeof M3AccordionTrigger> & {
  icon?: ReactNode;
  indicator?: "chevron" | "plus";
  headingLevel?: 2 | 3 | 4 | 5 | 6;
}) {
  return (
    <M3AccordionTrigger
      {...props}
      headingLevel={headingLevel}
      className={cn(
        indicator === "plus" && "*:data-[slot=accordion-trigger-icon]:hidden",
        className,
      )}
    >
      {icon ? (
        <span aria-hidden="true" className="shrink-0 [&_svg]:size-5">
          {icon}
        </span>
      ) : null}
      <span className="min-w-0 flex-1">{children}</span>
      {indicator === "plus" ? (
        <span aria-hidden="true" className="shrink-0 text-title-large">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className="size-5"
          >
            <path d="M5 12h14" />
            <path d="M12 5v14" className="group-aria-expanded/accordion-trigger:hidden" />
          </svg>
        </span>
      ) : null}
    </M3AccordionTrigger>
  );
}
export { Accordion, AccordionContent, AccordionItem, type AccordionProps, AccordionTrigger };

"use client";

/* Custom selectors are provided by styles/accordion.css, including transitions.dev hooks. */
/* eslint-disable better-tailwindcss/no-unknown-classes */

import {
  type ComponentProps,
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";

import { cn } from "cn";
import { motion, useReducedMotion } from "motion/react";

type AccordionProps = Omit<ComponentProps<"div">, "defaultValue" | "onChange"> & {
  variant?: "default" | "outline" | "separated" | "soft";
  size?: "sm" | "md" | "lg";
  multiple?: boolean;
  disabled?: boolean;
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
};

type AccordionContextValue = {
  value: string[];
  disabled: boolean;
  toggle: (value: string) => void;
};
const AccordionContext = createContext<AccordionContextValue | null>(null);
const AccordionItemContext = createContext<{
  open: boolean;
  disabled: boolean;
  triggerId: string;
  panelId: string;
  toggle: () => void;
} | null>(null);

function useAccordionItem() {
  const context = useContext(AccordionItemContext);
  if (!context)
    throw new Error("AccordionTrigger and AccordionContent must be inside AccordionItem.");
  return context;
}

function Accordion({
  variant = "default",
  size = "md",
  multiple = false,
  disabled = false,
  value,
  defaultValue = [],
  onValueChange,
  children,
  className,
  ...props
}: AccordionProps) {
  const [internalValue, setInternalValue] = useState(defaultValue);
  const selected = value ?? internalValue;
  const openValues = multiple ? selected : selected.slice(0, 1);
  function toggle(itemValue: string) {
    if (disabled) return;
    const next = openValues.includes(itemValue)
      ? openValues.filter((item) => item !== itemValue)
      : multiple
        ? [...openValues, itemValue]
        : [itemValue];
    if (value === undefined) setInternalValue(next);
    onValueChange?.(next);
  }
  return (
    <AccordionContext value={{ value: openValues, disabled, toggle }}>
      <div
        {...props}
        data-slot="accordion"
        data-variant={variant}
        data-size={size}
        className={cn("accordion-root", className)}
      >
        {children}
      </div>
    </AccordionContext>
  );
}

function AccordionItem({
  value,
  disabled = false,
  children,
  className,
  ...props
}: ComponentProps<"div"> & { value: string; disabled?: boolean }) {
  const root = useContext(AccordionContext);
  if (!root) throw new Error("AccordionItem must be inside Accordion.");
  const id = useId();
  const open = root.value.includes(value);
  const itemDisabled = root.disabled || disabled;
  return (
    <AccordionItemContext
      value={{
        open,
        disabled: itemDisabled,
        triggerId: `accordion-trigger-${id}`,
        panelId: `accordion-panel-${id}`,
        toggle: () => {
          if (!itemDisabled) root.toggle(value);
        },
      }}
    >
      <div
        {...props}
        data-slot="accordion-item"
        data-open={String(open)}
        data-disabled={itemDisabled || undefined}
        className={cn("t-acc accordion-item", className)}
      >
        {children}
      </div>
    </AccordionItemContext>
  );
}

function AccordionTrigger({
  children,
  className,
  indicator = "chevron",
  icon,
  headingLevel = 3,
  onClick,
  ...props
}: Omit<ComponentProps<"button">, "id" | "aria-expanded" | "aria-controls" | "disabled"> & {
  indicator?: "chevron" | "plus";
  icon?: ReactNode;
  headingLevel?: 2 | 3 | 4 | 5 | 6;
}) {
  const item = useAccordionItem();
  const Heading = `h${headingLevel}` as const;
  return (
    <Heading className="accordion-heading">
      <button
        {...props}
        id={item.triggerId}
        type="button"
        disabled={item.disabled}
        aria-expanded={item.open}
        aria-controls={item.panelId}
        className={cn("t-acc-head accordion-trigger", className)}
        onClick={(event) => {
          onClick?.(event);
          if (!event.defaultPrevented) item.toggle();
        }}
      >
        {icon ? (
          <span aria-hidden="true" className="accordion-leading">
            {icon}
          </span>
        ) : null}
        <span className="min-w-0 flex-1">{children}</span>
        {indicator === "chevron" ? (
          <span aria-hidden="true" className="t-acc-chevron accordion-indicator">
            <svg
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M4 6L8 10L12 6" />
            </svg>
          </span>
        ) : (
          <span aria-hidden="true" className="accordion-plus accordion-indicator">
            <svg
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            >
              <path d="M3 8h10" />
              <path className="accordion-plus-stem" d="M8 3v10" />
            </svg>
          </span>
        )}
      </button>
    </Heading>
  );
}

const fallbackMotion = {
  duration: 0.25,
  distance: 4,
  ease: [0.22, 1, 0.36, 1] as [number, number, number, number],
};

function AccordionContent({
  children,
  className,
  ...props
}: Omit<ComponentProps<"div">, "id" | "hidden" | "inert" | "aria-hidden" | "aria-labelledby">) {
  const item = useAccordionItem();
  const panelRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  const [settings, setSettings] = useState(fallbackMotion);
  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    const css = getComputedStyle(panel);
    const duration = css.getPropertyValue(item.open ? "--acc-expand" : "--acc-collapse").trim();
    const easing = css
      .getPropertyValue("--acc-ease")
      .match(/[\d.]+/g)
      ?.map(Number);
    const distance = parseFloat(css.getPropertyValue("--distance-micro"));
    setSettings({
      duration:
        parseFloat(duration) / (duration.endsWith("ms") ? 1000 : 1) || fallbackMotion.duration,
      distance: Number.isFinite(distance) ? distance : fallbackMotion.distance,
      ease:
        easing?.length === 4
          ? [easing[0]!, easing[1]!, easing[2]!, easing[3]!]
          : fallbackMotion.ease,
    });
    if (!item.open && panel.contains(document.activeElement))
      document.getElementById(item.triggerId)?.focus();
  }, [item.open, item.triggerId]);
  return (
    <div
      {...props}
      ref={panelRef}
      id={item.panelId}
      role="region"
      aria-labelledby={item.triggerId}
      aria-hidden={!item.open}
      inert={!item.open}
      data-slot="accordion-content"
      className="t-acc-panel"
    >
      <div className="t-acc-panel-inner">
        <motion.div
          initial={false}
          animate={{ y: reducedMotion || item.open ? 0 : -settings.distance }}
          transition={{ duration: reducedMotion ? 0 : settings.duration, ease: settings.ease }}
          className={cn("accordion-content", className)}
        >
          {children}
        </motion.div>
      </div>
    </div>
  );
}

export { Accordion, AccordionContent, AccordionItem, type AccordionProps, AccordionTrigger };

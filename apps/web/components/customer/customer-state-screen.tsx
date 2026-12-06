"use client";

import { type ReactNode, useEffect, useRef } from "react";

import { Icon } from "@workspace/ui/components/m3e/icon";
import { Shape } from "@workspace/ui/components/m3e/shape";
import { Typography } from "@workspace/ui/components/m3e/typography";

import { CustomerAppShell } from "@/components/layout/app-shell";

import { useCustomerIdentity } from "./customer-activity";

type StateTone = "brand" | "success" | "warning" | "error" | "info" | "neutral";

const toneClasses: Record<StateTone, string> = {
  brand: "bg-primary-container text-on-primary-container",
  success: "bg-secondary-container text-on-secondary-container",
  warning: "bg-tertiary-container text-on-tertiary-container",
  error: "bg-error-container text-on-error-container",
  info: "bg-primary-container text-on-primary-container",
  neutral: "bg-surface-container text-on-surface",
};

export function CustomerStateScreen({
  actions,
  children,
  description,
  icon,
  statusLabel,
  title,
  tone = "brand",
  bottomNavigation,
}: {
  actions?: ReactNode;
  children?: ReactNode;
  description: string;
  icon: ReactNode;
  statusLabel?: string;
  title: string;
  tone?: StateTone;
  bottomNavigation?: ReactNode;
}) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const restaurant = useCustomerIdentity();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    headingRef.current?.focus({ preventScroll: true });
  }, [title]);

  return (
    <div className="min-h-dvh bg-surface-container">
      <CustomerAppShell bottomNavigation={bottomNavigation}>
        <section
          aria-labelledby="customer-state-heading"
          className="mx-auto grid w-full max-w-xl gap-5 px-4 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] min-[375px]:px-5 sm:px-6 sm:pt-[max(2.5rem,env(safe-area-inset-top))]"
        >
          <Typography
            variant="B2"
            tone="muted"
            className="flex flex-wrap items-center gap-x-2 gap-y-1"
          >
            <Icon name="location_on" size={16} />
            <span>{restaurant.tableLabel}</span>
            <span>{restaurant.name}</span>
          </Typography>
          <div
            className={`grid justify-items-start gap-3 rounded-3xl p-5 sm:p-7 ${toneClasses[tone]}`}
          >
            <Shape
              name={tone === "success" ? "6-sided-cookie" : "4-sided-cookie"}
              aria-hidden="true"
              className="mb-1 grid size-16 place-items-center bg-surface-container-low text-primary motion-reduce:transition-none sm:size-20"
            >
              {icon}
            </Shape>
            {statusLabel ? <Typography variant="S3">{statusLabel}</Typography> : null}
            <Typography
              as="h1"
              variant="H1"
              id="customer-state-heading"
              ref={headingRef}
              tabIndex={-1}
              className="wrap-anywhere text-pretty outline-none"
            >
              {title}
            </Typography>
            <Typography variant="B1" className="max-w-prose">
              {description}
            </Typography>
          </div>
          {children ? (
            <div className="grid gap-2 rounded-2xl bg-surface-container-low p-4 sm:p-5">
              {children}
            </div>
          ) : null}
          {actions ? <div className="flex flex-wrap items-center gap-2.5">{actions}</div> : null}
        </section>
      </CustomerAppShell>
    </div>
  );
}

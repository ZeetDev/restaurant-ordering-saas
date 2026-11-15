"use client";

import { type ReactNode, useEffect, useRef } from "react";

import {
  Card as NativeM3Card,
  CardContent as NativeM3CardContent,
} from "@workspace/ui/components/m3e/card";
import { Icon } from "@workspace/ui/components/m3e/icon";

import { CustomerAppShell } from "@/components/layout/app-shell";

import { useCustomerIdentity } from "./customer-activity";

type StateTone = "brand" | "success" | "warning" | "error" | "info" | "neutral";

const toneClasses: Record<StateTone, string> = {
  brand: "bg-secondary-container text-primary",
  success: "bg-secondary-container text-on-secondary-container",
  warning: "bg-tertiary-container text-on-tertiary-container",
  error: "bg-error-container text-on-error-container",
  info: "bg-secondary-container text-secondary",
  neutral: "bg-muted text-foreground",
};

export function CustomerStateScreen({
  actions,
  children,
  description,
  icon,
  statusLabel,
  title,
  tone = "brand",
}: {
  actions?: ReactNode;
  children?: ReactNode;
  description: string;
  icon: ReactNode;
  statusLabel?: string;
  title: string;
  tone?: StateTone;
}) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const restaurant = useCustomerIdentity();

  useEffect(() => {
    window.scrollTo({ top: 0 });
    headingRef.current?.focus({ preventScroll: true });
  }, [title]);

  return (
    <div className="min-h-dvh bg-muted/45">
      <CustomerAppShell>
        <section
          aria-labelledby="customer-state-heading"
          className="mx-auto flex min-h-dvh w-full max-w-xl flex-col px-5 py-[max(3rem,env(safe-area-inset-top))] sm:px-6 sm:py-16"
        >
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-body-small text-muted-foreground">
            <Icon name="location_on" aria-hidden="true" className="size-3.5 text-primary" />
            <span className="font-semibold text-foreground">{restaurant.tableLabel}</span>
            <span aria-hidden="true">·</span>
            <span>{restaurant.name}</span>
          </p>

          <div className="flex flex-1 flex-col justify-center py-10">
            <span
              aria-hidden="true"
              className={`grid size-20 place-items-center rounded-full ${toneClasses[tone]}`}
            >
              {icon}
            </span>
            {statusLabel ? (
              <p className="mt-6 text-body-small font-semibold tracking-[0.08em] text-muted-foreground uppercase">
                {statusLabel}
              </p>
            ) : null}
            <h1
              id="customer-state-heading"
              ref={headingRef}
              tabIndex={-1}
              className="mt-3 text-headline-small font-bold tracking-tight text-balance outline-none"
            >
              {title}
            </h1>
            <p className={"text-body-medium"}>{description}</p>

            {children ? (
              <NativeM3Card variant={"outlined"}>
                <NativeM3CardContent>{children}</NativeM3CardContent>
              </NativeM3Card>
            ) : null}

            {actions ? (
              <div className="mt-7 grid gap-3 sm:grid-cols-2 sm:*:only:col-span-2">{actions}</div>
            ) : null}
          </div>
        </section>
      </CustomerAppShell>
    </div>
  );
}

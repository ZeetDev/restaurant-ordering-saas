"use client";

import { type ReactNode, useEffect, useRef } from "react";

import { CustomerAppShell } from "@workspace/ui/components/app-shell";
import { Surface } from "@workspace/ui/components/surface";
import { Description } from "@workspace/ui/components/typography";
import { MapPin } from "lucide-react";

import { customerMenu } from "@/data/static/customer-menu";

type StateTone = "brand" | "success" | "warning" | "error" | "info" | "neutral";

const toneClasses: Record<StateTone, string> = {
  brand: "bg-secondary text-primary",
  success: "bg-restaurant-success-soft text-restaurant-success-ink",
  warning: "bg-restaurant-warning-soft text-restaurant-warning-ink",
  error: "bg-restaurant-error-soft text-restaurant-error-ink",
  info: "bg-restaurant-info-soft text-restaurant-info",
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
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-caption text-muted-foreground">
            <MapPin aria-hidden="true" className="size-3.5 text-primary" />
            <span className="font-semibold text-foreground">
              {customerMenu.restaurant.tableLabel}
            </span>
            <span aria-hidden="true">·</span>
            <span>{customerMenu.restaurant.name}</span>
          </p>

          <div className="flex flex-1 flex-col justify-center py-10">
            <span
              aria-hidden="true"
              className={`grid size-20 place-items-center rounded-full ${toneClasses[tone]}`}
            >
              {icon}
            </span>
            {statusLabel ? (
              <p className="mt-6 text-caption font-semibold tracking-[0.08em] text-muted-foreground uppercase">
                {statusLabel}
              </p>
            ) : null}
            <h1
              id="customer-state-heading"
              ref={headingRef}
              tabIndex={-1}
              className="mt-3 text-title font-bold tracking-tight text-balance outline-none"
            >
              {title}
            </h1>
            <Description className="mt-3 max-w-[55ch]">{description}</Description>

            {children ? (
              <Surface variant="flat" className="mt-7">
                {children}
              </Surface>
            ) : null}

            {actions ? (
              <div className="mt-7 grid gap-3 sm:grid-cols-2 sm:*:only:col-span-2">
                {actions}
              </div>
            ) : null}
          </div>
        </section>
      </CustomerAppShell>
    </div>
  );
}

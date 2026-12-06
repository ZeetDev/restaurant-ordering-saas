"use client";

import { type ReactNode, type RefObject, useEffect, useState } from "react";

import { useHaptics } from "@workspace/ui/behavior/haptics";
import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Progress } from "@workspace/ui/components/m3e/progress";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@workspace/ui/components/m3e/sheet";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
} from "@workspace/ui/components/m3e/sidebar";
import { Typography } from "@workspace/ui/components/m3e/typography";

import { AuthPreferences } from "@/components/auth/auth-interactions";
import { PageContainer } from "@/components/layout/page-container";
import { ProductBrand } from "@/components/public/product-brand";

import { type OwnerOnboardingStep, ownerOnboardingSteps } from "@/data/static/manual-setup";

import { SetupValue } from "./owner-setup-fields";

/** Shared route composition. Controls retain their native M3E appearance and behavior. */
export function OwnerOnboardingShell({
  step,
  headingRef,
  children,
  restaurantName,
  showStepDescription = true,
  completedSteps = [],
  onStepChange,
  onSaveExit,
  onBack,
  onContinue,
  formId,
  continueLabel = "Next",
  continueDisabled = false,
  busy = false,
}: {
  step: OwnerOnboardingStep;
  headingRef: RefObject<HTMLHeadingElement | null>;
  children: ReactNode;
  restaurantName?: string;
  showStepDescription?: boolean;
  completedSteps?: readonly string[];
  onStepChange?: (step: OwnerOnboardingStep) => void;
  onSaveExit?: () => void;
  onBack?: () => void;
  onContinue?: () => void;
  formId?: string;
  continueLabel?: string;
  continueDisabled?: boolean;
  busy?: boolean;
}) {
  const [stepsOpen, setStepsOpen] = useState(false);
  const { feedback } = useHaptics();
  const index = ownerOnboardingSteps.findIndex((entry) => entry.id === step);
  const current = ownerOnboardingSteps[index]!;
  const completedCount = ownerOnboardingSteps.filter((entry) =>
    completedSteps.includes(entry.id),
  ).length;
  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "instant" });
  }, [step, headingRef]);

  const steps = (
    <nav aria-label="Setup steps">
      <SidebarMenu>
        {ownerOnboardingSteps.map((entry, position) => {
          const active = entry.id === step;
          const complete = completedSteps.includes(entry.id);
          const available = position < index || complete;
          return (
            <SidebarMenuItem key={entry.id}>
              <SidebarMenuButton
                type="button"
                isActive={active}
                aria-current={active ? "step" : undefined}
                aria-label={`${position + 1}. ${entry.label}${active ? ", current step" : complete ? ", complete" : available ? "" : ", upcoming"}`}
                disabled={busy || !onStepChange || (!active && !available)}
                onClick={() => {
                  if (active) return;
                  setStepsOpen(false);
                  onStepChange?.(entry.id);
                }}
              >
                {complete && !active ? (
                  <Icon name="check_circle" fill aria-hidden="true" />
                ) : (
                  <span
                    aria-hidden="true"
                    className="grid size-6 shrink-0 place-items-center tabular-nums"
                  >
                    {position + 1}
                  </span>
                )}
                <span>{entry.label}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          );
        })}
      </SidebarMenu>
    </nav>
  );

  return (
    <SidebarProvider>
      <div className="flex min-h-dvh min-w-0 flex-1 flex-col bg-surface text-on-surface">
        <Typography
          as="a"
          variant="S3"
          tone="default"
          href="#onboarding-content"
          className="sr-only fixed top-3 left-3 z-50 rounded-full bg-primary px-5 py-3 text-on-primary focus:not-sr-only"
        >
          Skip to onboarding
        </Typography>
        <header>
          <PageContainer className="flex flex-wrap items-center justify-between gap-3 py-5 sm:py-6">
            <ProductBrand />
            {onSaveExit && (
              <Button type="button" variant="text" onClick={onSaveExit} disabled={busy}>
                Save & exit
              </Button>
            )}
          </PageContainer>
        </header>

        <PageContainer
          as="main"
          size="md"
          id="onboarding-content"
          tabIndex={-1}
          className="flex-1 pt-6 pb-10 sm:pt-10 sm:pb-16"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <Typography variant="S3">Restaurant setup</Typography>
              {restaurantName && (
                <Typography variant="Caption" tone="muted" className="mt-1 truncate">
                  {restaurantName}
                </Typography>
              )}
            </div>
            <Sheet
              open={stepsOpen}
              onOpenChange={(open) => {
                setStepsOpen(open);
                feedback("selection");
              }}
            >
              <SheetTrigger render={<Button variant="text" />}>
                All steps
                <Icon name="expand_more" aria-hidden="true" />
              </SheetTrigger>
              <SheetContent side="left">
                <SheetHeader>
                  <SheetTitle>Your setup</SheetTitle>
                  <SheetDescription>
                    Step {index + 1} of {ownerOnboardingSteps.length}: {current.label}
                  </SheetDescription>
                </SheetHeader>
                <div className="min-h-0 overflow-y-auto px-2 pb-6">{steps}</div>
              </SheetContent>
            </Sheet>
          </div>
          <div className="mt-5 space-y-3">
            <Progress
              value={completedCount}
              max={ownerOnboardingSteps.length}
              aria-label={`${completedCount} of ${ownerOnboardingSteps.length} steps complete`}
            />
            <Typography variant="Caption" tone="muted">
              Step <SetupValue value={index + 1} /> of {ownerOnboardingSteps.length}
            </Typography>
          </div>
          <div className="mt-8 sm:mt-10">
            <Typography
              as="h1"
              variant="H1"
              ref={headingRef}
              tabIndex={-1}
              className="text-balance outline-none"
            >
              {current.title}
            </Typography>
            {showStepDescription && (
              <Typography tone="muted" className="mt-3">
                {current.description}
              </Typography>
            )}
          </div>
          <div className="mt-8">{children}</div>
          <footer className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-outline-variant/60 pt-6">
            {onBack ? (
              <Button type="button" variant="text" onClick={onBack} disabled={busy}>
                <Icon name="arrow_back" aria-hidden="true" />
                Previous
              </Button>
            ) : (
              <span />
            )}
            <Button
              size="md"
              type={formId ? "submit" : "button"}
              form={formId}
              onClick={formId ? undefined : onContinue}
              disabled={continueDisabled || busy}
            >
              {continueLabel}
            </Button>
          </footer>
        </PageContainer>
        <PageContainer
          as="footer"
          size="md"
          className="pb-[max(1.5rem,env(safe-area-inset-bottom))]"
        >
          <div className="flex flex-wrap items-center justify-center gap-1">
            <AuthPreferences />
          </div>
        </PageContainer>
      </div>
    </SidebarProvider>
  );
}

"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { ActivityProvider } from "@workspace/ui/behavior/activity";
import {
  Alert as NativeM3Alert,
  AlertDescription as NativeM3AlertDescription,
  AlertTitle as NativeM3AlertTitle,
} from "@workspace/ui/components/m3e/alert";
import { Badge } from "@workspace/ui/components/m3e/badge";
import { Button } from "@workspace/ui/components/m3e/button";
import {
  Card as NativeM3Card,
  CardContent as NativeM3CardContent,
} from "@workspace/ui/components/m3e/card";
// @icons assignment chef_hat group table_restaurant
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Skeleton } from "@workspace/ui/components/m3e/skeleton";

import { ownerActivity } from "@/lib/owner-activity";
import { ownerDestination, type OwnerSetupState } from "@/lib/owner-onboarding";
import { ownerSetup } from "@/lib/owner-setup-store";
import { useOwnerSetup } from "@/lib/use-owner-setup";

import { AdminActivityBadge } from "@/components/admin/admin-activity";
import { AuthActionError } from "@/components/auth/auth-field";
import { ProductBrand } from "@/components/public/product-brand";

import { adminStaffRoles } from "@/data/static/admin-staff";

import { SetupValue } from "./owner-setup-fields";
import { OwnerTeamAccess } from "./owner-team-access";

export function OwnerWorkspace({ section = "overview" }: { section?: "overview" | "team" }) {
  const { state, ready, storageIssue } = useOwnerSetup();
  const router = useRouter();
  const [error, setError] = useState("");
  if (!ready)
    return (
      <main
        className="mx-auto grid min-h-dvh max-w-6xl gap-5 p-5"
        role="status"
        aria-label="Loading your workspace"
      >
        <Skeleton></Skeleton>
        <Skeleton></Skeleton>
      </main>
    );
  const actor = state?.staff.find(
    (member) => member.id === state.previewActorId && member.active && member.accessReady !== false,
  );
  return (
    <ActivityProvider
      scope={`preview:owner-onboarding:${state?.id ?? "no-restaurant"}:${actor?.id ?? "signed-out"}:${actor?.role ?? "none"}:main-outlet`}
      events={state && actor?.role === "owner" ? ownerActivity(state) : []}
    >
      <div className="min-h-dvh bg-background">
        <a
          href="#workspace-content"
          className="sr-only fixed top-3 left-3 z-50 rounded-full bg-primary px-5 py-3 text-primary-foreground focus:not-sr-only"
        >
          Skip to content
        </a>
        <header className="border-b border-border bg-card">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 p-5 sm:px-8">
            <ProductBrand />
            <div className="flex flex-wrap items-center gap-3">
              <Badge variant={"outline"}>UI preview</Badge>
              {actor && (
                <Button
                  onClick={() => {
                    try {
                      ownerSetup.dispatch({ type: "previewActor", id: null });
                      router.push("/sign-in");
                    } catch (cause) {
                      setError(
                        cause instanceof Error
                          ? cause.message
                          : "Unable to leave the preview. Try again.",
                      );
                    }
                  }}
                  variant={"ghost"}
                >
                  Sign out
                </Button>
              )}
            </div>
          </div>
        </header>
        <main id="workspace-content" className="mx-auto max-w-6xl px-5 py-8 sm:px-8 lg:py-12">
          <AuthActionError message={error} />
          {storageIssue && (
            <NativeM3Alert variant={"tertiary"} role={"status"}>
              <NativeM3AlertDescription>{storageIssue}</NativeM3AlertDescription>
            </NativeM3Alert>
          )}
          {!state || !actor ? (
            <div className="mx-auto max-w-lg py-12">
              <h1 className="text-headline-large font-bold">
                {state ? "Sign in to your workspace" : "Your food business starts with you"}
              </h1>
              <p className="mt-4 text-sm/6 text-muted-foreground">
                {state
                  ? "Your setup is still saved in this browser. Return to sign-in to continue."
                  : "Create an owner account and add your business details. Your workspace will start with your own menu, tables and team."}
              </p>
              <Button nativeButton={false} render={<Link href={state ? "/sign-in" : "/sign-up"} />}>
                {state ? "Sign in" : "Create owner account"}
                <Icon name="arrow_forward" aria-hidden="true" />
              </Button>
            </div>
          ) : actor.role !== "owner" ? (
            <StaffEmptyWorkspace state={state} actorId={actor.id} />
          ) : (
            <>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <h1 className="text-headline-large font-bold wrap-anywhere">
                    {state.profile.name || "Your business setup"}
                  </h1>
                  <p className="mt-3 text-body-medium wrap-anywhere text-muted-foreground">
                    {state.profile.outlet} · {state.profile.ownerName || state.owner.name} ·{" "}
                    {state.profile.currency}
                  </p>
                </div>
                <Button
                  nativeButton={false}
                  render={
                    <Link
                      href={state.completed ? "/onboarding?step=review" : ownerDestination(state)}
                    />
                  }
                  variant={"outline"}
                >
                  {state.completed ? "Review setup" : "Continue setup"}
                  <Icon name="arrow_forward" aria-hidden="true" />
                </Button>
              </div>
              <nav
                aria-label="Your business workspace"
                className="mt-8 flex gap-2 overflow-x-auto border-b border-border pb-4"
              >
                <Button
                  nativeButton={false}
                  render={
                    <Link
                      href="/workspace"
                      aria-current={section === "overview" ? "page" : undefined}
                    />
                  }
                  variant={section === "overview" ? "secondary" : "ghost"}
                >
                  Overview
                </Button>
                <Button
                  nativeButton={false}
                  render={<Link href="/onboarding?step=menu" />}
                  variant={"ghost"}
                >
                  Menu
                </Button>
                <Button
                  nativeButton={false}
                  render={<Link href="/onboarding?step=tables" />}
                  variant={"ghost"}
                >
                  Tables
                </Button>
                <Button
                  nativeButton={false}
                  render={
                    <Link
                      href="/workspace/team"
                      aria-current={section === "team" ? "page" : undefined}
                    />
                  }
                  variant={section === "team" ? "secondary" : "ghost"}
                >
                  Team & access <AdminActivityBadge group="team" />
                </Button>
                <Button
                  nativeButton={false}
                  render={<Link href="/onboarding?step=restaurant" />}
                  variant={"ghost"}
                >
                  Business
                </Button>
              </nav>
              {section === "team" ? (
                state.emailStep === "preview-confirmed" ? (
                  <OwnerTeamAccess state={state} />
                ) : (
                  <NativeM3Alert variant={"default"} role={"status"}>
                    <NativeM3AlertTitle>{"Complete the email step first"}</NativeM3AlertTitle>
                    <NativeM3AlertDescription>
                      <Link
                        href="/verify-email"
                        className="inline-flex min-h-11 items-center font-semibold underline"
                      >
                        Continue email verification preview
                      </Link>
                    </NativeM3AlertDescription>
                  </NativeM3Alert>
                )
              ) : (
                <OwnerOverview state={state} />
              )}
            </>
          )}
        </main>
        <footer className="mx-auto max-w-6xl px-5 py-6 text-xs/5 text-muted-foreground sm:px-8">
          Your setup is browser-local and separate from the sample restaurant. Live authentication,
          QR ordering and payment services are not connected.
        </footer>
      </div>
    </ActivityProvider>
  );
}

function OwnerOverview({ state }: { state: OwnerSetupState }) {
  const steps = [
    {
      title: "Business details",
      description: state.profile.name || "Add your business details",
      href: "/onboarding?step=restaurant",
      done: !!state.profile.name && !!state.profile.address,
      icon: "assignment",
    },
    {
      title: "Your menu",
      description: (
        <>
          <SetupValue value={state.menu.length} /> menu items saved
        </>
      ),
      href: "/onboarding?step=menu",
      done: !!state.menu.length,
      icon: "chef_hat",
    },
    {
      title: "Tables",
      description: (
        <>
          <SetupValue value={state.tables.length} /> tables saved
        </>
      ),
      href: "/onboarding?step=tables",
      done: !!state.tables.length,
      icon: "table_restaurant",
    },
    {
      title: "Team access",
      description: (
        <>
          <SetupValue value={state.staff.length - 1} /> staff members · create personal setup links
        </>
      ),
      href: "/workspace/team",
      done: state.staff.some((member) => member.id !== state.id && member.accessReady),
      icon: "group",
    },
  ];
  return (
    <div className="mt-8 grid min-w-0 items-start gap-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(18rem,1fr)]">
      <NativeM3Card variant={"outlined"}>
        <NativeM3CardContent>
          <h2 className="text-headline-small font-bold">Get ready for your first service</h2>
          <p className="mt-3 text-sm/6 text-muted-foreground">
            Welcome, {state.owner.name.split(/\s+/)[0]}. Your setup is saved. Finish the essentials
            at your own pace.
          </p>
          <ul className="mt-6 divide-y divide-border">
            {steps.map(({ icon: iconName, ...step }) => (
              <li key={step.title}>
                <Link
                  href={step.href}
                  className="flex min-h-24 items-center gap-4 rounded-md px-2 py-5 outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Icon
                    name={iconName}
                    aria-hidden="true"
                    className="size-5 shrink-0 text-primary"
                  />
                  <div className="min-w-0 flex-1">
                    <h3 className="text-label-large font-semibold">
                      {step.title}{" "}
                      {step.title === "Team access" && <AdminActivityBadge group="team" />}
                    </h3>
                    <p className="mt-2 text-body-medium wrap-anywhere text-muted-foreground">
                      {step.description}
                    </p>
                  </div>
                  {step.done ? (
                    <Icon
                      name="check"
                      aria-label="Saved"
                      className="size-5 shrink-0 text-on-secondary-container"
                    />
                  ) : (
                    <Icon name="arrow_forward" aria-hidden="true" className="size-5 shrink-0" />
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </NativeM3CardContent>
      </NativeM3Card>
      <div className="grid gap-6">
        <NativeM3Card variant={"outlined"}>
          <NativeM3CardContent>
            <Icon name="receipt_long" aria-hidden="true" className="size-8 text-muted-foreground" />
            <h2 className="mt-5 text-title-large font-bold">No orders yet</h2>
            <p className="mt-3 text-sm/6 text-muted-foreground">
              Your orders will appear here once your restaurant is connected and ready to welcome
              guests. Sample orders stay in the separate demo.
            </p>
            <Button nativeButton={false} render={<Link href="/demo" />} variant={"outline"}>
              Explore sample role panels
              <Icon name="arrow_forward" aria-hidden="true" />
            </Button>
          </NativeM3CardContent>
        </NativeM3Card>
        <NativeM3Alert variant={"info"} role={"status"}>
          <NativeM3AlertTitle>{"Setup saved · Live service not enabled"}</NativeM3AlertTitle>
          <NativeM3AlertDescription>
            This workspace demonstrates first-time setup. Verified owner access, table QR activation
            and payment confirmation must be connected before taking real orders.
          </NativeM3AlertDescription>
        </NativeM3Alert>
      </div>
    </div>
  );
}

function StaffEmptyWorkspace({ state, actorId }: { state: OwnerSetupState; actorId: string }) {
  const actor = state.staff.find((member) => member.id === actorId)!;
  const role = adminStaffRoles.find((entry) => entry.value === actor.role)!;
  return (
    <div className="max-w-3xl">
      <h1 className="text-headline-large font-bold">{role.label} workspace</h1>
      <p className="mt-3 text-body-medium wrap-anywhere text-muted-foreground">
        {state.profile.name} · {state.profile.outlet} · {actor.name}
      </p>
      <NativeM3Card variant={"outlined"}>
        <NativeM3CardContent>
          <Icon name="assignment" aria-hidden="true" className="size-8 text-primary" />
          <h2 className="mt-5 text-headline-small font-bold">
            Your service workspace is ready to connect
          </h2>
          <p className="mt-3 text-sm/6 text-muted-foreground">
            {role.description}. Live work will appear here when the restaurant service is connected.
            Your account’s role is assigned by the restaurant owner.
          </p>
          <Button nativeButton={false} render={<Link href={role.href} />} variant={"outline"}>
            Explore the sample {role.label.toLowerCase()} workspace
            <Icon name="arrow_forward" aria-hidden="true" />
          </Button>
        </NativeM3CardContent>
      </NativeM3Card>
    </div>
  );
}

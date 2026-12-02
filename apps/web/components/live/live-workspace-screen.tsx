"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  Alert as NativeM3Alert,
  AlertDescription as NativeM3AlertDescription,
  AlertTitle as NativeM3AlertTitle,
} from "@workspace/ui/components/m3e/alert";
import { Badge } from "@workspace/ui/components/m3e/badge";
import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Typography } from "@workspace/ui/components/m3e/typography";

import { signOutAction } from "@/lib/auth/actions";
import { type LiveWorkspace } from "@/lib/live/workspace-model";

import { BusinessMoneyValue } from "@/components/owner/business-money-value";
import { SetupValue } from "@/components/owner/owner-setup-fields";
import { ProductBrand } from "@/components/public/product-brand";

import { businessCountries, businessTypes } from "@/data/static/business-locales";

function LiveSignOut() {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  return (
    <div>
      <Button
        onClick={() =>
          startTransition(async () => {
            const result = await signOutAction();
            if (result?.message) setError(result.message);
          })
        }
        variant={"ghost"}
        disabled={pending || pending}
        aria-busy={pending}
      >
        {pending ? "Signing out" : <>Sign out</>}
      </Button>
      {error && (
        <p role="alert" className="text-body-small text-on-error-container">
          {error}
        </p>
      )}
    </div>
  );
}
export function LiveWorkspaceLoadError() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <main className="mx-auto max-w-2xl space-y-6 p-5 py-12 sm:p-8">
      <Typography as="h1" variant="H2">
        We couldn’t load your business
      </Typography>
      <NativeM3Alert variant={"destructive"} role={"status"}>
        <NativeM3AlertDescription>
          Your saved setup is still in your account. Reconnect, then try again.
        </NativeM3AlertDescription>
      </NativeM3Alert>
      <div className="flex gap-3">
        <Button
          onClick={() => startTransition(() => router.refresh())}
          disabled={pending}
          aria-busy={pending}
        >
          {pending ? "Trying again" : <>Try again</>}
        </Button>
        <LiveSignOut />
      </div>
    </main>
  );
}
export function LiveWorkspaceScreen({
  workspace,
  section = "overview",
}: {
  workspace: LiveWorkspace | null;
  section?: string;
}) {
  const business = workspace?.restaurant;
  const owner = workspace?.member.role === "owner";
  return (
    <div className="min-h-dvh bg-background">
      <a
        href="#live-workspace"
        className="sr-only fixed top-3 left-3 z-50 rounded-full bg-primary px-5 py-3 text-primary-foreground focus:not-sr-only"
      >
        Skip to workspace
      </a>
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 p-5 sm:px-8">
          <ProductBrand />
          <LiveSignOut />
        </div>
      </header>
      <main id="live-workspace" className="mx-auto grid max-w-6xl gap-8 p-5 sm:px-8 sm:py-10">
        {!workspace || !business ? (
          <>
            <h1 className="text-headline-large font-bold">Your food business starts here</h1>
            <Button nativeButton={false} render={<Link href="/onboarding" />}>
              Set up my business
              <Icon name="arrow_forward" aria-hidden="true" />
            </Button>
          </>
        ) : (
          <>
            <div className="flex flex-wrap items-start justify-between gap-5">
              <div className="min-w-0">
                <h1 className="text-headline-large font-bold wrap-anywhere">
                  {business.name || "Your business setup"}
                </h1>
                <p className="mt-3 text-body-medium text-muted-foreground">
                  {business.outlet} · {workspace.member.name} · {workspace.member.role}
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Badge variant={"outline"}>
                    {businessTypes.find((type) => type.value === business.businessType)?.label ||
                      "Food business"}
                  </Badge>
                  <Badge variant={"outline"}>
                    {businessCountries.find((country) => country.value === business.country)?.label}
                  </Badge>
                  <Badge variant={"secondary"}>{business.currency}</Badge>
                </div>
              </div>
              {owner && (
                <Button
                  nativeButton={false}
                  render={
                    <Link
                      href={
                        business.setupCompletedAt
                          ? "/onboarding?step=review"
                          : `/onboarding?step=${business.onboardingStep}`
                      }
                    />
                  }
                >
                  {business.setupCompletedAt ? "Review setup" : "Continue setup"}
                  <Icon name="arrow_forward" aria-hidden="true" />
                </Button>
              )}
            </div>
            <nav
              aria-label="Business workspace"
              className="flex flex-wrap gap-2 border-b border-border pb-4"
            >
              <Button
                nativeButton={false}
                render={<Link href="/workspace?setup=saved" />}
                variant={section === "overview" ? "secondary" : "ghost"}
              >
                Overview
              </Button>
              {owner && (
                <Button
                  nativeButton={false}
                  render={<Link href="/workspace/team" />}
                  variant={section === "team" ? "secondary" : "ghost"}
                >
                  Team & access
                </Button>
              )}
            </nav>
            <NativeM3Alert variant={"info"} role={"status"}>
              {<Icon name="lock" aria-hidden="true" className="size-5" />}
              <NativeM3AlertTitle>{"Setup saved · Live service not activated"}</NativeM3AlertTitle>
              <NativeM3AlertDescription>
                Your business details are saved to your account. Ordering, staff invitations and
                payment collection will become available after service activation and verification.
              </NativeM3AlertDescription>
            </NativeM3Alert>
            {section === "team" ? (
              <section>
                <h2 className="text-headline-small font-bold">Your team</h2>
                <ul className="mt-5 divide-y divide-border">
                  {workspace.team.map((member) => (
                    <li key={member.id} className="py-5">
                      <h3 className="text-label-large font-bold">{member.name}</h3>
                      <p className="mt-2 text-body-medium text-muted-foreground">
                        {member.email} · {member.role}
                      </p>
                    </li>
                  ))}
                </ul>
                <p className="mt-4 text-body-medium text-muted-foreground">
                  Personal staff invitations are not enabled yet. Separate role panels will follow
                  each team member’s assigned access.
                </p>
              </section>
            ) : owner ? (
              <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
                <section>
                  <h2 className="text-headline-small font-bold">Your starting setup</h2>
                  <ul className="mt-5 divide-y divide-border border-y border-border">
                    {[
                      {
                        title: "Business details",
                        description: business.email || "Add your contact details",
                        step: "restaurant",
                      },
                      {
                        title: "Menu",
                        description: (
                          <>
                            <SetupValue value={workspace.menu.length} /> items saved in{" "}
                            {business.currency}
                          </>
                        ),
                        step: "menu",
                      },
                      {
                        title: "Tables",
                        description: (
                          <>
                            <SetupValue value={workspace.tables.length} /> tables with individual
                            capacities
                          </>
                        ),
                        step: "tables",
                      },
                    ].map((row) => (
                      <li key={row.step}>
                        <Link
                          href={`/onboarding?step=${row.step}`}
                          className="flex min-h-24 items-center justify-between gap-5 rounded-md py-5 outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <span>
                            <span className="block text-title-large font-bold">{row.title}</span>
                            <span className="mt-2 block text-body-medium text-muted-foreground">
                              {row.description}
                            </span>
                          </span>
                          <Icon
                            name="arrow_forward"
                            aria-hidden="true"
                            className="size-5 shrink-0"
                          />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
                <section>
                  <h2 className="text-title-large font-bold">Your menu at a glance</h2>
                  {workspace.menu.length ? (
                    <ul className="mt-4 divide-y divide-border">
                      {workspace.menu.slice(0, 5).map((item) => (
                        <li
                          key={item.id}
                          className="flex flex-wrap justify-between gap-3 py-4 text-body-medium"
                        >
                          <span className="min-w-0 flex-1 basis-40 wrap-anywhere">{item.name}</span>
                          <BusinessMoneyValue amount={item.price} currency={business.currency} />
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-4 text-body-medium text-muted-foreground">
                      Your saved items will appear here. Add your first item from the menu step
                      whenever you’re ready.
                    </p>
                  )}
                </section>
              </div>
            ) : (
              <section>
                <h2 className="text-headline-small font-bold">Your role panel</h2>
                <p className="mt-4 text-body-medium text-muted-foreground">
                  Your {workspace.member.role} panel will become available when your business
                  activates service.
                </p>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}

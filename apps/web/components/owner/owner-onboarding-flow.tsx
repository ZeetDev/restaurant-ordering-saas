"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { IconArrowLeft, IconArrowRight, IconCheck, IconTrash } from "@tabler/icons-react";
import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import { FormValidationSummary } from "@workspace/ui/components/form-validation-summary";
import { Notice } from "@workspace/ui/components/notice";
import { Skeleton } from "@workspace/ui/components/skeleton";
import { formatMoney } from "@workspace/ui/lib/currency";

import { effectiveStaffResponsibilities, validateStaffDraft } from "@/lib/admin-access";
import {
  type OwnerSetupCommand,
  type OwnerSetupState,
  ownerStep,
  validateOwnerMenu,
  validateOwnerRestaurant,
  validateOwnerTables,
} from "@/lib/owner-onboarding";
import { ownerSetup } from "@/lib/owner-setup-store";
import { useOwnerSetup } from "@/lib/use-owner-setup";

import { AdminStaffResponsibilities } from "@/components/admin/admin-staff-responsibilities";
import { AdminSelect } from "@/components/admin/admin-ui";
import { AuthActionError } from "@/components/auth/auth-field";
import { WorkspacePreference } from "@/components/service/workspace-preference";

import { adminStaffRoles, staffServiceResponsibilities } from "@/data/static/admin-staff";
import { type OwnerSetupStep, ownerSetupSteps } from "@/data/static/owner-onboarding";

import { OwnerField, SetupValue } from "./owner-setup-fields";
import { OwnerSetupFrame } from "./owner-setup-frame";

export function OwnerOnboardingFlow({ requestedStep }: { requestedStep: string }) {
  const { state, ready, storageIssue } = useOwnerSetup();
  if (!ready)
    return (
      <OwnerSetupFrame>
        <div role="status" aria-label="Loading restaurant setup" className="grid gap-5">
          <Skeleton className="h-16" />
          <Skeleton className="h-96" />
        </div>
      </OwnerSetupFrame>
    );
  if (state && state.previewActorId !== state.id)
    return (
      <OwnerSetupFrame>
        <div className="mx-auto max-w-lg py-12">
          <h1 className="text-display font-bold">Owner access is needed here</h1>
          <p className="mt-4 text-sm/6 text-muted-foreground">
            Restaurant setup and staff access are managed by the owner. Return to sign-in to switch
            preview accounts.
          </p>
          <Button className="mt-6" nativeButton={false} render={<Link href="/sign-in" />}>
            Back to sign in
          </Button>
        </div>
      </OwnerSetupFrame>
    );
  if (!state || state.emailStep !== "preview-confirmed")
    return (
      <OwnerSetupFrame>
        <div className="mx-auto max-w-lg py-12">
          <h1 className="text-display font-bold">
            {state ? "Continue with email verification" : "Start with your owner account"}
          </h1>
          <p className="mt-4 text-sm/6 text-muted-foreground">
            {state
              ? "Your account setup is saved. Complete the email step before adding restaurant details."
              : "Create an owner account to begin your restaurant setup."}
          </p>
          <Button
            className="mt-6"
            nativeButton={false}
            render={<Link href={state ? "/verify-email" : "/sign-up"} />}
          >
            Continue
            <IconArrowRight aria-hidden="true" />
          </Button>
        </div>
      </OwnerSetupFrame>
    );
  const current = ownerStep(state, requestedStep);
  const canExplore = !Object.keys(validateOwnerRestaurant(state.profile)).length;
  return (
    <OwnerSetupFrame>
      {storageIssue && (
        <Notice tone="warning" className="mb-6">
          {storageIssue}
        </Notice>
      )}
      <div className="grid min-w-0 gap-8 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-16">
        <nav aria-label="Restaurant setup progress">
          <ol className="flex gap-2 overflow-x-auto pb-2 lg:grid lg:gap-2">
            {ownerSetupSteps.map((step) => (
              <li key={step.id} className="shrink-0">
                <Button
                  variant={current === step.id ? "secondary" : "ghost"}
                  nativeButton={false}
                  render={
                    <Link
                      href={`/onboarding?step=${step.id}`}
                      aria-current={current === step.id ? "step" : undefined}
                    />
                  }
                  disabled={!canExplore && step.id !== "restaurant"}
                  className="justify-start lg:w-full"
                >
                  {step.label}
                  {((step.id === "restaurant" && canExplore) ||
                    (step.id === "menu" && !!state.menu.length) ||
                    (step.id === "tables" && !!state.tables.length) ||
                    (step.id === "team" && state.staff.length > 1)) && (
                    <IconCheck aria-hidden="true" className="ml-auto" />
                  )}
                </Button>
              </li>
            ))}
          </ol>
          <p className="mt-5 hidden text-xs/5 text-muted-foreground lg:block">
            Your changes are saved as you go. Menu, tables and team setup can be finished later.
          </p>
        </nav>
        <div className="max-w-2xl min-w-0">
          <StepContent key={current} state={state} step={current} />
        </div>
      </div>
    </OwnerSetupFrame>
  );
}

function useSetupForm() {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submission, setSubmission] = useState(0);
  const [error, setError] = useState("");
  function validate(next: Record<string, string | undefined>) {
    const filtered = Object.fromEntries(
      Object.entries(next).filter((entry): entry is [string, string] => !!entry[1]),
    );
    setErrors(filtered);
    setError("");
    if (Object.keys(filtered).length) {
      setSubmission((previous) => previous + 1);
      return false;
    }
    return true;
  }
  function run(command: OwnerSetupCommand, revision?: number) {
    try {
      ownerSetup.dispatch(command, revision);
      setErrors({});
      setError("");
      return true;
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Unable to save your setup. Your details are preserved.",
      );
      return false;
    }
  }
  function change(command: OwnerSetupCommand) {
    run(command);
  }
  return { errors, submission, error, validate, run, change };
}

function StepContent({ state, step }: { state: OwnerSetupState; step: OwnerSetupStep }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus();
  }, []);
  const entry = ownerSetupSteps.find((item) => item.id === step)!;
  return (
    <>
      <div className="mb-8">
        <h1
          ref={heading}
          tabIndex={-1}
          className="text-display font-bold tracking-tight text-balance outline-none"
        >
          {entry.title}
        </h1>
        <p className="mt-3 text-sm/6 text-muted-foreground">{entry.description}</p>
      </div>
      {step === "restaurant" ? (
        <RestaurantStep state={state} />
      ) : step === "menu" ? (
        <MenuStep state={state} />
      ) : step === "tables" ? (
        <TablesStep state={state} />
      ) : step === "team" ? (
        <TeamStep state={state} />
      ) : (
        <ReviewStep state={state} />
      )}
    </>
  );
}

function useStepNavigation(form: ReturnType<typeof useSetupForm>) {
  const router = useRouter();
  return (from: OwnerSetupStep, skip = false) => {
    if (form.run({ type: "continue", from, skip }, ownerSetup.getSnapshot()?.revision))
      router.push(`/onboarding?step=${ownerSetup.getSnapshot()!.step}`);
  };
}

function RestaurantStep({ state }: { state: OwnerSetupState }) {
  const form = useSetupForm();
  const next = useStepNavigation(form);
  return (
    <form
      noValidate
      className="grid gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        if (form.validate(validateOwnerRestaurant(state.profile))) next("restaurant");
      }}
    >
      <AuthActionError message={form.error} />
      <FormValidationSummary
        errors={form.errors}
        prefix="restaurant"
        submission={form.submission}
      />
      <OwnerField
        id="restaurant-name"
        label="Restaurant name"
        autoComplete="organization"
        maxLength={80}
        required
        value={state.profile.name}
        error={form.errors.name}
        onChange={(event) =>
          form.change({ type: "profileDraft", patch: { name: event.target.value } })
        }
      />
      <OwnerField
        id="restaurant-outlet"
        label="Outlet name"
        maxLength={80}
        required
        value={state.profile.outlet}
        error={form.errors.outlet}
        hint="For example, Main Outlet or your neighborhood name."
        onChange={(event) =>
          form.change({ type: "profileDraft", patch: { outlet: event.target.value } })
        }
      />
      <OwnerField
        id="restaurant-phone"
        label="Restaurant phone"
        type="tel"
        autoComplete="tel"
        maxLength={40}
        required
        value={state.profile.phone}
        error={form.errors.phone}
        onChange={(event) =>
          form.change({ type: "profileDraft", patch: { phone: event.target.value } })
        }
      />
      <OwnerField
        id="restaurant-address"
        label="Restaurant address"
        multiline
        maxLength={240}
        required
        value={state.profile.address}
        error={form.errors.address}
        onChange={(event) =>
          form.change({ type: "profileDraft", patch: { address: event.target.value } })
        }
      />
      <p className="text-caption text-muted-foreground">
        Currency: INR (₹) · Time zone: Asia/Kolkata. This UI currently supports one outlet.
      </p>
      <WorkspacePreference
        restaurantId={`owner-onboarding:${state.id}`}
        userId={state.id}
        role="owner"
      />
      <div className="mt-3 flex flex-wrap gap-3 border-t border-border pt-6">
        <Button type="submit" size="lg">
          Save & continue
          <IconArrowRight aria-hidden="true" />
        </Button>
      </div>
    </form>
  );
}

function MenuStep({ state }: { state: OwnerSetupState }) {
  const form = useSetupForm();
  const next = useStepNavigation(form);
  return (
    <>
      <AuthActionError message={form.error} />
      <form
        noValidate
        className="grid gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          if (form.validate(validateOwnerMenu(state.menuDraft)))
            form.run({ type: "menuAdd", id: crypto.randomUUID() }, state.revision);
        }}
      >
        <FormValidationSummary errors={form.errors} prefix="menu" submission={form.submission} />
        <OwnerField
          id="menu-name"
          label="Item name"
          maxLength={80}
          required
          value={state.menuDraft.name}
          error={form.errors.name}
          onChange={(event) =>
            form.change({ type: "menuDraft", patch: { name: event.target.value } })
          }
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <OwnerField
            id="menu-category"
            label="Category"
            maxLength={60}
            required
            value={state.menuDraft.category}
            error={form.errors.category}
            hint="For example, Main course or Drinks."
            onChange={(event) =>
              form.change({ type: "menuDraft", patch: { category: event.target.value } })
            }
          />
          <OwnerField
            id="menu-price"
            label="Price (₹)"
            inputMode="decimal"
            maxLength={12}
            required
            value={state.menuDraft.price}
            error={form.errors.price}
            onChange={(event) =>
              form.change({ type: "menuDraft", patch: { price: event.target.value } })
            }
          />
        </div>
        <Button type="submit" variant="outline" className="w-fit">
          Add to menu
        </Button>
      </form>
      {!!state.menu.length && (
        <section className="mt-8 border-t border-border pt-6" aria-labelledby="saved-menu">
          <h2 id="saved-menu" className="text-heading font-bold">
            Your menu · <SetupValue value={state.menu.length} /> items
          </h2>
          <ul className="mt-3 divide-y divide-border">
            {state.menu.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-3 py-4">
                <div className="min-w-0">
                  <p className="text-label font-semibold wrap-anywhere">{item.name}</p>
                  <p className="mt-1 text-caption wrap-anywhere text-muted-foreground">
                    {item.category} · {formatMoney(item.price)}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Remove ${item.name} from the setup menu`}
                  onClick={() => form.run({ type: "menuRemove", id: item.id }, state.revision)}
                >
                  <IconTrash aria-hidden="true" />
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <StepActions
        back="restaurant"
        onContinue={() => next("menu")}
        onSkip={() => next("menu", true)}
      />
    </>
  );
}

function TablesStep({ state }: { state: OwnerSetupState }) {
  const form = useSetupForm();
  const next = useStepNavigation(form);
  return (
    <>
      <AuthActionError message={form.error} />
      <form
        noValidate
        className="grid gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          if (
            form.validate(validateOwnerTables(state.tablesDraft)) &&
            form.run({ type: "tablesSave" }, state.revision)
          )
            next("tables");
        }}
      >
        <FormValidationSummary errors={form.errors} prefix="tables" submission={form.submission} />
        <div className="grid gap-5 sm:grid-cols-2">
          <OwnerField
            id="tables-count"
            label="Number of tables"
            inputMode="numeric"
            maxLength={3}
            required
            value={state.tablesDraft.count}
            error={form.errors.count}
            hint="Start with 1–100 tables."
            onChange={(event) =>
              form.change({ type: "tablesDraft", patch: { count: event.target.value } })
            }
          />
          <OwnerField
            id="tables-seats"
            label="Seats per table"
            inputMode="numeric"
            maxLength={2}
            required
            value={state.tablesDraft.seats}
            error={form.errors.seats}
            hint="Use 1–30 seats per table."
            onChange={(event) =>
              form.change({ type: "tablesDraft", patch: { seats: event.target.value } })
            }
          />
        </div>
        <Notice title="A simple starting point">
          Tables will be numbered from 1. You can come back and adjust the setup before service. QR
          activation and live visits require the connected restaurant service.
        </Notice>
        {!!state.tables.length && (
          <p className="text-body">
            <SetupValue value={state.tables.length} /> tables saved.
          </p>
        )}
        <div className="mt-3 flex flex-wrap gap-3 border-t border-border pt-6">
          <Button type="submit" size="lg">
            Save tables & continue
            <IconArrowRight aria-hidden="true" />
          </Button>
          <Button type="button" variant="ghost" onClick={() => next("tables", true)}>
            Do this later
          </Button>
          <Button
            type="button"
            variant="outline"
            nativeButton={false}
            render={<Link href="/onboarding?step=menu" />}
          >
            <IconArrowLeft aria-hidden="true" />
            Back
          </Button>
        </div>
      </form>
    </>
  );
}

function TeamStep({ state }: { state: OwnerSetupState }) {
  const form = useSetupForm();
  const next = useStepNavigation(form);
  return (
    <>
      <AuthActionError message={form.error} />
      <Notice className="mb-6" title="Your Owner account is already included">
        {state.owner.name} · {state.owner.email}. Add staff individually. They’ll choose their own
        password using a personal setup link.
      </Notice>
      <form
        noValidate
        className="grid gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          if (form.validate(validateStaffDraft(state.staffDraft, state.staff)))
            form.run({ type: "staffAdd", id: crypto.randomUUID() }, state.revision);
        }}
      >
        <FormValidationSummary errors={form.errors} prefix="team" submission={form.submission} />
        <OwnerField
          id="team-name"
          label="Staff member’s full name"
          autoComplete="off"
          maxLength={80}
          required
          value={state.staffDraft.name}
          error={form.errors.name}
          onChange={(event) =>
            form.change({ type: "staffDraft", patch: { name: event.target.value } })
          }
        />
        <OwnerField
          id="team-contact"
          label="Their email or phone"
          autoComplete="off"
          maxLength={120}
          required
          value={state.staffDraft.contact}
          error={form.errors.contact}
          onChange={(event) =>
            form.change({ type: "staffDraft", patch: { contact: event.target.value } })
          }
        />
        <AdminSelect
          id="team-role"
          label="Primary role"
          value={state.staffDraft.role}
          onChange={(value) =>
            form.change({
              type: "staffDraft",
              patch: {
                role: value as OwnerSetupState["staffDraft"]["role"],
                responsibilities: undefined,
              },
            })
          }
          options={adminStaffRoles.filter((role) => role.value !== "owner")}
          invalid={!!form.errors.role}
        />
        <AdminStaffResponsibilities
          id="team-responsibilities"
          draft={state.staffDraft}
          error={form.errors.responsibilities}
          onChange={(responsibilities) =>
            form.change({ type: "staffDraft", patch: { responsibilities } })
          }
        />
        <Button type="submit" variant="outline" className="w-fit">
          Add team member
        </Button>
      </form>
      {state.staff.length > 1 && (
        <section className="mt-8 border-t border-border pt-6" aria-labelledby="saved-team">
          <h2 id="saved-team" className="text-heading font-bold">
            Your team
          </h2>
          <ul className="mt-3 divide-y divide-border">
            {state.staff
              .filter((member) => member.id !== state.id)
              .map((member) => (
                <li
                  key={member.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-4"
                >
                  <div className="min-w-0">
                    <p className="text-label font-semibold wrap-anywhere">{member.name}</p>
                    <p className="mt-1 text-caption wrap-anywhere text-muted-foreground">
                      {member.contact} ·{" "}
                      {adminStaffRoles.find((role) => role.value === member.role)?.label}
                    </p>
                    <p className="mt-1 text-caption wrap-anywhere text-muted-foreground">
                      {staffServiceResponsibilities
                        .filter((duty) =>
                          effectiveStaffResponsibilities(member).includes(duty.value),
                        )
                        .map((duty) => duty.label)
                        .join(" · ")}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={member.accessReady ? "success" : "neutral"}>
                      {member.accessReady ? "Setup completed" : "Setup pending"}
                    </Badge>
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      aria-label={`Remove ${member.name} from setup`}
                      onClick={() =>
                        form.run({ type: "staffRemove", id: member.id }, state.revision)
                      }
                    >
                      <IconTrash aria-hidden="true" />
                    </Button>
                  </div>
                </li>
              ))}
          </ul>
          <p className="mt-3 text-caption text-muted-foreground">
            No invitation was sent. Generate personal links from your workspace’s Team page.
          </p>
        </section>
      )}
      <StepActions
        back="tables"
        onContinue={() => next("team")}
        onSkip={() => next("team", true)}
      />
    </>
  );
}

function ReviewStep({ state }: { state: OwnerSetupState }) {
  const form = useSetupForm();
  const router = useRouter();
  return (
    <>
      <AuthActionError message={form.error} />
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-6">
        <div className="min-w-0">
          <h2 className="text-title font-bold wrap-anywhere">{state.profile.name}</h2>
          <p className="mt-2 text-body wrap-anywhere text-muted-foreground">
            {state.profile.outlet}
          </p>
          <p className="mt-3 text-body wrap-anywhere whitespace-pre-wrap text-muted-foreground">
            {state.profile.address}
          </p>
          <p className="mt-2 text-body">{state.profile.phone}</p>
        </div>
        <Button
          variant="outline"
          nativeButton={false}
          render={<Link href="/onboarding?step=restaurant" />}
        >
          Edit restaurant
        </Button>
      </div>
      <dl className="divide-y divide-border">
        {[
          {
            label: "Menu",
            count: state.menu.length,
            text: state.menu.length ? "items added" : "Add items before taking orders",
            step: "menu",
          },
          {
            label: "Tables",
            count: state.tables.length,
            text: state.tables.length ? "tables saved" : "Add tables before QR ordering",
            step: "tables",
          },
          {
            label: "Team",
            count: state.staff.length - 1,
            text:
              state.staff.length > 1
                ? "staff members added · invitations pending"
                : "You can invite staff later",
            step: "team",
          },
        ].map((item) => (
          <div key={item.label} className="flex flex-wrap items-center justify-between gap-3 py-5">
            <div>
              <dt className="text-label font-semibold">{item.label}</dt>
              <dd className="mt-2 text-body text-muted-foreground">
                <SetupValue value={item.count} /> {item.text}
              </dd>
            </div>
            <Button
              variant="ghost"
              nativeButton={false}
              render={<Link href={`/onboarding?step=${item.step}`} />}
            >
              Edit
              <IconArrowRight aria-hidden="true" />
            </Button>
          </div>
        ))}
      </dl>
      <Notice tone="info" className="mt-5" title="Your workspace starts empty">
        Your saved setup is separate from the sample restaurant. Live ordering, email verification
        and payments will need to be connected before service.
      </Notice>
      <div className="mt-8 flex flex-wrap gap-3 border-t border-border pt-6">
        <Button
          size="xl"
          onClick={() => {
            if (form.run({ type: "complete" }, state.revision)) router.push("/workspace");
          }}
        >
          Open my workspace
          <IconArrowRight aria-hidden="true" />
        </Button>
        <Button
          variant="outline"
          nativeButton={false}
          render={<Link href="/onboarding?step=team" />}
        >
          <IconArrowLeft aria-hidden="true" />
          Back
        </Button>
      </div>
    </>
  );
}

function StepActions({
  back,
  onContinue,
  onSkip,
}: {
  back: OwnerSetupStep;
  onContinue: () => void;
  onSkip: () => void;
}) {
  return (
    <div className="mt-8 flex flex-wrap gap-3 border-t border-border pt-6">
      <Button size="lg" onClick={onContinue}>
        Save & continue
        <IconArrowRight aria-hidden="true" />
      </Button>
      <Button variant="ghost" onClick={onSkip}>
        Do this later
      </Button>
      <Button
        variant="outline"
        nativeButton={false}
        render={<Link href={`/onboarding?step=${back}`} />}
      >
        <IconArrowLeft aria-hidden="true" />
        Back
      </Button>
    </div>
  );
}

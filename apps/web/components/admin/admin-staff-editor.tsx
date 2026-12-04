"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { useActivity, useActivityOpened } from "@workspace/ui/behavior/activity";
import { FormValidationSummary } from "@workspace/ui/behavior/form-validation-summary";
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
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Input } from "@workspace/ui/components/m3e/input";
import { Skeleton } from "@workspace/ui/components/m3e/skeleton";

import { effectiveStaffResponsibilities, validateStaffDraft } from "@/lib/admin-access";
import { localDemoMode } from "@/lib/deployment-mode";
import { restaurantPreview } from "@/lib/restaurant-preview";
import { useRestaurantPreview, useRestaurantPreviewReady } from "@/lib/use-restaurant-preview";

import { RestaurantPhoneField } from "@/components/auth/restaurant-phone-field";
import { DedicatedWorkspaceLink as Link } from "@/components/service/dedicated-workspace-link";
import { useOperationHref } from "@/components/service/operation-navigation";

import {
  adminCurrentStaffId,
  type AdminStaffDraft,
  adminStaffRoles,
  emptyAdminStaffDraft,
} from "@/data/static/admin-staff";

import { AdminActivityBadge } from "./admin-activity";
import { AdminConfirm } from "./admin-confirm";
import { useAdminEdits } from "./admin-preview-provider";
import { AdminRoleGuide } from "./admin-role-guide";
import { AdminStaffResponsibilities } from "./admin-staff-responsibilities";
import { AdminPanelHeading, AdminRule, AdminSelect } from "./admin-ui";
import { LocalStaffEditor } from "./local-staff-editor";

export function AdminStaffEditor({ id }: { id?: string }) {
  if (localDemoMode && id !== adminCurrentStaffId) return <LocalStaffEditor id={id} />;
  return <AdminStaffPreviewEditor id={id} />;
}

function AdminStaffPreviewEditor({ id }: { id?: string }) {
  const router = useRouter();
  const operationHref = useOperationHref();
  const state = useRestaurantPreview();
  const country = state.localOnboarding?.details?.country || "IN";
  const ready = useRestaurantPreviewReady();
  const { acknowledge } = useActivity();
  const { staffEdits, setStaffEdit, setFeedback } = useAdminEdits();
  const key = id ?? "new";
  const member = state.staff.find((entry) => entry.id === id);
  const session = staffEdits[key];
  const draft = session?.draft ?? member ?? emptyAdminStaffDraft;
  const revision = session?.revision ?? member?.revision ?? 0;
  const changedElsewhere = !!member && revision !== member.revision;
  const currentOwner = id === adminCurrentStaffId;
  const [errors, setErrors] = useState<ReturnType<typeof validateStaffDraft>>({});
  const [submission, setSubmission] = useState(0);
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState<"save" | "reload" | null>(null);
  useActivityOpened(ready && member ? [`staff:${member.id}`] : [], `staff-editor:${id}:${ready}`);
  function update(patch: Partial<AdminStaffDraft>) {
    setStaffEdit(key, {
      draft: {
        ...draft,
        ...patch,
        ...(patch.role && patch.role !== draft.role
          ? {
              responsibilities: undefined,
              panels:
                draft.panels && patch.role !== "owner"
                  ? [
                      patch.role,
                      ...draft.panels.filter(
                        (panel) => panel !== draft.role && panel !== patch.role,
                      ),
                    ]
                  : undefined,
            }
          : {}),
      },
      revision,
    });
    setError("");
    setErrors({});
  }
  function save() {
    try {
      const savedId = id ?? `staff-${crypto.randomUUID()}`;
      restaurantPreview.dispatch({
        type: "adminStaffSave",
        draft: { ...draft, id: savedId },
        expectedRevision: revision,
      });
      if (id) acknowledge([`staff:${id}`]);
      setStaffEdit(key, null);
      setConfirm(null);
      setError("");
      setFeedback(
        `${draft.name.trim()} saved in the staff preview. No live account or invitation was created.`,
      );
      if (!id) router.replace(operationHref(`/admin/staff/${savedId}/access`));
    } catch (cause) {
      setConfirm(null);
      setError(
        cause instanceof Error ? cause.message : "Unable to save. Your changes are preserved.",
      );
    }
  }
  function submit() {
    const next = validateStaffDraft(draft, state.staff, country);
    setErrors(next);
    setError("");
    if (Object.keys(next).length) {
      setSubmission((previous) => previous + 1);
      return;
    }
    if (
      member &&
      (draft.role !== member.role ||
        draft.active !== member.active ||
        JSON.stringify(effectiveStaffResponsibilities(draft)) !==
          JSON.stringify(effectiveStaffResponsibilities(member)))
    )
      setConfirm("save");
    else save();
  }
  if (!ready)
    return (
      <div className="grid gap-5" role="status" aria-label="Loading staff account">
        <Skeleton></Skeleton>
        <Skeleton></Skeleton>
      </div>
    );
  if (id && !member)
    return (
      <NativeM3Card variant={"outlined"}>
        <NativeM3CardContent>
          <AdminPanelHeading
            title="Staff account not found"
            description="This account is not in the current preview. Your other staff records are unchanged."
          />
          <Button nativeButton={false} render={<Link href="/admin/staff" />}>
            Back to staff
          </Button>
        </NativeM3CardContent>
      </NativeM3Card>
    );
  return (
    <div className="grid min-w-0 gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button nativeButton={false} render={<Link href="/admin/staff" />} variant={"ghost"}>
          <Icon name="arrow_back" aria-hidden="true" />
          Back to staff
        </Button>
        {member && <AdminActivityBadge ids={[`staff:${member.id}`]} interactive />}
      </div>
      <NativeM3Alert variant={"info"} role={"status"}>
        {<Icon name="info" className="size-5" />}
        <NativeM3AlertTitle>{"One person can cover several duties"}</NativeM3AlertTitle>
        <NativeM3AlertDescription>
          Choose a primary role and add the service responsibilities they handle. This is a
          configuration preview; real sign-in and session permissions are not connected.
        </NativeM3AlertDescription>
      </NativeM3Alert>
      {error && (
        <NativeM3Alert variant={"destructive"} role={"alert"}>
          <NativeM3AlertTitle>{"Account was not saved"}</NativeM3AlertTitle>
          <NativeM3AlertDescription>{error}</NativeM3AlertDescription>
        </NativeM3Alert>
      )}
      {changedElsewhere && (
        <NativeM3Alert variant={"tertiary"} role={"status"}>
          <NativeM3AlertTitle>{"This account changed elsewhere"}</NativeM3AlertTitle>
          <NativeM3AlertDescription>
            Your form is preserved. Review the latest account before saving.
            <div className="mt-3">
              <Button onClick={() => setConfirm("reload")} variant={"outline"}>
                Load latest account
              </Button>
            </div>
          </NativeM3AlertDescription>
        </NativeM3Alert>
      )}
      <div className="grid min-w-0 items-start gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(18rem,2fr)]">
        <NativeM3Card variant={"outlined"}>
          <NativeM3CardContent>
            <AdminPanelHeading
              title="Account details"
              description="Main Outlet · Individual sample account"
            >
              <Badge variant={"outline"}>{member ? "Editing account" : "New account"}</Badge>
            </AdminPanelHeading>
            <form
              noValidate
              onSubmit={(event) => {
                event.preventDefault();
                submit();
              }}
              className="grid gap-5"
            >
              <FormValidationSummary errors={errors} prefix="staff" submission={submission} />
              <label className="grid gap-2 text-label-large font-semibold" htmlFor="staff-name">
                Full name
                <Input
                  id="staff-name"
                  autoComplete="name"
                  value={draft.name}
                  maxLength={80}
                  required
                  aria-invalid={!!errors.name}
                  aria-describedby={errors.name ? "staff-name-error" : undefined}
                  onChange={(event) => update({ name: event.target.value })}
                ></Input>
                {errors.name && (
                  <span id="staff-name-error" className="text-body-small text-on-error-container">
                    {errors.name}
                  </span>
                )}
              </label>
              <RestaurantPhoneField
                id="staff-contact"
                label="Email or phone"
                country={country}
                allowEmail
                required
                value={draft.contact}
                error={errors.contact}
                onChange={(contact) => update({ contact })}
              />
              <div className="grid min-w-0 gap-5 sm:grid-cols-2">
                {currentOwner ? (
                  <div>
                    <p className="text-label-large font-semibold">Primary role</p>
                    <p className="mt-3 text-body-medium">Owner · Current account</p>
                  </div>
                ) : (
                  <AdminSelect
                    label="Primary role"
                    id="staff-role"
                    value={draft.role}
                    onChange={(value) => update({ role: value as AdminStaffDraft["role"] })}
                    options={adminStaffRoles}
                    invalid={!!errors.role}
                  />
                )}
                <AdminSelect
                  label="Outlet"
                  id="staff-outlet"
                  value={draft.outlet}
                  onChange={(value) => update({ outlet: value })}
                  options={[{ value: "main-outlet", label: "Main Outlet" }]}
                />
              </div>
              {!currentOwner && (
                <fieldset>
                  <legend className="text-label-large font-semibold">Quick role selection</legend>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {adminStaffRoles.map((role) => (
                      <Button
                        key={role.value}
                        type="button"
                        aria-pressed={draft.role === role.value}
                        onClick={() => update({ role: role.value })}
                        variant={draft.role === role.value ? "secondary" : "outline"}
                      >
                        {role.label}
                      </Button>
                    ))}
                  </div>
                </fieldset>
              )}
              <AdminStaffResponsibilities
                id="staff-responsibilities"
                draft={draft}
                error={errors.responsibilities}
                onChange={(responsibilities) => update({ responsibilities })}
              />
              {currentOwner ? (
                <NativeM3Alert variant={"default"} role={"status"}>
                  <NativeM3AlertTitle>{"Your Owner account stays active"}</NativeM3AlertTitle>
                  <NativeM3AlertDescription>
                    Role and status controls are protected for the account currently using this
                    preview.
                  </NativeM3AlertDescription>
                </NativeM3Alert>
              ) : (
                <AdminRule
                  label={draft.active ? "Account active" : "Account inactive"}
                  description="Intended sign-in status after real account setup is connected."
                  checked={draft.active}
                  onChange={(active) => update({ active })}
                />
              )}
              <section className="border-t border-border pt-5" aria-labelledby="staff-setup-title">
                <h3 id="staff-setup-title" className="text-title-large font-bold">
                  Sign-in setup
                </h3>
                <p className="mt-2 text-body-medium text-muted-foreground">
                  Save this person’s account, then generate their personal setup or reset link. They
                  enter their own password. No passwords are stored or displayed here.
                </p>
                <Button
                  type="button"
                  disabled={!member || !!session || !draft.active || changedElsewhere}
                  onClick={() => router.push(operationHref(`/admin/staff/${id}/access`))}
                  variant={"outline"}
                >
                  Manage sign-in access
                </Button>
                {!member && (
                  <p className="mt-2 text-body-small text-muted-foreground">
                    Creating the account takes you to access setup next.
                  </p>
                )}
                {!!session && (
                  <p className="mt-2 text-body-small text-muted-foreground">
                    Save your changes before previewing sign-in setup.
                  </p>
                )}
              </section>
              <div className="flex flex-wrap gap-3 border-t border-border pt-5">
                <Button type="submit" disabled={changedElsewhere}>
                  {member ? "Save staff changes" : "Create preview staff account"}
                </Button>
                {session && (
                  <Button type="button" onClick={() => setConfirm("reload")} variant={"outline"}>
                    Discard form changes
                  </Button>
                )}
              </div>
            </form>
          </NativeM3CardContent>
        </NativeM3Card>
        <NativeM3Card variant={"outlined"}>
          <NativeM3CardContent>
            <AdminRoleGuide role={draft.role} responsibilities={draft.responsibilities} />
          </NativeM3CardContent>
        </NativeM3Card>
      </div>
      <AdminConfirm
        open={confirm !== null}
        onOpenChange={(open) => {
          if (!open) setConfirm(null);
        }}
        title={confirm === "reload" ? "Discard this form’s changes?" : "Save access changes?"}
        description={
          confirm === "reload"
            ? "Discard the unsaved form and load the current preview account. Saved records remain available."
            : `${draft.name} will be ${draft.active ? "active" : "inactive"} with the ${adminStaffRoles.find((role) => role.value === draft.role)?.label} role and ${effectiveStaffResponsibilities(draft).join(", ") || "no additional"} service duties in this preview. Existing setup links are revoked when access details change. Live sessions and access are unchanged.`
        }
        action={confirm === "reload" ? "Discard and load latest" : "Save preview changes"}
        onConfirm={() => {
          if (confirm === "reload") {
            setStaffEdit(key, null);
            setErrors({});
            setError("");
            setConfirm(null);
          } else save();
        }}
      />
    </div>
  );
}

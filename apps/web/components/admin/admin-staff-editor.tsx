"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { IconArrowLeft, IconInfoCircle } from "@tabler/icons-react";
import { useActivity, useActivityOpened } from "@workspace/ui/components/activity";
import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import { FormValidationSummary } from "@workspace/ui/components/form-validation-summary";
import { Input } from "@workspace/ui/components/m3e/input";
import { Skeleton } from "@workspace/ui/components/m3e/skeleton";
import { Notice } from "@workspace/ui/components/notice";
import { Surface } from "@workspace/ui/components/surface";

import { effectiveStaffResponsibilities, validateStaffDraft } from "@/lib/admin-access";
import { restaurantPreview } from "@/lib/restaurant-preview";
import { useRestaurantPreview, useRestaurantPreviewReady } from "@/lib/use-restaurant-preview";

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

export function AdminStaffEditor({ id }: { id?: string }) {
  const router = useRouter();
  const operationHref = useOperationHref();
  const state = useRestaurantPreview();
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
        ...(patch.role && patch.role !== draft.role ? { responsibilities: undefined } : {}),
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
    const next = validateStaffDraft(draft, state.staff);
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
        <Skeleton className="h-16" />
        <Skeleton className="h-96" />
      </div>
    );
  if (id && !member)
    return (
      <Surface variant="flat">
        <AdminPanelHeading
          title="Staff account not found"
          description="This account is not in the current preview. Your other staff records are unchanged."
        />
        <Button nativeButton={false} render={<Link href="/admin/staff" />}>
          Back to staff
        </Button>
      </Surface>
    );
  return (
    <div className="grid min-w-0 gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="ghost" nativeButton={false} render={<Link href="/admin/staff" />}>
          <IconArrowLeft aria-hidden="true" />
          Back to staff
        </Button>
        {member && <AdminActivityBadge ids={[`staff:${member.id}`]} interactive />}
      </div>
      <Notice
        tone="info"
        title="One person can cover several duties"
        icon={<IconInfoCircle className="size-5" />}
      >
        Choose a primary role and add the service responsibilities they handle. This is a
        configuration preview; real sign-in and session permissions are not connected.
      </Notice>
      {error && (
        <Notice tone="error" role="alert" title="Account was not saved">
          {error}
        </Notice>
      )}
      {changedElsewhere && (
        <Notice tone="warning" title="This account changed elsewhere">
          Your form is preserved. Review the latest account before saving.
          <div className="mt-3">
            <Button variant="outline" onClick={() => setConfirm("reload")}>
              Load latest account
            </Button>
          </div>
        </Notice>
      )}
      <div className="grid min-w-0 items-start gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(18rem,2fr)]">
        <Surface variant="flat" className="min-w-0">
          <AdminPanelHeading
            title="Account details"
            description="Main Outlet · Individual sample account"
          >
            <Badge variant="neutral">{member ? "Editing account" : "New account"}</Badge>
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
            <label className="grid gap-2 text-label font-semibold" htmlFor="staff-name">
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
              />
              {errors.name && (
                <span id="staff-name-error" className="text-caption text-restaurant-error-ink">
                  {errors.name}
                </span>
              )}
            </label>
            <label className="grid gap-2 text-label font-semibold" htmlFor="staff-contact">
              Email or phone
              <Input
                id="staff-contact"
                value={draft.contact}
                maxLength={120}
                autoComplete="off"
                required
                aria-invalid={!!errors.contact}
                aria-describedby={errors.contact ? "staff-contact-error" : "staff-contact-help"}
                onChange={(event) => update({ contact: event.target.value })}
              />
              {errors.contact ? (
                <span id="staff-contact-error" className="text-caption text-restaurant-error-ink">
                  {errors.contact}
                </span>
              ) : (
                <span
                  id="staff-contact-help"
                  className="text-caption font-normal text-muted-foreground"
                >
                  Use an individual contact. No message is sent from this preview.
                </span>
              )}
            </label>
            <div className="grid min-w-0 gap-5 sm:grid-cols-2">
              {currentOwner ? (
                <div>
                  <p className="text-label font-semibold">Primary role</p>
                  <p className="mt-3 text-body">Owner · Current account</p>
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
                <legend className="text-label font-semibold">Quick role selection</legend>
                <div className="mt-3 flex flex-wrap gap-2">
                  {adminStaffRoles.map((role) => (
                    <Button
                      key={role.value}
                      type="button"
                      variant={draft.role === role.value ? "secondary" : "outline"}
                      aria-pressed={draft.role === role.value}
                      onClick={() => update({ role: role.value })}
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
              <Notice title="Your Owner account stays active">
                Role and status controls are protected for the account currently using this preview.
              </Notice>
            ) : (
              <AdminRule
                label={draft.active ? "Account active" : "Account inactive"}
                description="Intended sign-in status after real account setup is connected."
                checked={draft.active}
                onChange={(active) => update({ active })}
              />
            )}
            <section className="border-t border-border pt-5" aria-labelledby="staff-setup-title">
              <h3 id="staff-setup-title" className="text-heading font-bold">
                Sign-in setup
              </h3>
              <p className="mt-2 text-body text-muted-foreground">
                Save this person’s account, then generate their personal setup or reset link. They
                enter their own password. No passwords are stored or displayed here.
              </p>
              <Button
                className="mt-4"
                type="button"
                variant="outline"
                disabled={!member || !!session || !draft.active || changedElsewhere}
                onClick={() => router.push(operationHref(`/admin/staff/${id}/access`))}
              >
                Manage sign-in access
              </Button>
              {!member && (
                <p className="mt-2 text-caption text-muted-foreground">
                  Creating the account takes you to access setup next.
                </p>
              )}
              {!!session && (
                <p className="mt-2 text-caption text-muted-foreground">
                  Save your changes before previewing sign-in setup.
                </p>
              )}
            </section>
            <div className="flex flex-wrap gap-3 border-t border-border pt-5">
              <Button type="submit" disabled={changedElsewhere}>
                {member ? "Save staff changes" : "Create preview staff account"}
              </Button>
              {session && (
                <Button type="button" variant="outline" onClick={() => setConfirm("reload")}>
                  Discard form changes
                </Button>
              )}
            </div>
          </form>
        </Surface>
        <Surface variant="flat" className="min-w-0">
          <AdminRoleGuide role={draft.role} responsibilities={draft.responsibilities} />
        </Surface>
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

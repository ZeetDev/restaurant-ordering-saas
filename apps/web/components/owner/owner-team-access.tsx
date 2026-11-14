"use client";

import { useEffect, useState } from "react";

import { IconKey, IconUsers } from "@tabler/icons-react";
import { ActivityRecord, useActivity, useActivityOpened } from "@workspace/ui/components/activity";
import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import { FormValidationSummary } from "@workspace/ui/components/form-validation-summary";
import { Notice } from "@workspace/ui/components/notice";
import { Surface } from "@workspace/ui/components/surface";

import { validateStaffDraft } from "@/lib/admin-access";
import { authLinkPath, inspectAuthLink } from "@/lib/auth-preview";
import type { OwnerSetupState } from "@/lib/owner-onboarding";
import { ownerSetup } from "@/lib/owner-setup-store";

import { AdminActivityBadge } from "@/components/admin/admin-activity";
import { AdminConfirm } from "@/components/admin/admin-confirm";
import { AdminStaffResponsibilities } from "@/components/admin/admin-staff-responsibilities";
import { AdminSelect } from "@/components/admin/admin-ui";
import { AuthActionError } from "@/components/auth/auth-field";
import { AuthLinkTools } from "@/components/auth/auth-link-tools";

import type { AdminStaffDraft } from "@/data/static/admin-staff";
import { adminStaffRoles } from "@/data/static/admin-staff";

import { OwnerField } from "./owner-setup-fields";

export function OwnerTeamAccess({ state }: { state: OwnerSetupState }) {
  const { acknowledge } = useActivity();
  useActivityOpened(
    state.staff
      .filter((member) => member.id !== state.id)
      .map((member) => `owner-staff:${member.id}`),
    `owner-team:${state.id}`,
  );
  const [error, setError] = useState("");
  const [adding, setAdding] = useState(false);
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [submission, setSubmission] = useState(0);
  function changeStaff(patch: Partial<AdminStaffDraft>) {
    try {
      ownerSetup.dispatch({ type: "staffDraft", patch }, state.revision);
      setErrors({});
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "We couldn’t keep that change. Try again.");
    }
  }
  const [feedback, setFeedback] = useState("");
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15_000);
    return () => window.clearInterval(timer);
  }, []);
  const [confirm, setConfirm] = useState<{
    action: "generate" | "revoke";
    id: string;
    revision: number;
    token: string;
  } | null>(null);
  return (
    <section className="mt-8" aria-labelledby="owner-team-title">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 id="owner-team-title" className="text-title font-bold">
            Your team & access
          </h2>
          <p className="mt-3 text-sm/6 text-muted-foreground">
            Add each person, review their role and share a personal setup link. No messages are sent
            by this UI preview.
          </p>
        </div>
        <Button onClick={() => setAdding(true)}>
          <IconUsers aria-hidden="true" />
          Add team member
        </Button>
      </div>
      <div className="mt-6">
        <AuthActionError message={error} />
      </div>
      {feedback && (
        <Notice tone="success" role="status" className="mb-6">
          {feedback}
        </Notice>
      )}
      {adding && (
        <form
          noValidate
          className="mb-8 grid gap-5 rounded-card border border-border bg-card p-5 sm:p-6"
          onSubmit={(event) => {
            event.preventDefault();
            const next = validateStaffDraft(state.staffDraft, state.staff);
            setErrors(next);
            setSubmission((value) => value + 1);
            if (Object.values(next).some(Boolean)) return;
            try {
              ownerSetup.dispatch({ type: "staffAdd", id: crypto.randomUUID() }, state.revision);
              setAdding(false);
              setFeedback("Team member saved. Generate a personal setup link when you’re ready.");
            } catch (cause) {
              setError(
                cause instanceof Error
                  ? cause.message
                  : "We couldn’t add this person. Your draft is still here.",
              );
            }
          }}
        >
          <h3 className="text-heading font-bold">Add a team member</h3>
          <FormValidationSummary errors={errors} prefix="owner-team" submission={submission} />
          <OwnerField
            id="owner-team-name"
            label="Full name"
            value={state.staffDraft.name}
            maxLength={80}
            required
            error={errors.name}
            onChange={(event) => changeStaff({ name: event.target.value })}
          />
          <OwnerField
            id="owner-team-contact"
            label="Email or phone"
            value={state.staffDraft.contact}
            maxLength={120}
            required
            error={errors.contact}
            onChange={(event) => changeStaff({ contact: event.target.value })}
          />
          <AdminSelect
            id="owner-team-role"
            label="Primary role"
            value={state.staffDraft.role}
            options={adminStaffRoles
              .filter((role) => role.value !== "owner")
              .map((role) => ({ value: role.value, label: role.label }))}
            onChange={(role) =>
              changeStaff({ role: role as AdminStaffDraft["role"], responsibilities: undefined })
            }
          />
          <AdminStaffResponsibilities
            id="owner-team-responsibilities"
            draft={state.staffDraft}
            error={errors.responsibilities}
            onChange={(responsibilities) => changeStaff({ responsibilities })}
          />
          <div className="flex flex-wrap gap-3">
            <Button type="submit">Save team member</Button>
            <Button type="button" variant="ghost" onClick={() => setAdding(false)}>
              Keep draft for later
            </Button>
          </div>
        </form>
      )}
      <ul className="grid gap-5">
        {state.staff.map((member) => {
          const role = adminStaffRoles.find((entry) => entry.value === member.role)!;
          const link = state.authLinks[member.id];
          const issue = link ? inspectAuthLink(state, link.token, link.kind, now).issue : undefined;
          const available = link && !issue;
          return (
            <li key={member.id}>
              <ActivityRecord ids={[`owner-staff:${member.id}`]}>
                <Surface variant="flat" className="min-w-0">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0">
                      <h3 className="text-heading font-bold wrap-anywhere">
                        {member.name}
                        {member.id === state.id && (
                          <span className="ml-2 text-caption text-muted-foreground">You</span>
                        )}
                      </h3>
                      <p className="mt-2 text-body wrap-anywhere text-muted-foreground">
                        {member.contact}
                      </p>
                      <p className="mt-2 text-caption text-muted-foreground">{role.description}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge variant="info">{role.label}</Badge>
                      <AdminActivityBadge ids={[`owner-staff:${member.id}`]} interactive />
                    </div>
                  </div>
                  {member.id !== state.id && (
                    <div className="mt-5 border-t border-border pt-5">
                      <p className="mb-4 text-body">
                        {issue === "used"
                          ? "Staff setup completed"
                          : issue === "expired"
                            ? "Setup link expired"
                            : issue === "revoked"
                              ? "Setup link revoked"
                              : available
                                ? "Personal setup link ready"
                                : "Account setup pending"}
                      </p>
                      {available && (
                        <AuthLinkTools
                          key={link.token}
                          path={`${authLinkPath(link)}&workspace=${state.id}`}
                          label="Personal staff setup link"
                        />
                      )}
                      <div className="mt-4 flex flex-wrap gap-3">
                        <Button
                          variant="outline"
                          onClick={() => {
                            setError("");
                            setConfirm({
                              action: "generate",
                              id: member.id,
                              revision: state.revision,
                              token: link?.token ?? "",
                            });
                          }}
                        >
                          <IconKey aria-hidden="true" />
                          {available ? "Replace setup link" : "Generate setup link"}
                        </Button>
                        {available && (
                          <Button
                            variant="ghost"
                            onClick={() =>
                              setConfirm({
                                action: "revoke",
                                id: member.id,
                                revision: state.revision,
                                token: link.token,
                              })
                            }
                          >
                            Revoke link
                          </Button>
                        )}
                      </div>
                    </div>
                  )}
                </Surface>
              </ActivityRecord>
            </li>
          );
        })}
      </ul>
      <AdminConfirm
        open={!!confirm}
        onOpenChange={(open) => {
          if (!open) setConfirm(null);
        }}
        title={
          confirm?.action === "revoke"
            ? "Revoke this setup link?"
            : "Generate a personal setup link?"
        }
        description={
          confirm?.action === "revoke"
            ? "The current link will stop working. The saved staff account will remain in your setup."
            : "This creates a browser-local preview link for the selected staff member. Any previous link is replaced. No email is sent and no live access is granted."
        }
        action={confirm?.action === "revoke" ? "Revoke link" : "Generate preview link"}
        destructive={confirm?.action === "revoke"}
        onConfirm={() => {
          if (!confirm) return;
          const member = state.staff.find((entry) => entry.id === confirm.id);
          if (!member) return;
          try {
            if (confirm.action === "revoke")
              ownerSetup.dispatch(
                {
                  type: "authLinkRevoke",
                  id: member.id,
                  token: confirm.token,
                  expectedRevision: member.revision,
                },
                confirm.revision,
              );
            else
              ownerSetup.dispatch(
                {
                  type: "authLinkGenerate",
                  id: member.id,
                  token: `demo-${crypto.randomUUID()}`,
                  kind: "invite",
                  expectedRevision: member.revision,
                  at: Date.now(),
                },
                confirm.revision,
              );
            acknowledge([`owner-staff:${member.id}`]);
            setFeedback(
              confirm.action === "revoke"
                ? "The preview link was revoked."
                : `A personal preview link is ready for ${member.name}.`,
            );
            setError("");
          } catch (cause) {
            setError(
              cause instanceof Error ? cause.message : "Unable to update access. Try again.",
            );
          }
          setConfirm(null);
        }}
      />
    </section>
  );
}

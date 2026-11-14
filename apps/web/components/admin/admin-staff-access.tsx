"use client";

import { useEffect, useState } from "react";

import { IconArrowLeft, IconCheck, IconKey, IconLink, IconShieldLock } from "@tabler/icons-react";
import { useActivity, useActivityOpened } from "@workspace/ui/components/activity";
import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import { Skeleton } from "@workspace/ui/components/m3e/skeleton";
import { Notice } from "@workspace/ui/components/notice";
import { Surface } from "@workspace/ui/components/surface";

import { authLinkPath, inspectAuthLink, type PreviewAuthLink } from "@/lib/auth-preview";
import { restaurantPreview } from "@/lib/restaurant-preview";
import { useRestaurantPreview, useRestaurantPreviewReady } from "@/lib/use-restaurant-preview";

import { AuthLinkTools } from "@/components/auth/auth-link-tools";
import { DedicatedWorkspaceLink as Link } from "@/components/service/dedicated-workspace-link";

import { adminStaffRoles } from "@/data/static/admin-staff";
import { previewRestaurant } from "@/data/static/restaurant-preview";

import { AdminActivityBadge } from "./admin-activity";
import { AdminConfirm } from "./admin-confirm";
import { AdminRoleGuide } from "./admin-role-guide";
import { AdminPanelHeading, AdminSelect } from "./admin-ui";

export function AdminStaffAccess({ id }: { id: string }) {
  const state = useRestaurantPreview();
  const ready = useRestaurantPreviewReady();
  const { acknowledge } = useActivity();
  const member = state.staff.find((entry) => entry.id === id);
  const link = state.authLinks[id];
  const [kind, setKind] = useState<PreviewAuthLink["kind"]>("invite");
  const [confirm, setConfirm] = useState<{
    action: "generate" | "revoke";
    revision: number;
    token: string;
    kind: PreviewAuthLink["kind"];
  } | null>(null);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15_000);
    return () => window.clearInterval(timer);
  }, []);
  useActivityOpened(ready && member ? [`staff:${id}`] : [], `staff-access:${id}:${ready}`);
  if (!ready)
    return (
      <div role="status" aria-label="Loading staff access" className="grid gap-5">
        <Skeleton className="h-16" />
        <Skeleton className="h-96" />
      </div>
    );
  if (!member)
    return (
      <Surface variant="flat">
        <AdminPanelHeading
          title="Staff account not found"
          description="Choose a saved staff member before generating access."
        />
        <Button nativeButton={false} render={<Link href="/admin/staff" />}>
          Back to staff
        </Button>
      </Surface>
    );
  const role = adminStaffRoles.find((entry) => entry.value === member.role)!;
  const issue = link ? inspectAuthLink(state, link.token, link.kind, now).issue : undefined;
  const available = link && !issue;
  const linkLabel = !link
    ? "No link generated"
    : issue === "used"
      ? "Setup step completed"
      : issue === "expired"
        ? "Link expired"
        : issue === "revoked" || issue === "changed"
          ? "Link revoked"
          : issue === "inactive"
            ? "Account inactive"
            : "Link ready";
  return (
    <div className="grid min-w-0 gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="ghost" nativeButton={false} render={<Link href={`/admin/staff/${id}`} />}>
          <IconArrowLeft aria-hidden="true" />
          Back to staff details
        </Button>
        <AdminActivityBadge ids={[`staff:${id}`]} interactive />
      </div>
      <Notice
        tone="info"
        icon={<IconShieldLock className="size-5" />}
        title="Personal access, assigned by you"
      >
        Generate a setup or reset link for this person. They enter their own password; admins never
        need to see or share it. This preview sends no messages and grants no live access.
      </Notice>
      {error && (
        <Notice role="alert" tone="error" title="Access wasn’t updated">
          {error}
        </Notice>
      )}
      {feedback && (
        <Notice role="status" tone="success" icon={<IconCheck className="size-5" />}>
          {feedback}
        </Notice>
      )}
      <div className="grid min-w-0 items-start gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(18rem,2fr)]">
        <Surface variant="flat" className="min-w-0 wrap-anywhere">
          <AdminPanelHeading
            title={`Access for ${member.name}`}
            description={`${previewRestaurant.name} · Main Outlet`}
          >
            <Badge variant={member.active ? "success" : "neutral"}>
              {member.active ? "Account active" : "Account inactive"}
            </Badge>
          </AdminPanelHeading>
          <dl className="grid gap-4 border-b border-border pb-5 text-body sm:grid-cols-2">
            <div>
              <dt className="text-muted-foreground">Email or phone</dt>
              <dd className="mt-1 font-semibold wrap-anywhere">{member.contact}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Assigned workspace</dt>
              <dd className="mt-1 font-semibold">
                {role.label} · {role.dashboard}
              </dd>
            </div>
          </dl>
          <ol className="my-6 grid gap-3 text-body">
            <li className="flex items-center gap-3">
              <IconCheck
                aria-hidden="true"
                className="size-5 shrink-0 text-restaurant-success-ink"
              />
              Account details saved
            </li>
            <li className="flex items-center gap-3">
              <IconLink aria-hidden="true" className="size-5 shrink-0 text-primary" />
              Generate and share a personal link
            </li>
            <li className="flex items-center gap-3">
              <IconKey aria-hidden="true" className="size-5 shrink-0 text-primary" />
              Staff member completes password setup
            </li>
          </ol>
          {!member.active && (
            <Notice tone="warning" className="mb-6" title="Activate the account first">
              Return to staff details and make this account active before generating a link.
            </Notice>
          )}
          <div className="grid gap-5 border-t border-border pt-5">
            <AdminSelect
              label="Link purpose"
              id="staff-link-purpose"
              value={kind}
              onChange={(value) => {
                setKind(value as PreviewAuthLink["kind"]);
                setFeedback("");
              }}
              options={
                member.accessReady === false
                  ? [{ value: "invite", label: "Account setup" }]
                  : [
                      { value: "invite", label: "Account setup" },
                      { value: "reset", label: "Password reset" },
                    ]
              }
            />
            <p className="-mt-2 text-caption text-muted-foreground">
              {kind === "invite"
                ? "Setup links are available for 24 hours."
                : "Reset links are available for 30 minutes."}{" "}
              Each link can be used once. Generating another link replaces the previous one.
            </p>
            <Button
              className="w-full sm:w-fit"
              disabled={!member.active}
              onClick={() => {
                setError("");
                setFeedback("");
                setConfirm({
                  action: "generate",
                  revision: member.revision,
                  token: link?.token ?? "",
                  kind,
                });
              }}
            >
              <IconKey aria-hidden="true" />
              {available
                ? "Generate replacement link"
                : kind === "invite"
                  ? "Generate setup link"
                  : "Generate reset link"}
            </Button>
          </div>
          <section className="mt-8 border-t border-border pt-6" aria-labelledby="access-link-title">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 id="access-link-title" className="text-heading font-bold">
                Current access link
              </h2>
              <Badge variant={available ? "info" : issue === "used" ? "success" : "neutral"}>
                {linkLabel}
              </Badge>
            </div>
            {available ? (
              <>
                <AuthLinkTools
                  key={link.token}
                  path={authLinkPath(link)}
                  label={link.kind === "invite" ? "Personal setup link" : "Personal reset link"}
                />
                <p className="mt-4 text-caption text-muted-foreground">
                  Expires{" "}
                  {new Date(link.expiresAt).toLocaleString(undefined, {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                  .
                </p>
                <Button
                  variant="outline"
                  className="mt-4"
                  onClick={() =>
                    setConfirm({
                      action: "revoke",
                      revision: member.revision,
                      token: link.token,
                      kind: link.kind,
                    })
                  }
                >
                  Revoke link
                </Button>
              </>
            ) : (
              <p className="text-sm/6 text-muted-foreground">
                {!link
                  ? "Generate a link above to preview the message and staff setup screen."
                  : issue === "used"
                    ? "This step is complete and the link can’t be reused. The staff member can return to demo sign-in."
                    : "This link can’t be used. Review the account and generate a fresh link when you’re ready."}
              </p>
            )}
          </section>
        </Surface>
        <Surface variant="flat" className="min-w-0">
          <AdminRoleGuide role={member.role} />
        </Surface>
      </div>
      <AdminConfirm
        open={confirm !== null}
        onOpenChange={(open) => {
          if (!open) setConfirm(null);
        }}
        title={
          confirm?.action === "revoke"
            ? "Revoke this access link?"
            : available
              ? "Replace the current link?"
              : "Generate a personal access link?"
        }
        description={
          confirm?.action === "revoke"
            ? `${member.name} won’t be able to use this link. The account and completed setup stay in place.`
            : `Create a ${confirm?.kind === "reset" ? "password reset" : "setup"} preview for ${member.contact}, with the ${role.label} role. Any earlier link will stop working. No email or SMS is sent.`
        }
        action={confirm?.action === "revoke" ? "Revoke link" : "Generate preview link"}
        destructive={confirm?.action === "revoke"}
        onConfirm={() => {
          if (!confirm) return;
          try {
            if (confirm.action === "revoke")
              restaurantPreview.dispatch({
                type: "authLinkRevoke",
                id,
                token: confirm.token,
                expectedRevision: confirm.revision,
              });
            else
              restaurantPreview.dispatch({
                type: "authLinkGenerate",
                id,
                token: `demo-${crypto.randomUUID()}`,
                kind: confirm.kind,
                expectedRevision: confirm.revision,
                at: Date.now(),
              });
            acknowledge([`staff:${id}`]);
            setError("");
            setFeedback(
              confirm.action === "revoke"
                ? "The demo link was revoked. The account is unchanged."
                : `A personal demo link is ready for ${member.name}. Copy it or open the staff preview below.`,
            );
            setNow(Date.now());
          } catch (cause) {
            setError(
              cause instanceof Error
                ? cause.message
                : "Unable to update access. Review the account and try again.",
            );
          }
          setConfirm(null);
        }}
      />
    </div>
  );
}

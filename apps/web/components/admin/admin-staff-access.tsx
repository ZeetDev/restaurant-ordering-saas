"use client";

import { useEffect, useState } from "react";

import { useActivity, useActivityOpened } from "@workspace/ui/behavior/activity";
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
import { Skeleton } from "@workspace/ui/components/m3e/skeleton";
import { Typography } from "@workspace/ui/components/m3e/typography";

import { effectiveStaffPanels } from "@/lib/admin-access";
import { authLinkPath, inspectAuthLink, type PreviewAuthLink } from "@/lib/auth-preview";
import { localDemoMode } from "@/lib/deployment-mode";
import { flushLocalWorkspace } from "@/lib/local-workspace-client";
import { restaurantPreview } from "@/lib/restaurant-preview";
import { useRestaurantPreview, useRestaurantPreviewReady } from "@/lib/use-restaurant-preview";

import { AuthLinkTools } from "@/components/auth/auth-link-tools";
import { LocalStaffAccess } from "@/components/owner/local-staff-access";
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
        <Skeleton></Skeleton>
        <Skeleton></Skeleton>
      </div>
    );
  if (!member)
    return (
      <NativeM3Card variant={"outlined"}>
        <NativeM3CardContent>
          <AdminPanelHeading
            title="Staff account not found"
            description="Choose a saved staff member before generating access."
          />
          <Button nativeButton={false} render={<Link href="/admin/staff" />}>
            Back to staff
          </Button>
        </NativeM3CardContent>
      </NativeM3Card>
    );
  if (localDemoMode)
    return (
      <div className="grid gap-6">
        <div>
          <Button nativeButton={false} render={<Link href={`/admin/staff/${id}`} />} variant="text">
            <Icon name="arrow_back" aria-hidden="true" />
            Back to staff details
          </Button>
        </div>
        <Typography as="h1" variant="H1">
          {member.name}
        </Typography>
        <Typography variant="B2" tone="muted">
          {effectiveStaffPanels(member)
            .map((panel) => adminStaffRoles.find((role) => role.value === panel)?.label)
            .join(", ")}
        </Typography>
        {member.role === "owner" ? (
          <Typography>Use account settings to manage owner sign-in.</Typography>
        ) : (
          <LocalStaffAccess id={id} name={member.name} panels={effectiveStaffPanels(member)} />
        )}
      </div>
    );
  const panels = effectiveStaffPanels(member)
    .map((panel) => adminStaffRoles.find((entry) => entry.value === panel)?.label)
    .join(", ");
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
        <Button
          nativeButton={false}
          render={<Link href={`/admin/staff/${id}`} />}
          variant={"ghost"}
        >
          <Icon name="arrow_back" aria-hidden="true" />
          Back to staff details
        </Button>
        <AdminActivityBadge ids={[`staff:${id}`]} interactive />
      </div>
      <NativeM3Alert variant={"info"} role={"status"}>
        {<Icon name="shield_lock" className="size-5" />}
        <NativeM3AlertTitle>{"Personal access, assigned by you"}</NativeM3AlertTitle>
        <NativeM3AlertDescription>
          {localDemoMode
            ? "Create a link for this staff member’s email address. Share the link manually."
            : "Generate a setup or reset link for this person. They enter their own password. The preview sends no messages."}
        </NativeM3AlertDescription>
      </NativeM3Alert>
      {error && (
        <NativeM3Alert variant={"destructive"} role={"alert"}>
          <NativeM3AlertTitle>{"Access wasn’t updated"}</NativeM3AlertTitle>
          <NativeM3AlertDescription>{error}</NativeM3AlertDescription>
        </NativeM3Alert>
      )}
      {feedback && (
        <NativeM3Alert variant={"default"} role={"status"}>
          {<Icon name="check" className="size-5" />}
          <NativeM3AlertDescription>{feedback}</NativeM3AlertDescription>
        </NativeM3Alert>
      )}
      <div className="grid min-w-0 items-start gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(18rem,2fr)]">
        <NativeM3Card variant={"outlined"}>
          <NativeM3CardContent>
            <AdminPanelHeading
              title={`Access for ${member.name}`}
              description={`${previewRestaurant.name} · Main Outlet`}
            >
              <Badge
                variant={((value: string) =>
                  value === "success" ||
                  value === "info" ||
                  value === "vegetarian" ||
                  value === "mild"
                    ? "secondary"
                    : value === "warning" || value === "medium"
                      ? "tertiary"
                      : value === "hot" || value === "nonVegetarian"
                        ? "destructive"
                        : value === "neutral"
                          ? "outline"
                          : "default")(member.active ? "success" : "neutral")}
              >
                {member.active ? "Account active" : "Account inactive"}
              </Badge>
            </AdminPanelHeading>
            <dl className="grid gap-4 border-b border-border pb-5 text-body-medium sm:grid-cols-2">
              <div>
                <dt className="text-muted-foreground">Email or phone</dt>
                <dd className="mt-1 font-semibold wrap-anywhere">{member.contact}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Panel access</dt>
                <dd className="mt-1 font-semibold">{panels}</dd>
              </div>
            </dl>
            <ol className="my-6 grid gap-3 text-body-medium">
              <li className="flex items-center gap-3">
                <Icon
                  name="check"
                  aria-hidden="true"
                  className="size-5 shrink-0 text-on-secondary-container"
                />
                Account details saved
              </li>
              <li className="flex items-center gap-3">
                <Icon name="link" aria-hidden="true" className="size-5 shrink-0 text-primary" />
                Generate and share a personal link
              </li>
              <li className="flex items-center gap-3">
                <Icon name="key" aria-hidden="true" className="size-5 shrink-0 text-primary" />
                Staff member completes password setup
              </li>
            </ol>
            {!member.active && (
              <NativeM3Alert variant={"tertiary"} role={"status"}>
                <NativeM3AlertTitle>{"Activate the account first"}</NativeM3AlertTitle>
                <NativeM3AlertDescription>
                  Return to staff details and make this account active before generating a link.
                </NativeM3AlertDescription>
              </NativeM3Alert>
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
              <p className="-mt-2 text-body-small text-muted-foreground">
                {kind === "invite"
                  ? "Setup links are available for 24 hours."
                  : "Reset links are available for 30 minutes."}{" "}
                Each link can be used once. Generating another link replaces the previous one.
              </p>
              <Button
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
                <Icon name="key" aria-hidden="true" />
                {available
                  ? "Generate replacement link"
                  : kind === "invite"
                    ? "Generate setup link"
                    : "Generate reset link"}
              </Button>
            </div>
            <section
              className="mt-8 border-t border-border pt-6"
              aria-labelledby="access-link-title"
            >
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h2 id="access-link-title" className="text-title-large font-bold">
                  Current access link
                </h2>
                <Badge
                  variant={((value: string) =>
                    value === "success" ||
                    value === "info" ||
                    value === "vegetarian" ||
                    value === "mild"
                      ? "secondary"
                      : value === "warning" || value === "medium"
                        ? "tertiary"
                        : value === "hot" || value === "nonVegetarian"
                          ? "destructive"
                          : value === "neutral"
                            ? "outline"
                            : "default")(
                    available ? "info" : issue === "used" ? "success" : "neutral",
                  )}
                >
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
                  <p className="mt-4 text-body-small text-muted-foreground">
                    Expires{" "}
                    {new Date(link.expiresAt).toLocaleString(undefined, {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                    .
                  </p>
                  <Button
                    onClick={() =>
                      setConfirm({
                        action: "revoke",
                        revision: member.revision,
                        token: link.token,
                        kind: link.kind,
                      })
                    }
                    variant={"outline"}
                  >
                    Revoke link
                  </Button>
                </>
              ) : (
                <p className="text-sm/6 text-muted-foreground">
                  {!link
                    ? "Generate a link above to preview the message and staff setup screen."
                    : issue === "used"
                      ? "This link was used. The staff member can sign in."
                      : "This link can’t be used. Review the account and generate a fresh link when you’re ready."}
                </p>
              )}
            </section>
          </NativeM3CardContent>
        </NativeM3Card>
        <NativeM3Card variant={"outlined"}>
          <NativeM3CardContent>
            <AdminRoleGuide role={member.role} />
          </NativeM3CardContent>
        </NativeM3Card>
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
            : `Create a ${confirm?.kind === "reset" ? "password reset" : "setup"} link for ${member.contact}. Panel access includes ${panels}. Any earlier link will stop working. Share the link manually.`
        }
        action={
          confirm?.action === "revoke"
            ? "Revoke link"
            : localDemoMode
              ? "Generate link"
              : "Generate preview link"
        }
        destructive={confirm?.action === "revoke"}
        onConfirm={async () => {
          if (!confirm) return;
          setConfirm(null);
          try {
            const token =
              confirm.action === "revoke" ? confirm.token : `demo-${crypto.randomUUID()}`;
            if (confirm.action === "revoke")
              restaurantPreview.dispatch({
                type: "authLinkRevoke",
                id,
                token,
                expectedRevision: confirm.revision,
              });
            else
              restaurantPreview.dispatch({
                type: "authLinkGenerate",
                id,
                token,
                kind: confirm.kind,
                expectedRevision: confirm.revision,
                at: Date.now(),
              });
            if (localDemoMode) {
              if (!(await flushLocalWorkspace())) return;
              const saved = restaurantPreview.getSnapshot().authLinks[id];
              if (
                saved?.token !== token ||
                saved.status !== (confirm.action === "revoke" ? "revoked" : "pending")
              )
                return;
            }
            acknowledge([`staff:${id}`]);
            setError("");
            setFeedback(
              confirm.action === "revoke"
                ? "The demo link was revoked. The account is unchanged."
                : `A personal link is ready for ${member.name}.`,
            );
            setNow(Date.now());
          } catch (cause) {
            setError(
              cause instanceof Error
                ? cause.message
                : "Unable to update access. Review the account and try again.",
            );
          }
        }}
      />
    </div>
  );
}

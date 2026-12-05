"use client";

import { useEffect, useRef, useState } from "react";

import { useHaptics } from "@workspace/ui/behavior/haptics";
import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Typography } from "@workspace/ui/components/m3e/typography";

import { effectiveStaffPanels } from "@/lib/admin-access";
import { flushLocalWorkspace } from "@/lib/local-workspace-client";
import type {
  ManagedStaffInput,
  StaffOwnerCredentials,
  StaffSetupReceipt,
} from "@/lib/staff-credentials";
import { useRestaurantPreview, useRestaurantPreviewScope } from "@/lib/use-restaurant-preview";

import { AdminConfirm } from "@/components/admin/admin-confirm";
import { GeneratedStaffCredentials } from "@/components/auth/generated-staff-credentials";

import type { StaffPanel } from "@/data/static/admin-staff";

export function LocalStaffAccess({
  id,
  name,
  panels,
  beforeSave,
  email,
}: {
  id: string;
  name: string;
  panels: readonly StaffPanel[];
  beforeSave?: () => void;
  email?: string;
}) {
  const state = useRestaurantPreview();
  const scope = useRestaurantPreviewScope();
  const member = state.staff.find((entry) => entry.id === id);
  const recipient = email ?? member?.accessEmail ?? "";
  const { feedback } = useHaptics();
  const lock = useRef(false);
  const [busy, setBusy] = useState(false);
  const [receipt, setReceipt] = useState<StaffSetupReceipt>();
  const [storedCredentials, setStoredCredentials] = useState<{
    key: string;
    value: StaffOwnerCredentials | null;
    error?: string;
  }>();
  const [credentialRequest, setCredentialRequest] = useState(0);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState<"issue" | "issue-manual" | "revoke" | null>(null);
  const changed =
    !!member &&
    (member.name !== name.trim() ||
      (member.accessEmail ?? "") !== recipient.trim() ||
      JSON.stringify(effectiveStaffPanels(member)) !== JSON.stringify(panels));
  const expectedRevision = useRef(member?.revision ?? 0);
  useEffect(() => {
    if (!changed) expectedRevision.current = member?.revision ?? 0;
  }, [changed, member?.revision]);
  const receiptCurrent =
    receipt &&
    receipt.username === member?.username &&
    receipt.revision === member?.revision &&
    receipt.passwordRevision === member?.passwordRevision &&
    !changed;
  const username = member?.username ?? receipt?.username;
  const canReadCredentials = !!(scope && member?.username && member.active && member.accessReady);
  const credentialKey = JSON.stringify([
    scope,
    id,
    member?.username,
    member?.passwordRevision,
    member?.active,
    member?.accessReady,
  ]);
  useEffect(() => {
    if (!canReadCredentials) return;
    const controller = new AbortController();
    void (async () => {
      try {
        const response = await fetch("/api/local-staff-access", {
          method: "POST",
          cache: "no-store",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "credentials", id }),
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Couldn’t load the current staff password.");
        const value = (await response.json()) as StaffOwnerCredentials | null;
        if (!controller.signal.aborted) setStoredCredentials({ key: credentialKey, value });
      } catch {
        if (!controller.signal.aborted)
          setStoredCredentials({
            key: credentialKey,
            value: null,
            error: "Couldn’t load the current staff password.",
          });
      }
    })();
    return () => controller.abort();
  }, [canReadCredentials, credentialKey, credentialRequest, id]);
  const currentCredentials =
    storedCredentials?.key === credentialKey ? storedCredentials : undefined;
  const password = canReadCredentials
    ? (currentCredentials?.value?.password ?? (receiptCurrent ? receipt.password : undefined))
    : undefined;

  async function save(action: ManagedStaffInput["action"]) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    setMessage("");
    feedback("tap");
    try {
      if (!name.trim() || !panels.length)
        throw new Error("Add the person’s name and choose at least one panel.");
      beforeSave?.();
      if (!(await flushLocalWorkspace()))
        throw new Error("Save your latest changes before creating access.");
      const response = await fetch("/api/local-staff-access", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id,
          name,
          panels,
          email: recipient.trim(),
          action,
          expectedRevision: expectedRevision.current,
        }),
      });
      const result = (await response.json()) as StaffSetupReceipt & { message?: string };
      if (!response.ok) throw new Error(result.message ?? "Couldn’t save staff access.");
      setReceipt(result);
      setMessage(
        result.delivery === "email"
          ? "Invitation accepted for sending. Ask the person to check their inbox."
          : result.delivery === "manual"
            ? "Staff account ready. Share the sign-in details privately."
            : action === "revoke"
              ? "Activation link revoked."
              : "Staff access saved.",
      );
      await flushLocalWorkspace();
      feedback("success");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Couldn’t save staff access.");
      await flushLocalWorkspace();
      feedback("error");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  function requestIssue(action: "issue" | "issue-manual") {
    if (username || member?.accessReady) {
      setConfirm(action);
      feedback("selection");
    } else void save(action);
  }

  return (
    <section className="grid min-w-0 gap-3" aria-label="Staff sign-in access" aria-busy={busy}>
      {username && !password && (
        <div className="grid gap-1">
          <Typography variant="Caption" tone="muted">
            Staff username
          </Typography>
          <Typography variant="Code" className="wrap-anywhere select-all">
            {username}
          </Typography>
          <Typography variant="B2" tone="muted">
            {member?.accessReady
              ? "Account ready. This person can sign in."
              : member?.activationDelivery === "failed"
                ? "Email sending could not be confirmed."
                : "Waiting for activation."}
          </Typography>
        </div>
      )}
      {username && password && (
        <GeneratedStaffCredentials
          key={`${username}:${member?.passwordRevision}`}
          username={username}
          password={password}
          ownerView
        />
      )}
      {canReadCredentials &&
        !password &&
        (currentCredentials?.error ? (
          <div className="grid gap-2">
            <Typography variant="B2" tone="error" role="alert">
              {currentCredentials.error}
            </Typography>
            <div>
              <Button
                type="button"
                variant="text"
                onClick={() => {
                  feedback("tap");
                  setStoredCredentials(undefined);
                  setCredentialRequest((value) => value + 1);
                }}
              >
                Retry password lookup
              </Button>
            </div>
          </div>
        ) : (
          <Typography variant="B2" tone="muted" role="status">
            {currentCredentials
              ? "Reset staff access once to make the password available here."
              : "Loading current password…"}
          </Typography>
        ))}
      {member?.activationDelivery && !member.accessReady && (
        <Typography variant="B2" tone="muted">
          {member.accessEmail ? `Invitation for ${member.accessEmail}. ` : ""}
          Activation links expire after 24 hours. A new invitation replaces the earlier link.
        </Typography>
      )}
      <div className="flex flex-wrap gap-2">
        {changed && (
          <Button type="button" variant="tonal" disabled={busy} onClick={() => void save("save")}>
            Save access changes
          </Button>
        )}
        <Button
          type="button"
          variant={username ? "outlined" : "tonal"}
          disabled={busy || member?.active === false}
          onClick={() => requestIssue("issue")}
        >
          <Icon name="key" aria-hidden="true" />
          {busy
            ? "Saving access…"
            : member?.accessReady
              ? "Reset staff access"
              : recipient.trim()
                ? username
                  ? "Send new invitation"
                  : "Send invitation"
                : "Create staff access"}
        </Button>
        {recipient.trim() && (
          <Button
            type="button"
            variant="text"
            disabled={busy || member?.active === false}
            onClick={() => requestIssue("issue-manual")}
          >
            Generate password to share
          </Button>
        )}
        {username && member?.accessReady === false && (
          <Button
            type="button"
            variant="text"
            disabled={busy}
            onClick={() => {
              setConfirm("revoke");
              feedback("selection");
            }}
          >
            Revoke activation link
          </Button>
        )}
      </div>
      {message && (
        <Typography variant="B2" tone="muted" role="status">
          {message}
        </Typography>
      )}
      {error && (
        <Typography variant="B2" tone="error" role="alert">
          {error}
        </Typography>
      )}
      <AdminConfirm
        open={!!confirm}
        onOpenChange={(open) => {
          if (!open) setConfirm(null);
        }}
        title={
          confirm === "revoke"
            ? "Revoke this activation link?"
            : member?.accessReady
              ? "Reset staff access?"
              : "Replace staff access?"
        }
        description={
          confirm === "revoke"
            ? "This person will need a new invitation to activate their account."
            : "Earlier invitations will expire and existing sessions will close. A new password will be generated for this person."
        }
        action={confirm === "revoke" ? "Revoke link" : "Create new access"}
        onConfirm={() => {
          const action = confirm;
          setConfirm(null);
          if (action) void save(action);
        }}
      />
    </section>
  );
}

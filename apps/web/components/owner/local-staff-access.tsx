"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

import { useHaptics } from "@workspace/ui/behavior/haptics";
import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Typography } from "@workspace/ui/components/m3e/typography";

import { effectiveStaffPanels } from "@/lib/admin-access";
import { flushLocalWorkspace } from "@/lib/local-workspace-client";
import type { ManagedStaffInput, StaffSetupReceipt } from "@/lib/staff-credentials";
import { useRestaurantPreview } from "@/lib/use-restaurant-preview";

import { AdminConfirm } from "@/components/admin/admin-confirm";

import type { StaffPanel } from "@/data/static/admin-staff";

export function LocalStaffAccess({
  id,
  name,
  panels,
  beforeSave,
}: {
  id: string;
  name: string;
  panels: readonly StaffPanel[];
  beforeSave?: () => void;
}) {
  const state = useRestaurantPreview();
  const member = state.staff.find((entry) => entry.id === id);
  const { feedback } = useHaptics();
  const lock = useRef(false);
  const [busy, setBusy] = useState(false);
  const [receipt, setReceipt] = useState<StaffSetupReceipt>();
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState<"issue" | "revoke" | null>(null);
  const changed =
    !!member &&
    (member.name !== name.trim() ||
      JSON.stringify(effectiveStaffPanels(member)) !== JSON.stringify(panels));
  const expectedRevision = useRef(member?.revision ?? 0);
  useEffect(() => {
    if (!changed) expectedRevision.current = member?.revision ?? 0;
  }, [changed, member?.revision]);
  const receiptCurrent =
    receipt &&
    receipt.username === member?.username &&
    receipt.revision === member?.revision &&
    member?.accessReady === false &&
    !changed;
  const username = member?.username ?? receipt?.username;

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
          action,
          expectedRevision: expectedRevision.current,
        }),
      });
      const result = (await response.json()) as StaffSetupReceipt & { message?: string };
      if (!response.ok) throw new Error(result.message ?? "Couldn’t save staff access.");
      setReceipt(result);
      setMessage(
        action === "issue"
          ? "Setup code created. Share these details privately."
          : action === "revoke"
            ? "Setup code revoked."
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

  async function copy() {
    if (!receiptCurrent || !receipt.code) return;
    try {
      await navigator.clipboard.writeText(
        `Set up your staff access\n${new URL("/staff-setup", window.location.origin).href}\nUsername: ${receipt.username}\nSetup code: ${receipt.code}\nExpires in 24 hours. Choose your own password during setup.`,
      );
      setMessage("Access details copied.");
      feedback("success");
    } catch {
      setError("Couldn’t copy. Select and copy the details below.");
      feedback("error");
    }
  }

  return (
    <section className="grid min-w-0 gap-3" aria-label="Staff sign-in access" aria-busy={busy}>
      {username && (
        <div className="grid gap-1">
          <Typography variant="Caption" tone="muted">
            Staff username
          </Typography>
          <Typography variant="Code" className="wrap-anywhere select-all">
            {username}
          </Typography>
          <Typography variant="B2" tone="muted">
            {member?.accessReady
              ? "Password set. This person can sign in."
              : "Waiting for password setup."}
          </Typography>
        </div>
      )}
      {receiptCurrent && receipt.code && (
        <div className="grid gap-2 rounded-xl bg-secondary-container p-4 text-on-secondary-container">
          <Typography variant="S3">One-time setup code</Typography>
          <Typography variant="Code" className="wrap-anywhere select-all">
            {receipt.code}
          </Typography>
          <Typography variant="B2">Expires in 24 hours. Copy it now to share privately.</Typography>
          <Typography as={Link} href="/staff-setup" variant="B2" tone="link">
            Open staff setup
          </Typography>
          <div>
            <Button type="button" variant="tonal" onClick={() => void copy()}>
              <Icon name="content_copy" aria-hidden="true" />
              Copy access details
            </Button>
          </div>
        </div>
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
          onClick={() => {
            if (username || member?.accessReady) {
              setConfirm("issue");
              feedback("selection");
            } else void save("issue");
          }}
        >
          <Icon name="key" aria-hidden="true" />
          {busy
            ? "Saving access…"
            : member?.accessReady
              ? "Reset staff access"
              : username
                ? "Generate new setup code"
                : "Create staff access"}
        </Button>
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
            Revoke setup code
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
            ? "Revoke this setup code?"
            : member?.accessReady
              ? "Reset staff access?"
              : "Replace the setup code?"
        }
        description={
          confirm === "revoke"
            ? "This person will need a new code to set their password."
            : "Earlier setup codes will expire. Existing sessions will close, and this person will choose a new password."
        }
        action={confirm === "revoke" ? "Revoke code" : "Generate new code"}
        onConfirm={() => {
          const action = confirm;
          setConfirm(null);
          if (action) void save(action);
        }}
      />
    </section>
  );
}

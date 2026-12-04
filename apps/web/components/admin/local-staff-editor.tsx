"use client";

import { useState } from "react";
import Link from "next/link";

import { useHaptics } from "@workspace/ui/behavior/haptics";
import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Switch } from "@workspace/ui/components/m3e/switch";
import { Typography } from "@workspace/ui/components/m3e/typography";

import { effectiveStaffPanels } from "@/lib/admin-access";
import { flushLocalWorkspace } from "@/lib/local-workspace-client";
import { restaurantPreview } from "@/lib/restaurant-preview";
import { useRestaurantPreview, useRestaurantPreviewReady } from "@/lib/use-restaurant-preview";

import { LocalStaffAccess } from "@/components/owner/local-staff-access";
import { OwnerField } from "@/components/owner/owner-setup-fields";
import { StaffPanelSelect } from "@/components/service/staff-panel-select";

import type { StaffPanel } from "@/data/static/admin-staff";

import { AdminConfirm } from "./admin-confirm";
import { AdminRecordsLoading } from "./admin-record-controls";

export function LocalStaffEditor({ id }: { id?: string }) {
  const ready = useRestaurantPreviewReady();
  if (!ready) return <AdminRecordsLoading />;
  return <LocalStaffEditorForm key={id ?? "new"} id={id} />;
}

function LocalStaffEditorForm({ id }: { id?: string }) {
  const state = useRestaurantPreview();
  const member = state.staff.find((entry) => entry.id === id);
  const [staffId] = useState(() => id ?? crypto.randomUUID());
  const saved = state.staff.find((entry) => entry.id === staffId);
  const [name, setName] = useState(member?.name ?? "");
  const [email, setEmail] = useState(member?.accessEmail ?? "");
  const [panels, setPanels] = useState<readonly StaffPanel[]>(
    member ? effectiveStaffPanels(member) : ["floor"],
  );
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { feedback } = useHaptics();
  if (id && !member) return <Typography role="status">Staff account unavailable.</Typography>;

  async function changeStatus() {
    if (!saved || busy) return;
    setConfirm(false);
    setBusy(true);
    setError("");
    feedback("tap");
    try {
      restaurantPreview.dispatch({
        type: "adminStaffSave",
        draft: { ...saved, active: !saved.active },
        expectedRevision: saved.revision,
      });
      if (!(await flushLocalWorkspace()))
        throw new Error("Couldn’t save the account status. Try again.");
      feedback("success");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Couldn’t save the account status.");
      feedback("error");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="grid gap-6">
      <div>
        <Button variant="text" nativeButton={false} render={<Link href="/admin/staff" />}>
          <Icon name="arrow_back" aria-hidden="true" />
          Back to staff
        </Button>
      </div>
      <Typography as="h1" variant="H1">
        {id ? "Staff access" : "Add a team member"}
      </Typography>
      <OwnerField
        id="staff-name"
        label="Full name"
        placeholder="Alex Morgan"
        leftIcon={<Icon name="person" />}
        value={name}
        maxLength={80}
        onChange={(event) => setName(event.target.value)}
      />
      <StaffPanelSelect id="staff-panels" value={panels} onChange={setPanels} />
      <OwnerField
        id="staff-email"
        label="Email (optional)"
        type="email"
        placeholder="alex@example.com"
        leftIcon={<Icon name="mail" />}
        value={email}
        maxLength={120}
        autoComplete="off"
        onChange={(event) => setEmail(event.target.value)}
      />
      <LocalStaffAccess id={staffId} name={name} panels={panels} email={email} />
      {saved && (
        <div className="flex items-center justify-between gap-4">
          <Typography as="label" htmlFor="staff-active" variant="S3">
            {saved.active ? "Account active" : "Account inactive"}
          </Typography>
          <Switch
            id="staff-active"
            icons
            checked={saved.active}
            disabled={busy}
            onCheckedChange={() => {
              setConfirm(true);
              feedback("selection");
            }}
          />
        </div>
      )}
      {error && (
        <Typography variant="B2" tone="error" role="alert">
          {error}
        </Typography>
      )}
      <AdminConfirm
        open={confirm}
        onOpenChange={setConfirm}
        title={saved?.active ? "Deactivate this account?" : "Activate this account?"}
        description={
          saved?.active
            ? "This person’s current sessions and activation link will be revoked."
            : "This person can sign in with their saved password, or you can reset their staff access."
        }
        action={saved?.active ? "Deactivate account" : "Activate account"}
        onConfirm={() => void changeStatus()}
      />
    </div>
  );
}

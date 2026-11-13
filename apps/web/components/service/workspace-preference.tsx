"use client";

import { Suspense, useId } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

import { IconArrowRight, IconLayoutDashboard } from "@tabler/icons-react";
import { Button } from "@workspace/ui/components/button";

import { serviceWorkspaceScope } from "@/lib/service-workspace";
import { useRestaurantPreview } from "@/lib/use-restaurant-preview";
import { useServiceWorkspace } from "@/lib/use-service-workspace";

import type { AdminStaffMember, AdminStaffRole } from "@/data/static/admin-staff";
import { serviceWorkspaceViews } from "@/data/static/service-workspace";

export function WorkspacePreference({
  restaurantId,
  userId,
  role,
  outletId = "main-outlet",
  defaultView = "combined",
}: {
  restaurantId: string;
  userId: string;
  role: AdminStaffRole;
  outletId?: string;
  defaultView?: "combined" | "dedicated";
}) {
  const id = useId();
  const { view, setView, ready, storageIssue } = useServiceWorkspace(
    serviceWorkspaceScope({ environment: "preview", restaurantId, userId, role, outletId }),
    defaultView,
  );
  return (
    <fieldset className="min-w-0 border-y border-border py-6" aria-describedby={`${id}-help`}>
      <legend className="text-heading font-bold">How do you prefer to work?</legend>
      <p id={`${id}-help`} className="mt-2 text-body text-muted-foreground">
        Choose your starting view. You can change it anytime; your team can use separate panels
        alongside you. Access still follows each person’s assigned responsibilities.
      </p>
      <div className="mt-4 grid min-w-0 gap-3 sm:grid-cols-2">
        {serviceWorkspaceViews.map((option) => (
          <label
            key={option.id}
            className={`flex min-h-16 min-w-0 cursor-pointer items-start gap-3 rounded-card border p-4 has-focus-visible:ring-2 has-focus-visible:ring-ring ${view === option.id ? "border-primary bg-secondary" : "border-border bg-card"}`}
          >
            <input
              type="radio"
              name={`${id}-workspace`}
              value={option.id}
              checked={view === option.id}
              disabled={!ready}
              onChange={() => setView(option.id)}
              className="mt-1 size-5 shrink-0 accent-primary"
            />
            <span className="min-w-0">
              <span className="block text-label font-semibold">{option.label}</span>
              <span className="mt-2 block text-sm/6 text-muted-foreground">
                {option.description}
              </span>
            </span>
          </label>
        ))}
      </div>
      <p className="mt-3 text-caption text-muted-foreground" role="status">
        {ready
          ? `${view === "combined" ? "Combined service" : "Dedicated panels"} selected.`
          : "Loading your preference…"}
        {storageIssue ? ` ${storageIssue}` : " Saved for your account in this browser."}
      </p>
    </fieldset>
  );
}

/** Explicit sample persona selection, never a live access grant. */
export function CombinedWorkspaceLink({
  memberId,
  onNavigate,
}: {
  memberId: string;
  onNavigate?: () => void;
}) {
  return (
    <Suspense fallback={null}>
      <CombinedPreviewLink memberId={memberId} onNavigate={onNavigate} />
    </Suspense>
  );
}

function CombinedPreviewLink({
  memberId,
  onNavigate,
}: {
  memberId: string;
  onNavigate?: () => void;
}) {
  const search = useSearchParams();
  const selectors = search.getAll("staff");
  const selectedId = selectors.length ? selectors[0] : memberId;
  const member = useRestaurantPreview().staff.find((entry) => entry.id === selectedId);
  if (selectors.length > 1 || !member?.active || member.accessReady === false) return null;
  return <CombinedMemberLink member={member} onNavigate={onNavigate} />;
}

function CombinedMemberLink({
  member,
  onNavigate,
}: {
  member: AdminStaffMember;
  onNavigate?: () => void;
}) {
  const { setView, ready } = useServiceWorkspace(
    serviceWorkspaceScope({
      environment: "preview",
      restaurantId: "spice-garden",
      userId: member.id,
      role: member.role,
      outletId: member.outlet,
    }),
    "dedicated",
  );
  return (
    <Button
      className="h-auto min-h-(--height-md) w-full justify-start py-3 whitespace-normal"
      variant="outline"
      nativeButton={false}
      disabled={!ready}
      render={<Link href={`/service?staff=${encodeURIComponent(member.id)}`} />}
      onClick={() => {
        setView("combined");
        onNavigate?.();
      }}
    >
      <IconLayoutDashboard aria-hidden="true" className="shrink-0" />
      <span className="min-w-0 flex-1 text-left">Combined service</span>
      <IconArrowRight aria-hidden="true" className="shrink-0" />
    </Button>
  );
}

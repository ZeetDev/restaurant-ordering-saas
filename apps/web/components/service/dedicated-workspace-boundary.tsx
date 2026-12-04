"use client";

import { createContext, type ReactNode, Suspense, useContext, useEffect } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

import {
  Alert as NativeM3Alert,
  AlertDescription as NativeM3AlertDescription,
  AlertTitle as NativeM3AlertTitle,
} from "@workspace/ui/components/m3e/alert";
import { Button } from "@workspace/ui/components/m3e/button";
import { Skeleton } from "@workspace/ui/components/m3e/skeleton";

import {
  canOpenRolePanel,
  serviceAccess,
  type ServiceResponsibility,
  serviceWorkspaceDestination,
} from "@/lib/service-workspace";
import {
  useRestaurantPreview,
  useRestaurantPreviewReady,
  useRestaurantPreviewScope,
} from "@/lib/use-restaurant-preview";

import { adminStaffRoles } from "@/data/static/admin-staff";

const DedicatedActorContext = createContext<string | undefined>(undefined);

export function useDedicatedActor() {
  return useContext(DedicatedActorContext);
}

type BoundaryProps = {
  children: ReactNode;
  responsibility: ServiceResponsibility | "manage";
  localActor?: string;
};

function AccessLoading() {
  return (
    <main
      className="mx-auto grid min-h-dvh max-w-6xl content-start gap-5 p-5 sm:p-8"
      role="status"
      aria-label="Loading workspace access"
    >
      <Skeleton></Skeleton>
      <Skeleton></Skeleton>
    </main>
  );
}

/** Check each panel against the current staff member’s assigned access. */
export function DedicatedWorkspaceBoundary(props: BoundaryProps) {
  return (
    <Suspense fallback={<AccessLoading />}>
      <SavedPersonaBoundary {...props} />
    </Suspense>
  );
}

function SavedPersonaBoundary({ children, responsibility, localActor }: BoundaryProps) {
  const search = useSearchParams();
  const state = useRestaurantPreview();
  const ready = useRestaurantPreviewReady();
  const scope = useRestaurantPreviewScope();
  useEffect(() => {
    if (!localActor || !ready || !scope) return;
    void fetch("/api/local-staff-access", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "remember",
        panel: responsibility === "manage" ? "manager" : responsibility,
      }),
    }).catch(() => {});
  }, [localActor, ready, scope, responsibility]);
  if (localActor) {
    if (!ready) return <AccessLoading />;
    if (!scope)
      return (
        <Button nativeButton={false} render={<Link href="/sign-in" />}>
          Sign in again
        </Button>
      );
    const member = state.staff.find((entry) => entry.id === localActor);
    if (canOpenRolePanel(member, responsibility))
      return <DedicatedActorContext value={localActor}>{children}</DedicatedActorContext>;
    const destination = adminStaffRoles.find((role) => role.value === member?.role)?.href;
    return (
      <main className="mx-auto min-h-dvh max-w-2xl px-5 py-12 sm:px-8">
        <NativeM3Alert variant="tertiary" role="status">
          <NativeM3AlertTitle>This panel is unavailable</NativeM3AlertTitle>
        </NativeM3Alert>
        {destination && (
          <div className="mt-6">
            <Button nativeButton={false} render={<Link href={destination} />}>
              Open my panel
            </Button>
          </div>
        )}
      </main>
    );
  }
  const selectors = search.getAll("staff");
  // Unbound station demos retain their existing behavior. An explicit selector
  // never silently becomes an unbound station or another person's privileges.
  if (!selectors.length)
    return <DedicatedActorContext value={undefined}>{children}</DedicatedActorContext>;
  if (!ready) return <AccessLoading />;
  const member =
    selectors.length === 1 ? state.staff.find((entry) => entry.id === selectors[0]) : undefined;
  const access = serviceAccess(member);
  if (member && canOpenRolePanel(member, responsibility))
    return (
      <DedicatedActorContext key={member.id} value={member.id}>
        {children}
      </DedicatedActorContext>
    );
  const canReturn = member && access.canUseService;
  return (
    <main className="mx-auto min-h-dvh max-w-2xl px-5 py-12 sm:px-8">
      <NativeM3Alert variant={"tertiary"} role={"status"}>
        <NativeM3AlertTitle>{"This panel is unavailable"}</NativeM3AlertTitle>
        <NativeM3AlertDescription>
          {canReturn
            ? "Open an assigned panel to continue."
            : "This sample person is unavailable or the selection is invalid. Choose an active account with completed setup to continue."}
        </NativeM3AlertDescription>
      </NativeM3Alert>
      <div className="mt-6 flex flex-wrap gap-3">
        {canReturn && (
          <Button nativeButton={false} render={<Link href={serviceWorkspaceDestination(member)} />}>
            Open my role panel
          </Button>
        )}
        <Button
          nativeButton={false}
          render={<Link href="/sign-in?preview=demo" />}
          variant={"outline"}
        >
          Choose a sample account
        </Button>
      </div>
    </main>
  );
}

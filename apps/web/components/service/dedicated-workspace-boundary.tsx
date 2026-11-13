"use client";

import { createContext, type ReactNode, Suspense, useContext } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

import { Button } from "@workspace/ui/components/button";
import { Notice } from "@workspace/ui/components/notice";
import { Skeleton } from "@workspace/ui/components/skeleton";

import { serviceAccess, type ServiceResponsibility } from "@/lib/service-workspace";
import { useRestaurantPreview, useRestaurantPreviewReady } from "@/lib/use-restaurant-preview";

const DedicatedActorContext = createContext<string | undefined>(undefined);

export function useDedicatedActor() {
  return useContext(DedicatedActorContext);
}

type BoundaryProps = {
  children: ReactNode;
  responsibility: ServiceResponsibility | "manage";
};

function AccessLoading() {
  return (
    <main
      className="mx-auto grid min-h-dvh max-w-6xl content-start gap-5 p-5 sm:p-8"
      role="status"
      aria-label="Loading workspace access"
    >
      <Skeleton className="h-20" />
      <Skeleton className="h-96" />
    </main>
  );
}

/** A saved sample persona may use only panels covered by its current duties. */
export function DedicatedWorkspaceBoundary(props: BoundaryProps) {
  return (
    <Suspense fallback={<AccessLoading />}>
      <SavedPersonaBoundary {...props} />
    </Suspense>
  );
}

function SavedPersonaBoundary({ children, responsibility }: BoundaryProps) {
  const search = useSearchParams();
  const state = useRestaurantPreview();
  const ready = useRestaurantPreviewReady();
  const selectors = search.getAll("staff");
  // Unbound station demos retain their existing behavior. An explicit selector
  // never silently becomes an unbound station or another person's privileges.
  if (!selectors.length)
    return <DedicatedActorContext value={undefined}>{children}</DedicatedActorContext>;
  if (!ready) return <AccessLoading />;
  const member =
    selectors.length === 1 ? state.staff.find((entry) => entry.id === selectors[0]) : undefined;
  const access = serviceAccess(member);
  if (member && access[responsibility])
    return (
      <DedicatedActorContext key={member.id} value={member.id}>
        {children}
      </DedicatedActorContext>
    );
  const canReturn = member && access.canUseService;
  return (
    <main className="mx-auto min-h-dvh max-w-2xl px-5 py-12 sm:px-8">
      <Notice tone="warning" title="This panel is unavailable">
        {canReturn
          ? "Your saved responsibilities do not include this panel. Open your combined workspace to continue with the work assigned to you."
          : "This sample person is unavailable or the selection is invalid. Choose an active account with completed setup to continue."}
      </Notice>
      <div className="mt-6 flex flex-wrap gap-3">
        {canReturn && (
          <Button
            nativeButton={false}
            render={<Link href={`/service?staff=${encodeURIComponent(member.id)}`} />}
          >
            Open my combined workspace
          </Button>
        )}
        <Button
          variant="outline"
          nativeButton={false}
          render={<Link href="/sign-in?preview=demo" />}
        >
          Choose a sample account
        </Button>
      </div>
    </main>
  );
}

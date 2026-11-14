"use client";

import { useState } from "react";

import { IconAlertCircle, IconArrowLeft, IconRefresh } from "@tabler/icons-react";
import { Button } from "@workspace/ui/components/button";
import { Skeleton } from "@workspace/ui/components/m3e/skeleton";

import { DedicatedWorkspaceLink as Link } from "@/components/service/dedicated-workspace-link";

import styles from "./kitchen-workspace.module.css";

export function KitchenLoadingScreen({ preview = false }: { preview?: boolean }) {
  return (
    <section
      className={styles.workspace}
      role="status"
      aria-label={preview ? "Kitchen loading preview" : "Loading kitchen screen"}
    >
      {preview && (
        <div>
          <Button
            variant="outline"
            size="sm"
            render={<Link href="/kitchen/design-states" />}
            nativeButton={false}
          >
            <IconArrowLeft aria-hidden="true" className="size-4" />
            Back to preview screens
          </Button>
          <p className="mt-4 text-caption text-muted-foreground">
            Static loading preview · Use the link above to leave this state.
          </p>
        </div>
      )}
      <span className="sr-only">Loading kitchen content…</span>
      <div className={styles.metrics}>
        {[0, 1, 2, 3].map((key) => (
          <div key={key} className={styles.metric}>
            <Skeleton className="h-4 w-20" />
            <Skeleton className="mt-2 h-8 w-14" />
            <Skeleton className="mt-2 h-3 w-24" />
          </div>
        ))}
      </div>
      <div className={styles.panel}>
        <Skeleton className="h-11 w-full" />
      </div>
      <div className={styles.recoveryGrid}>
        <div className={`${styles.panel} grid gap-5`}>
          <Skeleton className="h-6 w-36" />
          {[0, 1, 2].map((key) => (
            <div key={key} className="grid gap-3 border-t border-border py-4">
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-11 w-full" />
            </div>
          ))}
        </div>
        <div className={`${styles.panel} grid gap-5`}>
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-11 w-full" />
        </div>
      </div>
    </section>
  );
}

export function KitchenErrorScreen({
  retry,
  preview = false,
}: {
  retry?: () => void;
  preview?: boolean;
}) {
  const [attempted, setAttempted] = useState(false);
  return (
    <section
      className={`${styles.panel} mx-auto grid max-w-2xl justify-items-start gap-5`}
      aria-labelledby="kitchen-error-title"
    >
      <IconAlertCircle
        aria-hidden="true"
        className="size-10 text-restaurant-error-ink"
        stroke={1.5}
      />
      <h2 id="kitchen-error-title" className="text-title font-bold">
        Something went wrong
      </h2>
      <p className="text-body text-muted-foreground">
        We couldn’t display this kitchen screen. Try again to reload it. Your current preview
        tickets, menu edits, and preferences remain in the workspace while it recovers.
      </p>
      {preview && (
        <p className="text-caption text-muted-foreground">
          Error-state design preview · No render error has been triggered.
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <Button
          onClick={() => {
            if (retry) retry();
            else setAttempted(true);
          }}
        >
          <IconRefresh aria-hidden="true" className="size-4" />
          {preview ? "Try preview retry" : "Try again"}
        </Button>
        <Button
          variant="outline"
          render={<Link href={preview ? "/kitchen/design-states" : "/kitchen"} />}
          nativeButton={false}
        >
          <IconArrowLeft aria-hidden="true" className="size-4" />
          {preview ? "Back to preview screens" : "Back to queue"}
        </Button>
      </div>
      <p role="status" className="text-sm text-muted-foreground">
        {attempted
          ? "Preview retry shown. In live service, this would attempt to reload the failed screen."
          : ""}
      </p>
    </section>
  );
}

"use client";

import { useState } from "react";

import { IconAlertCircle, IconArrowLeft, IconRefresh } from "@tabler/icons-react";
import { Button } from "@workspace/ui/components/m3e/button";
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
            render={<Link href="/kitchen/design-states" />}
            nativeButton={false}
            variant={"outline"}
          >
            <IconArrowLeft aria-hidden="true" className="size-4" />
            Back to preview screens
          </Button>
          <p className="mt-4 text-body-small text-muted-foreground">
            Static loading preview · Use the link above to leave this state.
          </p>
        </div>
      )}
      <span className="sr-only">Loading kitchen content…</span>
      <div className={styles.metrics}>
        {[0, 1, 2, 3].map((key) => (
          <div key={key} className={styles.metric}>
            <Skeleton></Skeleton>
            <Skeleton></Skeleton>
            <Skeleton></Skeleton>
          </div>
        ))}
      </div>
      <div className={styles.panel}>
        <Skeleton></Skeleton>
      </div>
      <div className={styles.recoveryGrid}>
        <div className={`${styles.panel} grid gap-5`}>
          <Skeleton></Skeleton>
          {[0, 1, 2].map((key) => (
            <div key={key} className="grid gap-3 border-t border-border py-4">
              <Skeleton></Skeleton>
              <Skeleton></Skeleton>
              <Skeleton></Skeleton>
            </div>
          ))}
        </div>
        <div className={`${styles.panel} grid gap-5`}>
          <Skeleton></Skeleton>
          <Skeleton></Skeleton>
          <Skeleton></Skeleton>
          <Skeleton></Skeleton>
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
        className="size-10 text-on-error-container"
        stroke={1.5}
      />
      <h2 id="kitchen-error-title" className="text-headline-small font-bold">
        Something went wrong
      </h2>
      <p className="text-body-medium text-muted-foreground">
        We couldn’t display this kitchen screen. Try again to reload it. Your current preview
        tickets, menu edits, and preferences remain in the workspace while it recovers.
      </p>
      {preview && (
        <p className="text-body-small text-muted-foreground">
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
          render={<Link href={preview ? "/kitchen/design-states" : "/kitchen"} />}
          nativeButton={false}
          variant={"outline"}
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

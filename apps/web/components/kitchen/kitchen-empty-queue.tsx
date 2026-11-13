"use client";

import {
  IconArrowLeft,
  IconCheck,
  IconInfoCircle,
  IconListCheck,
  IconLock,
} from "@tabler/icons-react";
import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import { Notice } from "@workspace/ui/components/notice";
import { SlidingNumber } from "@workspace/ui/components/sliding-number";

import { DedicatedWorkspaceLink as Link } from "@/components/service/dedicated-workspace-link";

import { kitchenConnectionPreview } from "@/data/static/kitchen-settings";

import { KitchenSoundTest } from "./kitchen-controls";
import { useKitchenPreview } from "./kitchen-preview-provider";
import styles from "./kitchen-workspace.module.css";

export function KitchenEmptyQueue() {
  const preview = useKitchenPreview();
  return (
    <div className={styles.workspace}>
      <section className={styles.metrics} aria-label="Empty sample queue summary">
        <div className={styles.metric}>
          <p className={styles.metricLabel}>Open tickets</p>
          <p className={styles.metricValue}>
            <span aria-hidden="true">
              <SlidingNumber value={0} />
            </span>
            <span className="sr-only">0 open tickets in this preview</span>
          </p>
          <p className="text-caption text-muted-foreground">All clear</p>
        </div>
        <div className={styles.metric}>
          <p className={styles.metricLabel}>Last ready</p>
          <p className="text-heading font-bold">{kitchenConnectionPreview.lastReady}</p>
          <p className="text-caption text-muted-foreground">Fixed sample snapshot</p>
        </div>
        <div className={styles.metric}>
          <p className={styles.metricLabel}>Alerts</p>
          <p className="text-heading font-bold">
            {preview.preferences.newOrderSound ? "Sound on" : "Sound off"}
          </p>
          <p className="text-caption text-muted-foreground">
            {preview.preferences.attentionWarning
              ? "Attention warnings on"
              : "Attention warnings off"}
          </p>
        </div>
        <div className={styles.metric}>
          <p className={styles.metricLabel}>Connection</p>
          <p className="text-heading font-bold">Preview</p>
          <p className="text-caption text-muted-foreground">Connected sample</p>
        </div>
      </section>
      <div className={styles.recoveryGrid}>
        <section
          className={`${styles.panel} ${styles.emptyCenter}`}
          aria-labelledby="kitchen-empty-title"
        >
          <span
            aria-hidden="true"
            className="grid size-24 place-items-center rounded-full bg-restaurant-soft text-foreground"
          >
            <IconCheck className="size-10" stroke={1.5} />
          </span>
          <h2 id="kitchen-empty-title" className="text-title font-bold">
            Kitchen is all clear
          </h2>
          <p className="max-w-prose text-body text-muted-foreground">
            There are no open tickets in this empty-queue preview. A working kitchen queue would
            show new orders as they arrive.
          </p>
          <Badge variant="neutral" className="min-h-8 px-4">
            {preview.orderingPaused ? "New food ordering paused" : "Station ready for service"}
          </Badge>
          <Button
            render={<Link href="/kitchen/availability" />}
            nativeButton={false}
            variant="outline"
          >
            <IconListCheck aria-hidden="true" className="size-4" />
            Open menu availability
          </Button>
        </section>
        <section className={styles.panel} aria-labelledby="kitchen-quiet-checks">
          <h2 id="kitchen-quiet-checks" className="text-heading font-bold">
            Before the next rush
          </h2>
          <p className="mt-2 text-body text-muted-foreground">
            Optional checks while the kitchen is quiet.
          </p>
          <div className="mt-5 divide-y divide-border">
            <div className="py-5">
              <h3 className="text-sm font-semibold">Check availability</h3>
              <p className="mt-1 mb-3 text-sm text-muted-foreground">
                Confirm the sold-out items are still accurate.
              </p>
              <Button
                variant="outline"
                size="sm"
                render={<Link href="/kitchen/availability" />}
                nativeButton={false}
              >
                Review menu
              </Button>
            </div>
            <div className="py-5">
              <h3 className="mb-3 text-sm font-semibold">Test kitchen sound</h3>
              <KitchenSoundTest />
            </div>
            <div className="py-5">
              <h3 className="text-sm font-semibold">Lock when unattended</h3>
              <p className="mt-1 mb-3 text-sm text-muted-foreground">
                Try the station lock without ending your preview.
              </p>
              <Button variant="outline" size="sm" onClick={() => preview.setSession("locked")}>
                <IconLock aria-hidden="true" className="size-4" />
                Lock station
              </Button>
            </div>
          </div>
        </section>
      </div>
      <Notice tone="neutral" icon={<IconInfoCircle className="size-4" />}>
        This is a separate empty-state fixture. Your working queue and menu edits are preserved; no
        tickets have been removed or marked served.
      </Notice>
      <div>
        <Button render={<Link href="/kitchen" />} nativeButton={false} variant="outline">
          <IconArrowLeft aria-hidden="true" className="size-4" />
          Return to working queue
        </Button>
      </div>
    </div>
  );
}

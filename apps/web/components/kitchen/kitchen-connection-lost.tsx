"use client";

import { useEffect, useRef } from "react";

import {
  IconAlertCircle,
  IconArrowLeft,
  IconInfoCircle,
  IconRefresh,
  IconWifiOff,
} from "@tabler/icons-react";
import { ActivityRecord, useActivityOpened } from "@workspace/ui/components/activity";
import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import { Notice } from "@workspace/ui/components/notice";
import { SlidingNumber } from "@workspace/ui/components/sliding-number";

import { kitchenLane, kitchenNeedsAttention } from "@/lib/kitchen-queue";

import { PreviewReference } from "@/components/preview-reference";
import { DedicatedWorkspaceLink as Link } from "@/components/service/dedicated-workspace-link";

import { kitchenConnectionPreview } from "@/data/static/kitchen-settings";

import { KitchenActivityBadge } from "./kitchen-activity";
import { useKitchenPreview } from "./kitchen-preview-provider";
import { TicketItems, TicketStatus } from "./kitchen-ticket";
import styles from "./kitchen-workspace.module.css";

export function KitchenConnectionLost() {
  const preview = useKitchenPreview();
  const title = useRef<HTMLHeadingElement>(null);
  const saved = preview.tickets.filter((ticket) => kitchenLane(ticket) !== null);
  useEffect(() => {
    if (preview.session === "active") title.current?.focus();
  }, [preview.session]);
  useActivityOpened(
    preview.session === "active" && preview.disconnected
      ? saved.map((ticket) => `kitchen:${ticket.id}`)
      : [],
    `connection-lost:${preview.viewRevision}`,
  );

  return (
    <div className={styles.workspace}>
      <Notice tone="error" icon={<IconWifiOff className="size-5" />}>
        <h2
          id="kitchen-connection-title"
          ref={title}
          tabIndex={-1}
          className="text-heading font-bold outline-none"
        >
          Connection lost
        </h2>
        <p className="mt-2">
          Your saved sample tickets remain visible. Order and menu changes are paused until you
          restore the connected preview.
        </p>
      </Notice>
      <div className={styles.recoveryGrid}>
        <section className={styles.panel} aria-labelledby="kitchen-saved-tickets">
          <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 id="kitchen-saved-tickets" className="text-heading font-bold">
                Saved tickets
              </h2>
              <p className="mt-2 text-body text-muted-foreground">
                Open a ticket to read its items and preparation notes.
              </p>
            </div>
            <Badge variant="neutral">
              <span aria-hidden="true">
                <SlidingNumber value={saved.length} />
              </span>
              <span className="sr-only">{saved.length}</span> tickets
            </Badge>
          </div>
          {saved.length ? (
            <div>
              {saved.map((ticket) => (
                <ActivityRecord key={ticket.id} ids={[`kitchen:${ticket.id}`]}>
                  <details className={styles.savedTicket}>
                    <summary>
                      <span className="inline-flex w-[calc(100%-1.5rem)] flex-wrap items-center justify-between gap-3 align-middle">
                        <span className="text-sm font-semibold">
                          #<PreviewReference id={ticket.id} /> · Table{" "}
                          {String(ticket.table).padStart(2, "0")}
                        </span>
                        <span className="flex flex-wrap items-center gap-2">
                          <TicketStatus ticket={ticket} />
                          <KitchenActivityBadge id={ticket.id} />
                          <span
                            className={`text-caption tabular-nums ${preview.preferences.attentionWarning && kitchenNeedsAttention(ticket, preview.preferences.attentionMinutes) ? "font-semibold text-restaurant-error-ink" : "text-muted-foreground"}`}
                          >
                            {ticket.minutes} min
                          </span>
                        </span>
                      </span>
                    </summary>
                    <div className="mt-4">
                      <TicketItems ticket={ticket} detailed />
                      <p className="mt-4 flex items-start gap-2 text-caption text-muted-foreground">
                        <IconAlertCircle aria-hidden="true" className="size-4 shrink-0" />
                        Actions are paused until you return to the connected preview.
                      </p>
                    </div>
                  </details>
                </ActivityRecord>
              ))}
            </div>
          ) : (
            <Notice tone="neutral" icon={<IconInfoCircle className="size-4" />}>
              There are no active tickets in this sample snapshot.
            </Notice>
          )}
          <div className="mt-5">
            <Notice tone="neutral" icon={<IconInfoCircle className="size-4" />}>
              Do not recreate received orders while offline. This preview preserves the existing
              tickets, menu edits, and preferences.
            </Notice>
          </div>
        </section>

        <section
          className={`${styles.panel} grid justify-items-center gap-6 text-center`}
          aria-labelledby="kitchen-recovery-heading"
        >
          <span
            aria-hidden="true"
            className="grid size-20 place-items-center rounded-full bg-muted text-muted-foreground"
          >
            <IconWifiOff className="size-9" stroke={1.5} />
          </span>
          <div>
            <h2 id="kitchen-recovery-heading" className="text-title font-bold">
              Waiting to reconnect
            </h2>
            <p className="mt-3 text-body text-muted-foreground">
              The offline design preview stays disconnected until you choose to restore it. No
              server retry is sent.
            </p>
          </div>
          <dl className="grid w-full gap-5 border-y border-border py-5">
            <div>
              <dt className="text-caption text-muted-foreground">Last successful sample sync</dt>
              <dd className="mt-1 text-body font-semibold tabular-nums">
                {kitchenConnectionPreview.lastSync}
              </dd>
            </div>
            <div>
              <dt className="text-caption text-muted-foreground">Preview retry attempts</dt>
              <dd className="mt-1 text-heading font-semibold">
                <span aria-hidden="true">
                  <SlidingNumber value={preview.retryAttempts} />
                </span>
                <span className="sr-only">{preview.retryAttempts} attempts</span>
              </dd>
            </div>
          </dl>
          <div role="status" aria-atomic="true" className="w-full">
            {preview.retryAttempts > 0 && (
              <Notice tone="warning" icon={<IconAlertCircle className="size-4" />}>
                Preview retry did not reconnect. Your work is still preserved.
              </Notice>
            )}
          </div>
          <div className="grid w-full gap-3">
            <Button variant="outline" onClick={preview.retryConnection}>
              <IconRefresh aria-hidden="true" className="size-4" />
              Retry preview
            </Button>
            <Button
              render={<Link href="/kitchen" />}
              nativeButton={false}
              onClick={() => preview.setConnected(true)}
            >
              <IconArrowLeft aria-hidden="true" className="size-4" />
              Restore connected preview
            </Button>
          </div>
        </section>
      </div>
    </div>
  );
}

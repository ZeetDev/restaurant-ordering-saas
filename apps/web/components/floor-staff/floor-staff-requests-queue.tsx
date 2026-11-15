"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";

import { ActivityRecord, useActivity, useActivityOpened } from "@workspace/ui/behavior/activity";
import { Badge } from "@workspace/ui/components/m3e/badge";
import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Input } from "@workspace/ui/components/m3e/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@workspace/ui/components/m3e/tabs";

import Link from "@/components/service/operation-navigation";

import { FloorActivityBadge } from "./floor-staff-activity";
import { useFloorStaffPreview } from "./floor-staff-preview-provider";
import { FloorStaffRequestComposer } from "./floor-staff-request-composer";
import styles from "./floor-staff-requests-queue.module.css";
import { FloorCount, FloorPreviewNotice } from "./floor-staff-service-shared";

export function FloorStaffRequestsQueue() {
  const { requests, requestCount, online, completeRequest, reopenRequest } = useFloorStaffPreview();
  const { acknowledge } = useActivity();
  const [status, setStatus] = useState("open");
  const [search, setSearch] = useState("");
  const [receiptId, setReceiptId] = useState<string | null>(null);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const receiptRef = useRef<HTMLDivElement>(null);
  const actionRefs = useRef(new Map<string, HTMLButtonElement>());
  const query = search
    .trim()
    .toLowerCase()
    .replace(/^table\s*/, "");
  const matches = (request: (typeof requests)[number]) =>
    !query ||
    String(request.table) === query ||
    request.label.toLowerCase().includes(query) ||
    request.message.toLowerCase().includes(query) ||
    request.id.toLowerCase().includes(query);
  const visible = requests
    .filter((request) => request.completed === (status === "completed") && matches(request))
    .sort((a, b) =>
      status === "completed" ? (b.completedAt ?? 0) - (a.completedAt ?? 0) : b.minutes - a.minutes,
    );
  const receipt = requests.find(
    (request) => request.id === receiptId && request.completed && matches(request),
  );
  // Keep the last completion in its original queue position as a recoverable receipt.
  const rows =
    status === "open" && receipt
      ? [...visible, receipt].sort((a, b) => b.minutes - a.minutes)
      : visible;
  const completedCount = requests.filter((request) => request.completed).length;

  useActivityOpened(
    visible.map((request) => `request:${request.id}`),
    status,
  );

  useEffect(() => {
    if (receiptId) receiptRef.current?.focus({ preventScroll: true });
    else if (focusId) actionRefs.current.get(focusId)?.focus({ preventScroll: true });
  }, [receiptId, focusId]);

  function changeStatus(value: string) {
    setReceiptId(null);
    setFocusId(null);
    setStatus(value);
  }

  return (
    <div className="p-5 sm:p-6 lg:p-8">
      <div className={styles.surface}>
        <span className="sr-only" role="status">
          {announcement}
        </span>
        <FloorPreviewNotice showFeedback={false} />
        <FloorStaffRequestComposer
          onCreated={() => {
            changeStatus("open");
            setSearch("");
          }}
        />
        <Tabs value={status} onValueChange={changeStatus}>
          <div className={styles.toolbar}>
            <TabsList aria-label="Service request status" variant={"segmented"}>
              <TabsTrigger
                value="open"
                onClick={() => {
                  if (status === "open")
                    acknowledge(visible.map((request) => `request:${request.id}`));
                }}
              >
                <Icon name="notifications_active" aria-hidden="true" /> Open
                <span className={styles.tabCount}>
                  <FloorCount value={requestCount} />
                </span>
                <FloorActivityBadge group="requests:open"></FloorActivityBadge>
              </TabsTrigger>
              <TabsTrigger
                value="completed"
                onClick={() => {
                  if (status === "completed")
                    acknowledge(visible.map((request) => `request:${request.id}`));
                }}
              >
                <Icon name="done_all" aria-hidden="true" /> Completed
                <span className={styles.tabCount}>
                  <FloorCount value={completedCount} />
                </span>
                <FloorActivityBadge group="requests:completed"></FloorActivityBadge>
              </TabsTrigger>
            </TabsList>
            <div className={styles.search}>
              <label htmlFor="service-request-search" className="sr-only">
                Search requests
              </label>
              <Icon
                name="search"
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                id="service-request-search"
                type="search"
                placeholder="Search table or request"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              ></Input>
              {search && (
                <Button
                  aria-label="Clear request search"
                  onClick={() => setSearch("")}
                  variant={"ghost"}
                  size={"icon"}
                >
                  <Icon name="close" aria-hidden="true" />
                </Button>
              )}
            </div>
          </div>
          <div className={styles.queueContext}>
            <p className="flex items-center gap-2">
              <Icon name="sort" aria-hidden="true" className="size-4" />
              {status === "open" ? "Oldest requests first" : "Most recently completed first"}
            </p>
            <p role="status" aria-atomic="true">
              <FloorCount value={visible.length} /> {visible.length === 1 ? "request" : "requests"}
              {search ? " found" : status === "open" ? " to help with" : " completed"}
            </p>
          </div>
          {(["open", "completed"] as const).map((tab) => (
            <TabsContent key={tab} value={tab}>
              <section
                className={styles.queue}
                aria-label={tab === "open" ? "Open guest requests" : "Completed guest requests"}
              >
                {rows.length ? (
                  <>
                    <div className={styles.columnLabels} aria-hidden="true">
                      <span>Table</span>
                      <span>Guest request</span>
                      <span>{tab === "open" ? "Waiting" : "Completed"}</span>
                      <span />
                    </div>
                    <ul className="divide-y divide-border">
                      {rows.map((request) => (
                        <li key={request.id}>
                          {tab === "open" && request.completed ? (
                            <div ref={receiptRef} tabIndex={-1} className={styles.receipt}>
                              <span className={styles.receiptIcon}>
                                <Icon name="done_all" aria-hidden="true" className="size-5" />
                              </span>
                              <div className="min-w-0 flex-1" role="status">
                                <p className="text-sm font-semibold">
                                  Request completed for Table {request.table}
                                </p>
                                <p className="mt-1 text-sm text-muted-foreground">
                                  {request.label} completed.
                                </p>
                              </div>
                              <Button
                                disabled={!online}
                                aria-label={`Undo completion of ${request.label} for Table ${request.table}`}
                                onClick={() => {
                                  acknowledge([`request:${request.id}`]);
                                  reopenRequest(request.id);
                                  setReceiptId(null);
                                  setFocusId(request.id);
                                  setAnnouncement(
                                    `${request.label} reopened for Table ${request.table}.`,
                                  );
                                }}
                                variant={"outline"}
                              >
                                <Icon name="undo" aria-hidden="true" /> Undo
                              </Button>
                            </div>
                          ) : (
                            <ActivityRecord ids={[`request:${request.id}`]}>
                              <article
                                className={styles.row}
                                aria-label={`${request.label}, Table ${request.table}`}
                              >
                                <div className={styles.table}>
                                  <Link
                                    href={`/floor-staff/tables/${request.table}`}
                                    className={styles.tableLink}
                                  >
                                    Table {request.table}
                                    <Icon
                                      name="north_east"
                                      aria-hidden="true"
                                      className="size-4 text-muted-foreground"
                                    />
                                  </Link>
                                  <span className="text-xs text-muted-foreground">
                                    {request.id}
                                  </span>
                                </div>
                                <div className={styles.request}>
                                  <Image
                                    src={request.image}
                                    alt=""
                                    width={52}
                                    height={52}
                                    sizes="52px"
                                    draggable={false}
                                    className="size-13 shrink-0 object-contain"
                                  />
                                  <div className="min-w-0">
                                    <h2 className="flex flex-wrap items-center gap-2 text-base font-semibold">
                                      {request.label}
                                      <FloorActivityBadge
                                        id={`request:${request.id}`}
                                        interactive
                                      ></FloorActivityBadge>
                                    </h2>
                                    <p className="mt-1 max-w-prose text-sm/6 wrap-anywhere text-muted-foreground">
                                      {request.message}
                                    </p>
                                  </div>
                                </div>
                                <div className={styles.timing}>
                                  {request.completed ? (
                                    <span className="flex flex-col gap-1 text-sm">
                                      <span className="flex items-center gap-1.5 font-semibold text-on-secondary-container">
                                        <Icon
                                          name="done_all"
                                          aria-hidden="true"
                                          className="size-4"
                                        />{" "}
                                        Done
                                      </span>
                                      {request.completedAt && (
                                        <time
                                          className="text-xs text-muted-foreground tabular-nums"
                                          dateTime={new Date(request.completedAt).toISOString()}
                                        >
                                          {new Date(request.completedAt).toLocaleTimeString(
                                            "en-IN",
                                            { hour: "numeric", minute: "2-digit" },
                                          )}
                                        </time>
                                      )}
                                    </span>
                                  ) : (
                                    <Badge variant={"tertiary"}>
                                      <Icon name="schedule" aria-hidden="true" />
                                      <FloorCount value={request.minutes} /> min
                                      <span className="sr-only"> waiting</span>
                                    </Badge>
                                  )}
                                </div>
                                <div className={styles.action}>
                                  {request.completed ? (
                                    <span className="text-sm text-muted-foreground">
                                      Guest helped
                                    </span>
                                  ) : (
                                    <Button
                                      ref={(element) => {
                                        if (element) actionRefs.current.set(request.id, element);
                                        else actionRefs.current.delete(request.id);
                                      }}
                                      disabled={!online}
                                      aria-label={`Complete ${request.label} for Table ${request.table}`}
                                      onClick={() => {
                                        acknowledge([`request:${request.id}`]);
                                        completeRequest(request.id);
                                        setFocusId(null);
                                        setReceiptId(request.id);
                                        setAnnouncement("");
                                      }}
                                      variant={"outline"}
                                    >
                                      <Icon name="check" aria-hidden="true" /> Complete
                                    </Button>
                                  )}
                                </div>
                              </article>
                            </ActivityRecord>
                          )}
                        </li>
                      ))}
                    </ul>
                  </>
                ) : (
                  <div className={styles.empty}>
                    <span className={styles.emptyIcon}>
                      {search ? (
                        <Icon name="search" aria-hidden="true" className="size-6" />
                      ) : tab === "open" ? (
                        <Icon name="done_all" aria-hidden="true" className="size-6" />
                      ) : (
                        <Icon name="schedule" aria-hidden="true" className="size-6" />
                      )}
                    </span>
                    <h2 className="text-title-large font-bold">
                      {search
                        ? "No matching requests"
                        : tab === "open"
                          ? "All requests are complete"
                          : "No completed requests yet"}
                    </h2>
                    <p className="mt-2 max-w-sm text-sm/6 text-muted-foreground">
                      {search
                        ? "Try a table number, request, or guest message."
                        : tab === "open"
                          ? "New guest requests will appear here. You’re all caught up."
                          : "Requests you complete will appear here for service handoff."}
                    </p>
                    {search && (
                      <Button onClick={() => setSearch("")} variant={"outline"}>
                        Clear search
                      </Button>
                    )}
                  </div>
                )}
              </section>
            </TabsContent>
          ))}
        </Tabs>
        <p className="flex items-start gap-2 text-xs/5 text-muted-foreground">
          <Icon name="info" aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <span className="min-w-0">
            Complete a request once the guest has what they need. Manage food delivery in Ready to
            Serve.
          </span>
        </p>
      </div>
    </div>
  );
}

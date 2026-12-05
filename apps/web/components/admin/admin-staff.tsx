"use client";

import { useState } from "react";

import { ActivityRecord, useActivity, useActivityOpened } from "@workspace/ui/behavior/activity";
import {
  Alert as NativeM3Alert,
  AlertDescription as NativeM3AlertDescription,
  AlertTitle as NativeM3AlertTitle,
} from "@workspace/ui/components/m3e/alert";
import { Badge } from "@workspace/ui/components/m3e/badge";
import { Button } from "@workspace/ui/components/m3e/button";
import {
  Card as NativeM3Card,
  CardContent as NativeM3CardContent,
} from "@workspace/ui/components/m3e/card";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Input } from "@workspace/ui/components/m3e/input";
import { Skeleton } from "@workspace/ui/components/m3e/skeleton";
import { Typography } from "@workspace/ui/components/m3e/typography";

import { effectiveStaffPanels } from "@/lib/admin-access";
import { localDemoMode } from "@/lib/deployment-mode";
import { useRestaurantPreview, useRestaurantPreviewReady } from "@/lib/use-restaurant-preview";

import { DedicatedWorkspaceLink as Link } from "@/components/service/dedicated-workspace-link";

import { adminCurrentStaffId, adminStaffRoles } from "@/data/static/admin-staff";

import { AdminActivityBadge } from "./admin-activity";
import { AdminPanelHeading, AdminSelect, AdminValue } from "./admin-ui";

export function AdminStaff() {
  const state = useRestaurantPreview();
  const ready = useRestaurantPreviewReady();
  const { acknowledge } = useActivity();
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("all");
  const [status, setStatus] = useState("all");
  const visible = state.staff.filter(
    (member) =>
      (role === "all" || member.role === role) &&
      (status === "all" || member.active === (status === "active")) &&
      `${member.name} ${member.contact} ${member.username ?? ""}`
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  );
  useActivityOpened(
    ready ? visible.map((member) => `staff:${member.id}`) : [],
    `staff:${ready}:${search}:${role}:${status}`,
  );
  const active = state.staff.filter((member) => member.active);
  return (
    <div className="grid min-w-0 gap-6">
      <NativeM3Alert variant={"info"} role={"status"}>
        {<Icon name="info" className="size-5" />}
        <NativeM3AlertTitle>{"One person, one account"}</NativeM3AlertTitle>
        <NativeM3AlertDescription>
          {localDemoMode
            ? "Choose each person’s panels and share their username and setup code privately."
            : "Give each person a primary role. These individual sample accounts are a design preview; no invitations or password messages are sent."}
        </NativeM3AlertDescription>
      </NativeM3Alert>
      <dl className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {[
          ["Active accounts", active.length],
          ["Inactive accounts", state.staff.length - active.length],
          ["Active managers", active.filter((member) => member.role === "manager").length],
          ["Active owners", active.filter((member) => member.role === "owner").length],
        ].map(([label, value]) => (
          <NativeM3Card key={label} variant={"outlined"}>
            <NativeM3CardContent>
              <dt className="text-body-medium text-muted-foreground">{label}</dt>
              <dd className="mt-2 text-headline-small font-bold">
                <AdminValue value={Number(value)} />
              </dd>
            </NativeM3CardContent>
          </NativeM3Card>
        ))}
      </dl>
      <div className="flex min-w-0 flex-wrap items-end gap-4">
        <label className="grid min-w-0 flex-1 basis-56 gap-2 text-label-large font-semibold">
          Search staff
          <Input
            type="search"
            leftIcon={<Icon name="search" />}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Name, username, email or phone"
          ></Input>
        </label>
        <AdminSelect
          label="Role"
          value={role}
          onChange={setRole}
          options={[{ value: "all", label: "All roles" }, ...adminStaffRoles]}
        />
        <AdminSelect
          label="Account status"
          value={status}
          onChange={setStatus}
          options={[
            { value: "all", label: "All statuses" },
            { value: "active", label: "Active" },
            { value: "inactive", label: "Inactive" },
          ]}
        />
        <Button nativeButton={false} render={<Link href="/admin/staff/new" />} disabled={!ready}>
          <Icon name="add" aria-hidden="true" />
          Add staff
        </Button>
      </div>
      <div className="grid min-w-0 items-start gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(17rem,1fr)]">
        <NativeM3Card variant={"outlined"}>
          <NativeM3CardContent>
            <AdminPanelHeading
              title="Team members"
              description="Main Outlet · Edit individual accounts or manage their sign-in access."
            >
              <span className="text-body-small text-muted-foreground">
                <AdminValue value={visible.length} /> of <AdminValue value={state.staff.length} />{" "}
                members
              </span>
            </AdminPanelHeading>
            {!ready ? (
              <div className="grid gap-4" role="status" aria-label="Loading staff">
                <Skeleton></Skeleton>
                <Skeleton></Skeleton>
                <Skeleton></Skeleton>
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {visible.map((member) => {
                  const memberRole = adminStaffRoles.find((entry) => entry.value === member.role)!;
                  return (
                    <li key={member.id} className="py-4 first:pt-0">
                      <ActivityRecord ids={[`staff:${member.id}`]}>
                        <div className="flex min-w-0 flex-wrap items-start gap-3">
                          <span
                            aria-hidden="true"
                            className="grid size-11 shrink-0 place-items-center rounded-full bg-secondary-container text-label-large font-semibold"
                          >
                            {member.name
                              .split(/\s+/)
                              .slice(0, 2)
                              .map((part) => part[0])
                              .join("")}
                          </span>
                          <div className="min-w-0 flex-1 basis-40">
                            <p className="text-label-large font-semibold wrap-anywhere">
                              {member.name}
                              {member.id === adminCurrentStaffId && (
                                <span className="ml-2 text-body-small text-muted-foreground">
                                  You
                                </span>
                              )}
                            </p>
                            <p className="mt-1 text-body-medium wrap-anywhere text-muted-foreground">
                              {member.username ?? member.contact}
                            </p>
                          </div>
                          <Badge
                            variant={((value: string) =>
                              value === "success" ||
                              value === "info" ||
                              value === "vegetarian" ||
                              value === "mild"
                                ? "secondary"
                                : value === "warning" || value === "medium"
                                  ? "tertiary"
                                  : value === "hot" || value === "nonVegetarian"
                                    ? "destructive"
                                    : value === "neutral"
                                      ? "outline"
                                      : "default")(member.active ? "success" : "neutral")}
                          >
                            {member.active ? "Active" : "Inactive"}
                          </Badge>
                          <AdminActivityBadge ids={[`staff:${member.id}`]} />
                        </div>
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 sm:pl-14">
                          <div className="min-w-0 text-body-medium">
                            <Typography variant="B2">
                              {member.username
                                ? effectiveStaffPanels(member)
                                    .map(
                                      (panel) =>
                                        adminStaffRoles.find((entry) => entry.value === panel)
                                          ?.label,
                                    )
                                    .join(", ")
                                : `${memberRole.label} · ${memberRole.dashboard}`}
                            </Typography>
                            <p className="mt-1 text-body-small text-muted-foreground">
                              {member.lastActive}
                            </p>
                            {member.accessReady === false && (
                              <p className="mt-1 text-body-small text-on-tertiary-container">
                                Account setup pending
                              </p>
                            )}
                            {member.setupRequests > 0 && (
                              <p className="mt-1 text-body-small text-muted-foreground">
                                <AdminValue value={member.setupRequests} /> access requests
                                previewed · no message sent
                              </p>
                            )}
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <Button
                              nativeButton={false}
                              render={
                                <Link
                                  href={`/admin/staff/${member.id}/access`}
                                  onClick={() => acknowledge([`staff:${member.id}`])}
                                />
                              }
                              aria-label={`Manage access for ${member.name}`}
                              variant={"secondary"}
                            >
                              Manage access
                            </Button>
                            <Button
                              nativeButton={false}
                              render={
                                <Link
                                  href={`/admin/staff/${member.id}`}
                                  onClick={() => acknowledge([`staff:${member.id}`])}
                                />
                              }
                              aria-label={`Edit ${member.name}`}
                              variant={"outline"}
                            >
                              Edit account
                              <Icon name="arrow_forward" aria-hidden="true" />
                            </Button>
                          </div>
                        </div>
                      </ActivityRecord>
                    </li>
                  );
                })}
              </ul>
            )}
            {ready && !visible.length && (
              <div className="grid justify-items-start gap-3 py-8">
                <h3 className="text-title-large font-bold">No matching staff</h3>
                <p className="text-body-medium text-muted-foreground">
                  Try another name, role or account status.
                </p>
                <Button
                  onClick={() => {
                    setSearch("");
                    setRole("all");
                    setStatus("all");
                  }}
                  variant={"outline"}
                >
                  Clear filters
                </Button>
              </div>
            )}
          </NativeM3CardContent>
        </NativeM3Card>
        <NativeM3Card variant={"outlined"}>
          <NativeM3CardContent>
            <AdminPanelHeading
              title="Role guide"
              description="One primary role keeps responsibilities clear."
            />
            <dl className="divide-y divide-border">
              {adminStaffRoles.map((entry) => (
                <div key={entry.value} className="py-4 first:pt-0">
                  <dt className="text-label-large font-semibold">{entry.label}</dt>
                  <dd className="mt-1 text-body-medium text-muted-foreground">
                    {entry.description}
                  </dd>
                </div>
              ))}
            </dl>
            <NativeM3Alert variant={"tertiary"} role={"status"}>
              <NativeM3AlertTitle>{"Keep credentials private"}</NativeM3AlertTitle>
              <NativeM3AlertDescription>
                Never share Owner credentials or reveal passwords. Real setup links and access
                checks will be handled by the authentication service.
              </NativeM3AlertDescription>
            </NativeM3Alert>
          </NativeM3CardContent>
        </NativeM3Card>
      </div>
    </div>
  );
}

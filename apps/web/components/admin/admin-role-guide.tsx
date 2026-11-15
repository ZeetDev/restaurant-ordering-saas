"use client";

import {
  Alert as NativeM3Alert,
  AlertDescription as NativeM3AlertDescription,
  AlertTitle as NativeM3AlertTitle,
} from "@workspace/ui/components/m3e/alert";
import { Badge } from "@workspace/ui/components/m3e/badge";
import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";

import { effectiveStaffResponsibilities } from "@/lib/admin-access";

import { DedicatedWorkspaceLink as Link } from "@/components/service/dedicated-workspace-link";

import {
  type AdminStaffRole,
  adminStaffRoles,
  type ServiceResponsibility,
  staffServiceResponsibilities,
} from "@/data/static/admin-staff";

import { AdminPanelHeading } from "./admin-ui";

export function AdminRoleGuide({
  role,
  responsibilities,
}: {
  role: AdminStaffRole;
  responsibilities?: ServiceResponsibility[];
}) {
  const selected = adminStaffRoles.find((entry) => entry.value === role)!;
  const duties = effectiveStaffResponsibilities({ role, responsibilities });
  const restrictions = selected.restricted.filter(
    (label) =>
      !(
        (/Payment settlement|Recording payments/.test(label) && duties.includes("cashier")) ||
        (/Kitchen preparation/.test(label) && duties.includes("kitchen"))
      ),
  );
  return (
    <>
      <AdminPanelHeading
        title={`Selected role · ${selected.label}`}
        description="Review the intended dashboard and responsibilities."
      >
        <Badge variant={"secondary"}>{selected.label}</Badge>
      </AdminPanelHeading>
      <div className="grid gap-3 border-b border-border pb-5">
        <p className="text-label-large font-semibold">{selected.dashboard} dashboard</p>
        <p className="text-body-medium text-muted-foreground">{selected.description}</p>
        <Button
          nativeButton={false}
          render={<Link href={selected.href} target="_blank" rel="noopener noreferrer" />}
          variant={"outline"}
        >
          Open dashboard preview <Icon name="north_east" aria-hidden="true" />
        </Button>
      </div>
      <h3 className="mt-6 text-label-large font-semibold">Primary role includes</h3>
      <ul className="mt-3 grid gap-3">
        {selected.allowed.map((label) => (
          <li key={label} className="flex gap-2 text-body-medium">
            <Icon
              name="check"
              aria-hidden="true"
              className="size-5 shrink-0 text-on-secondary-container"
            />
            {label}
          </li>
        ))}
      </ul>
      <h3 className="mt-6 text-label-large font-semibold">Assigned service duties</h3>
      <p className="mt-2 text-body-medium text-muted-foreground">
        {role === "owner"
          ? "The Owner can switch between Admin, Kitchen, Floor service and Cashier."
          : "This person uses their primary role panel. Only the Owner can switch between panels."}
      </p>
      <ul className="mt-3 grid gap-3">
        {staffServiceResponsibilities
          .filter((duty) => duties.includes(duty.value))
          .map((duty) => (
            <li key={duty.value} className="flex gap-2 text-body-medium">
              <Icon
                name="check"
                aria-hidden="true"
                className="size-5 shrink-0 text-on-secondary-container"
              />
              <span>
                <span className="font-semibold">{duty.label}: </span>
                {duty.description}
              </span>
            </li>
          ))}
      </ul>
      <h3 className="mt-6 text-label-large font-semibold">Outside assigned access</h3>
      <ul className="mt-3 grid gap-3">
        {restrictions.map((label) => (
          <li key={label} className="flex gap-2 text-body-medium text-muted-foreground">
            <Icon name="remove" aria-hidden="true" className="size-5 shrink-0" />
            {label}
          </li>
        ))}
      </ul>
      <NativeM3Alert variant={"info"} role={"status"}>
        <NativeM3AlertTitle>{"Access preview"}</NativeM3AlertTitle>
        <NativeM3AlertDescription>
          These roles describe the intended permissions. Saving here does not create a sign-in,
          change a live session or grant access.
        </NativeM3AlertDescription>
      </NativeM3Alert>
    </>
  );
}

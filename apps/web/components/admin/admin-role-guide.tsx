"use client";

import Link from "next/link";

import { IconArrowUpRight, IconCheck, IconMinus } from "@tabler/icons-react";
import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import { Notice } from "@workspace/ui/components/notice";

import { type AdminStaffRole, adminStaffRoles } from "@/data/static/admin-staff";

import { AdminPanelHeading } from "./admin-ui";

export function AdminRoleGuide({ role }: { role: AdminStaffRole }) {
  const selected = adminStaffRoles.find((entry) => entry.value === role)!;
  return (
    <>
      <AdminPanelHeading
        title={`Selected role · ${selected.label}`}
        description="Review the intended dashboard and responsibilities."
      >
        <Badge variant="info">{selected.label}</Badge>
      </AdminPanelHeading>
      <div className="grid gap-3 border-b border-border pb-5">
        <p className="text-label font-semibold">{selected.dashboard} dashboard</p>
        <p className="text-body text-muted-foreground">{selected.description}</p>
        <Button
          variant="outline"
          nativeButton={false}
          render={<Link href={selected.href} target="_blank" rel="noopener noreferrer" />}
        >
          Open dashboard preview <IconArrowUpRight aria-hidden="true" />
        </Button>
      </div>
      <h3 className="mt-6 text-label font-semibold">Can access</h3>
      <ul className="mt-3 grid gap-3">
        {selected.allowed.map((label) => (
          <li key={label} className="flex gap-2 text-body">
            <IconCheck aria-hidden="true" className="size-5 shrink-0 text-restaurant-success-ink" />
            {label}
          </li>
        ))}
      </ul>
      <h3 className="mt-6 text-label font-semibold">Outside this role</h3>
      <ul className="mt-3 grid gap-3">
        {selected.restricted.map((label) => (
          <li key={label} className="flex gap-2 text-body text-muted-foreground">
            <IconMinus aria-hidden="true" className="size-5 shrink-0" />
            {label}
          </li>
        ))}
      </ul>
      <Notice tone="info" className="mt-6" title="Access preview">
        These roles describe the intended permissions. Saving here does not create a sign-in, change
        a live session or grant access.
      </Notice>
    </>
  );
}

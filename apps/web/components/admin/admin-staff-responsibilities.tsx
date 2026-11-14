"use client";

import { Checkbox } from "@workspace/ui/components/m3e/checkbox";

import { effectiveStaffResponsibilities } from "@/lib/admin-access";

import {
  type AdminStaffDraft,
  type ServiceResponsibility,
  staffServiceResponsibilities,
} from "@/data/static/admin-staff";

export function AdminStaffResponsibilities({
  id,
  draft,
  error,
  onChange,
}: {
  id: string;
  draft: Pick<AdminStaffDraft, "role" | "responsibilities">;
  error?: string;
  onChange: (responsibilities: ServiceResponsibility[]) => void;
}) {
  const duties = effectiveStaffResponsibilities(draft);
  return (
    <fieldset
      id={id}
      tabIndex={-1}
      className="min-w-0 border-t border-border pt-5 outline-none focus-visible:ring-2 focus-visible:ring-ring"
      aria-describedby={error ? `${id}-error` : `${id}-help`}
    >
      <legend className="text-title-large font-bold">Service responsibilities</legend>
      <p id={`${id}-help`} className="mt-2 text-body-medium text-muted-foreground">
        Choose this person’s service duties. Their primary role stays included. Only the Owner can
        switch between role panels; extra duties do not grant another panel. Changing the primary
        role restores its default duties.
      </p>
      <div className="mt-3 divide-y divide-border">
        {staffServiceResponsibilities.map((duty) => {
          const fixed = draft.role === "owner" || duty.value === draft.role;
          return (
            <label key={duty.value} className="flex min-h-14 items-center gap-3 py-3">
              <Checkbox
                checked={duties.includes(duty.value)}
                disabled={fixed}
                onCheckedChange={(checked) =>
                  onChange(
                    checked
                      ? [...duties, duty.value]
                      : duties.filter((value) => value !== duty.value),
                  )
                }
              ></Checkbox>
              <span className="min-w-0">
                <span className="block text-label-large font-semibold">
                  {duty.label}
                  {fixed ? " · Included" : ""}
                </span>
                <span className="mt-1 block text-body-small text-muted-foreground">
                  {duty.description}
                </span>
              </span>
            </label>
          );
        })}
      </div>
      {error && (
        <p id={`${id}-error`} className="mt-2 text-body-small text-on-error-container">
          {error}
        </p>
      )}
    </fieldset>
  );
}

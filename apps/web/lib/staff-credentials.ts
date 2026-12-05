import { z } from "zod";

import { staffPanels } from "../data/static/admin-staff";

export const managedStaffInputSchema = z
  .object({
    id: z.string().min(1).max(100),
    name: z.string().trim().min(1, "Enter this person’s name.").max(80),
    email: z
      .string()
      .trim()
      .max(120)
      .refine(
        (value) => !value || z.email().safeParse(value).success,
        "Enter a valid email address or leave this blank.",
      )
      .optional(),
    panels: z
      .array(z.enum(staffPanels))
      .min(1, "Choose at least one panel.")
      .max(4)
      .refine((panels) => new Set(panels).size === panels.length),
    expectedRevision: z.number().int().nonnegative(),
    action: z.enum(["issue", "issue-manual", "save", "revoke"]),
  })
  .strict();

export type ManagedStaffInput = z.infer<typeof managedStaffInputSchema>;
export type StaffSetupReceipt = {
  username: string;
  revision: number;
  code?: string;
  expiresAt?: number;
  password?: string;
  delivery?: "manual" | "email";
  email?: string;
  passwordRevision?: number;
};

export type StaffOwnerCredentials = {
  username: string;
  password: string | null;
  passwordRevision: number;
};

export function validStaffUsername(value: string) {
  return /^[a-z0-9][a-z0-9.-]{2,79}$/.test(value);
}

"use server";

import { randomUUID } from "node:crypto";

import { headers } from "next/headers";

import { z } from "zod";

import { getNestAuthConfig } from "@/lib/auth/config";
import { NestAuthError } from "@/lib/auth/nest-transport";
import {
  businessSetupCommandSchema,
  normalizedBusinessProfile,
  validateBusinessProfile,
  validateBusinessTables,
} from "@/lib/business-setup";

import type { BusinessSetupResult } from "./business-setup-actions";
import {
  finishNestSetup,
  getNestBusinessContext,
  getNestSetup,
  getNestSetupSnapshot,
  saveNestProfile,
  saveNestTables,
  startNestSetup,
  writeNestProgress,
} from "./nest-workspace";

const requestSchema = z
  .object({ version: z.number().int().nonnegative(), command: businessSetupCommandSchema })
  .strict();

function setupError(error: unknown): BusinessSetupResult {
  if (error instanceof NestAuthError) {
    if (error.status === 401)
      return { ok: false, error: "Your session ended. Sign in again to continue." };
    if (error.status === 403)
      return { ok: false, error: "Restaurant Admin access is required to change setup." };
    if (error.status === 409)
      return {
        ok: false,
        error: "Setup changed or a saved record is in use. Reload your setup before trying again.",
      };
    if (error.status === 400)
      return { ok: false, error: "Check your restaurant details and try again." };
  }
  return { ok: false, error: "Couldn’t save or load your setup. Reconnect and try again." };
}

export async function reloadNestSetupAction(): Promise<BusinessSetupResult> {
  try {
    if ((await headers()).get("origin") !== getNestAuthConfig().appUrl)
      return { ok: false, error: "Open the official website to continue." };
    const context = await getNestBusinessContext(true);
    if (!context || (context.business && !context.setup)) throw new NestAuthError(403);
    return { ok: true, snapshot: await getNestSetupSnapshot(context) };
  } catch (error) {
    return setupError(error);
  }
}

export async function runNestSetupAction(input: unknown): Promise<BusinessSetupResult> {
  const parsed = requestSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Check your entries and try again." };
  const { command, version } = parsed.data;
  try {
    if ((await headers()).get("origin") !== getNestAuthConfig().appUrl)
      return { ok: false, error: "Open the official website to continue." };
    const context = await getNestBusinessContext(true);
    if (!context) throw new NestAuthError(401);
    let { setup } = context;
    const { access } = context;
    if (context.business && !setup) throw new NestAuthError(403);
    if ((setup?.revision ?? 0) !== version) throw new NestAuthError(409);

    if (command.type === "profile") {
      const fieldErrors = validateBusinessProfile(command.profile);
      if (Object.keys(fieldErrors).length)
        return { ok: false, error: "Check your business details.", fieldErrors };
      const { outlet, email, ...profile } = normalizedBusinessProfile(command.profile);
      const body = { ...profile, ...(outlet && { outletName: outlet }), email: email || null };
      if (setup) await saveNestProfile(access, setup.businessId, body);
      else setup = await startNestSetup(access, randomUUID(), body);
      if (setup.status === "DRAFT") setup = await writeNestProgress(access, setup, "MENU", {});
      else setup = await getNestSetup(access, setup.businessId);
    } else if (command.type === "progress") {
      if (!setup) {
        const name = command.draft.profile?.name.trim();
        if (!name || command.step !== "restaurant")
          return { ok: false, error: "Enter your restaurant name before saving a draft." };
        setup = await startNestSetup(access, randomUUID(), { name });
      }
      if (setup.status === "DRAFT") {
        const steps = {
          restaurant: "RESTAURANT",
          menu: "MENU",
          tables: "TABLES",
          review: "REVIEW",
        } as const;
        setup = await writeNestProgress(access, setup, steps[command.step], command.draft);
      }
    } else if (command.type === "tables" && setup) {
      const fieldErrors = validateBusinessTables(command.rows);
      for (const [index, row] of command.rows.entries()) {
        if (Number(row.number) > 999)
          fieldErrors[`table-${index}-number`] = "Use a table number from 1–999.";
        if (Number(row.seats) > 30)
          fieldErrors[`table-${index}-seats`] = "Use a capacity from 1–30 guests.";
      }
      if (Object.keys(fieldErrors).length)
        return { ok: false, error: "Check your table numbers and capacities.", fieldErrors };
      if (command.rows.length)
        await saveNestTables(
          access,
          setup.businessId,
          command.rows.map(({ number, seats }) => ({
            number: Number(number),
            seats: Number(seats),
          })),
        );
      else if ((await getNestSetupSnapshot(context)).tables.length)
        return { ok: false, error: "Keep at least one saved table in this setup." };
      if (setup.status === "DRAFT") setup = await writeNestProgress(access, setup, "REVIEW", {});
    } else if (command.type === "complete" && setup) {
      setup = await finishNestSetup(access, setup.businessId);
    } else {
      return { ok: false, error: "This change is unavailable in restaurant setup." };
    }

    return { ok: true, snapshot: await getNestSetupSnapshot({ ...context, setup }) };
  } catch (error) {
    return setupError(error);
  }
}

"use server";

import { revalidatePath } from "next/cache";

import { z } from "zod";

import { isLiveMode } from "@/lib/auth/config";
import { businessStartingPrice } from "@/lib/business-menu-options";
import { currencyDigits, parseBusinessPrice } from "@/lib/business-money";
import {
  businessSetupCommandSchema,
  type BusinessSetupSnapshot,
  isCustomMenuCategory,
  normalizedBusinessProfile,
  validateBusinessMenu,
  validateBusinessProfile,
  validateBusinessTables,
} from "@/lib/business-setup";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import { liveBusinessSnapshot } from "./business-setup-adapter";
import { getLiveWorkspace } from "./workspace";
import { workspaceErrorMessage } from "./workspace-model";

export type BusinessSetupResult =
  | { ok: true; snapshot: BusinessSetupSnapshot }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };
const requestSchema = z
  .object({ version: z.number().int().min(0).max(2147483647), command: businessSetupCommandSchema })
  .strict();

export async function reloadBusinessSetupAction(): Promise<BusinessSetupResult> {
  if (!isLiveMode())
    return { ok: false, error: "Real account setup is unavailable in this design preview." };
  try {
    const workspace = await getLiveWorkspace();
    if (!workspace || workspace.member.role !== "owner")
      return { ok: false, error: "Sign in to your owner account to continue." };
    return { ok: true, snapshot: liveBusinessSnapshot(workspace) };
  } catch {
    return { ok: false, error: "We couldn’t reconnect. Your unfinished edits are still here." };
  }
}

export async function runBusinessSetupAction(input: unknown): Promise<BusinessSetupResult> {
  if (!isLiveMode())
    return { ok: false, error: "Real account setup is unavailable in this design preview." };
  const parsed = requestSchema.safeParse(input);
  if (!parsed.success)
    return {
      ok: false,
      error: "Some setup details could not be read. Review your entries and try again.",
    };
  const { version, command } = parsed.data;
  if (command.type === "profile") {
    const errors = validateBusinessProfile(command.profile);
    if (Object.keys(errors).length)
      return { ok: false, error: "Check your business details.", fieldErrors: errors };
  }
  if (command.type === "tables") {
    const errors = validateBusinessTables(command.rows);
    if (Object.keys(errors).length)
      return { ok: false, error: "Check your table numbers and capacities.", fieldErrors: errors };
  }
  try {
    const client = await createSupabaseServerClient();
    // Each command derives identity and tenant from a freshly verified provider user.
    const identity = await client.auth.getUser();
    if (identity.error || !identity.data.user?.email_confirmed_at)
      return { ok: false, error: "Sign in with a verified owner account to continue." };
    let workspace = await getLiveWorkspace();
    if (!workspace) {
      if (version !== 0 || !["profile", "progress"].includes(command.type))
        return { ok: false, error: "Start with your business details." };
      const created = await client.rpc("bootstrap_restaurant_workspace");
      if (created.error) return { ok: false, error: workspaceErrorMessage(created.error.code) };
      workspace = await getLiveWorkspace();
    }
    if (!workspace || workspace.member.role !== "owner")
      return { ok: false, error: "Only the business owner can change setup." };
    if (workspace.restaurant.version !== version)
      return { ok: false, error: workspaceErrorMessage("40001") };
    const profile = liveBusinessSnapshot(workspace).profile;
    let name: string;
    let args: Record<string, unknown> = {
      p_restaurant_id: workspace.restaurant.id,
      p_expected_version: version,
    };
    if (command.type === "profile") {
      const value = normalizedBusinessProfile(command.profile);
      if (workspace.menu.length && value.currency !== workspace.restaurant.currency)
        return {
          ok: false,
          error:
            "Remove saved menu items before changing currency. Existing prices are never converted automatically.",
        };
      name = "save_business_profile";
      args = {
        ...args,
        p_country: value.country,
        p_currency: value.currency,
        p_business_type: value.businessType,
        p_name: value.name,
        p_outlet: value.outlet,
        p_owner_name: value.ownerName,
        p_email: value.email,
        p_phone: value.phone,
        p_address: value.address,
      };
    } else if (command.type === "menuSave") {
      if (Object.keys(validateBusinessProfile(profile)).length)
        return { ok: false, error: "Save your business details before adding menu prices." };
      const errors = validateBusinessMenu(command.draft, profile.currency);
      if (Object.keys(errors).length)
        return { ok: false, error: "Check your menu item.", fieldErrors: errors };
      const duplicate = workspace.menu.some(
        (item) =>
          item.id !== command.id &&
          item.name.toLowerCase() === command.draft.name.trim().toLowerCase(),
      );
      if (duplicate)
        return {
          ok: false,
          error: "An item with this name already exists. Edit it or use another name.",
        };
      name = "save_business_menu_item";
      const price =
        businessStartingPrice(command.draft.details.optionGroups, profile.currency) ??
        command.draft.price;
      args = {
        ...args,
        p_item_id: command.id,
        p_name: command.draft.name.trim(),
        p_category: command.draft.category.trim(),
        p_price_minor: parseBusinessPrice(price, profile.currency),
        p_details: command.draft.details,
      };
    } else if (command.type === "menuCategories") {
      const { order, from, to } = command.change;
      if ([...order, from, to].some((category) => category && !isCustomMenuCategory(category)))
        return { ok: false, error: "Choose a custom category name." };
      name = "save_business_menu_categories";
      args = { ...args, p_order: order, p_from: from ?? null, p_to: to ?? null };
    } else if (command.type === "menuRemove") {
      if (!workspace.menu.some((item) => item.id === command.id))
        return { ok: false, error: "This menu item changed. Load the latest saved setup." };
      name = "remove_restaurant_menu_item";
      args = { ...args, p_item_id: command.id };
    } else if (command.type === "tables") {
      name = "save_business_table_layout";
      args = {
        ...args,
        p_tables: command.rows.map((row) => ({
          id: row.id,
          number: Number(row.number),
          seats: Number(row.seats),
        })),
      };
    } else if (command.type === "complete") {
      const errors = validateBusinessProfile(profile);
      if (Object.keys(errors).length)
        return {
          ok: false,
          error: "Finish your business details before opening your workspace.",
          fieldErrors: errors,
        };
      name = "complete_business_onboarding";
    } else {
      if (command.step !== "restaurant" && Object.keys(validateBusinessProfile(profile)).length)
        return { ok: false, error: "Save your business details first." };
      // A draft may contain unfinished text; it is not a saved menu, price or table layout.
      if (
        command.draft.profile &&
        workspace.menu.length &&
        command.draft.profile.currency !== profile.currency
      )
        return {
          ok: false,
          error: "Your saved menu prices use a fixed currency. Keep that currency while editing.",
        };
      name = "save_business_onboarding_progress";
      args = { ...args, p_step: command.step, p_draft: command.draft };
    }
    const result = await client.rpc(name, args);
    if (result.error) return { ok: false, error: workspaceErrorMessage(result.error.code) };
    const saved = await getLiveWorkspace();
    if (!saved)
      return {
        ok: false,
        error:
          "Your change was sent, but we couldn’t reload it. Reconnect and load the latest saved setup before retrying.",
      };
    // All mapping uses the saved currency exponent, never a browser-supplied display preference.
    currencyDigits(saved.restaurant.currency);
    revalidatePath("/workspace");
    revalidatePath("/onboarding");
    return { ok: true, snapshot: liveBusinessSnapshot(saved) };
  } catch {
    return {
      ok: false,
      error:
        "We couldn’t save your setup. Your unfinished entries are preserved; reconnect and try again.",
    };
  }
}

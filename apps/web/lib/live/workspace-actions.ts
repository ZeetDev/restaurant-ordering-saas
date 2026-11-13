"use server";

import { revalidatePath } from "next/cache";

import { isLiveMode } from "@/lib/auth/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import { getLiveWorkspace } from "./workspace";
import {
  liveMenuItemInputSchema,
  liveTablesInputSchema,
  type LiveWorkspace,
  parseMenuPriceMinor,
  restaurantProfileSchema,
  schemaFieldErrors,
  workspaceErrorMessage,
  workspaceVersionSchema,
  workspaceViewSchema,
} from "./workspace-model";

export type WorkspaceActionResult =
  | { ok: true; workspace: LiveWorkspace }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

function text(data: FormData, field: string) {
  if (data.getAll(field).length !== 1) return "";
  const value = data.get(field);
  return typeof value === "string" ? value : "";
}

async function savedWorkspace(): Promise<WorkspaceActionResult> {
  revalidatePath("/workspace");
  revalidatePath("/onboarding");
  const workspace = await getLiveWorkspace();
  return workspace
    ? { ok: true, workspace }
    : { ok: false, error: "Sign in with a verified account to continue." };
}

async function command(
  name: string,
  data: FormData,
  values: Record<string, unknown>,
  owner = true,
): Promise<WorkspaceActionResult> {
  if (!isLiveMode())
    return { ok: false, error: "Real workspace changes are disabled in this design preview." };
  try {
    const workspace = await getLiveWorkspace();
    if (!workspace) return { ok: false, error: "Sign in with a verified account to continue." };
    if (owner && workspace.member.role !== "owner")
      return { ok: false, error: "The restaurant owner manages this setup." };
    const version = workspaceVersionSchema.safeParse(text(data, "version"));
    if (owner && (!version.success || version.data !== workspace.restaurant.version))
      return { ok: false, error: workspaceErrorMessage("40001") };
    const supabase = await createSupabaseServerClient();
    const result = await supabase.rpc(name, {
      p_restaurant_id: workspace.restaurant.id,
      ...(owner && version.success ? { p_expected_version: version.data } : {}),
      ...values,
    });
    if (result.error) return { ok: false, error: workspaceErrorMessage(result.error.code) };
    return await savedWorkspace();
  } catch {
    return { ok: false, error: workspaceErrorMessage() };
  }
}

export async function bootstrapWorkspaceAction(): Promise<WorkspaceActionResult> {
  if (!isLiveMode())
    return { ok: false, error: "Real workspace changes are disabled in this design preview." };
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();
    if (error || !user?.email_confirmed_at)
      return {
        ok: false,
        error: "Sign in and verify your email before setting up your restaurant.",
      };
    const result = await supabase.rpc("bootstrap_restaurant_workspace");
    if (result.error) return { ok: false, error: workspaceErrorMessage(result.error.code) };
    return await savedWorkspace();
  } catch {
    return { ok: false, error: workspaceErrorMessage() };
  }
}

export async function saveRestaurantProfileAction(data: FormData): Promise<WorkspaceActionResult> {
  const input = restaurantProfileSchema.safeParse(
    Object.fromEntries(
      ["name", "outlet", "phone", "address"].map((field) => [field, text(data, field)]),
    ),
  );
  if (!input.success)
    return {
      ok: false,
      error: "Check your restaurant details.",
      fieldErrors: schemaFieldErrors(input.error),
    };
  return command("save_restaurant_profile", data, {
    p_name: input.data.name,
    p_outlet: input.data.outlet,
    p_phone: input.data.phone,
    p_address: input.data.address,
  });
}

export async function addMenuItemAction(data: FormData): Promise<WorkspaceActionResult> {
  const input = liveMenuItemInputSchema.safeParse({
    id: text(data, "id") || crypto.randomUUID(),
    name: text(data, "name"),
    category: text(data, "category"),
    price: text(data, "price"),
  });
  if (!input.success)
    return {
      ok: false,
      error: "Check the menu item details.",
      fieldErrors: schemaFieldErrors(input.error),
    };
  return command("add_restaurant_menu_item", data, {
    p_item_id: input.data.id,
    p_name: input.data.name,
    p_category: input.data.category,
    p_price_minor: parseMenuPriceMinor(input.data.price),
  });
}

export async function removeMenuItemAction(data: FormData): Promise<WorkspaceActionResult> {
  const input = liveMenuItemInputSchema.shape.id.safeParse(text(data, "id"));
  if (!input.success) return { ok: false, error: "Choose a saved menu item to remove." };
  return command("remove_restaurant_menu_item", data, { p_item_id: input.data });
}

export async function saveRestaurantTablesAction(data: FormData): Promise<WorkspaceActionResult> {
  const input = liveTablesInputSchema.safeParse({
    count: text(data, "count"),
    seats: text(data, "seats"),
  });
  if (!input.success)
    return {
      ok: false,
      error: "Check the table and seat counts.",
      fieldErrors: schemaFieldErrors(input.error),
    };
  return command("save_restaurant_tables", data, {
    p_count: input.data.count,
    p_seats: input.data.seats,
  });
}

export async function completeWorkspaceSetupAction(data: FormData): Promise<WorkspaceActionResult> {
  return command("complete_restaurant_setup", data, {});
}

export async function saveWorkspacePreferenceAction(
  data: FormData,
): Promise<WorkspaceActionResult> {
  const input = workspaceViewSchema.safeParse(text(data, "view"));
  if (!input.success)
    return { ok: false, error: "Choose Combined service or Separate role panels." };
  return command("save_restaurant_workspace_view", data, { p_view: input.data }, false);
}

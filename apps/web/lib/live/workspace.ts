import "server-only";

import { currencyDigits } from "@/lib/business-money";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import {
  liveMemberFromRow,
  liveMemberRowSchema,
  liveMenuRowSchema,
  liveRestaurantRowSchema,
  liveTableRowSchema,
  type LiveWorkspace,
} from "./workspace-model";

export class LiveWorkspaceUnavailableError extends Error {
  constructor() {
    super("Your restaurant workspace could not be loaded. Please try again.");
    this.name = "LiveWorkspaceUnavailableError";
  }
}

/** Every request verifies identity; browser state and URL personas are irrelevant. */
export async function getLiveWorkspace(): Promise<LiveWorkspace | null> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user || !user.email_confirmed_at) return null;
  const memberResult = await supabase
    .from("restaurant_members")
    .select("restaurant_id,user_id,name,email,role,responsibilities,active")
    .eq("user_id", user.id)
    .eq("active", true)
    .maybeSingle();
  if (memberResult.error) throw new LiveWorkspaceUnavailableError();
  if (!memberResult.data) return null;
  const member = liveMemberRowSchema.safeParse(memberResult.data);
  if (!member.success) throw new LiveWorkspaceUnavailableError();
  const restaurantId = member.data.restaurant_id;
  const [restaurantResult, menuResult, tablesResult, teamResult] = await Promise.all([
    supabase
      .from("restaurants")
      .select(
        "id,owner_user_id,name,outlet,phone,address,country_code,currency_code,business_type,owner_name,contact_email,onboarding_step,setup_draft,menu_category_order,version,setup_completed_at,ordering_enabled",
      )
      .eq("id", restaurantId)
      .single(),
    supabase
      .from("restaurant_menu_items")
      .select("id,restaurant_id,name,category,price_minor,details")
      .eq("restaurant_id", restaurantId)
      .order("created_at")
      .order("id"),
    supabase
      .from("restaurant_tables")
      .select("id,restaurant_id,number,seats")
      .eq("restaurant_id", restaurantId)
      .order("number"),
    supabase
      .from("restaurant_members")
      .select("restaurant_id,user_id,name,email,role,responsibilities,active")
      .eq("restaurant_id", restaurantId)
      .order("created_at"),
  ]);
  if (restaurantResult.error || menuResult.error || tablesResult.error || teamResult.error)
    throw new LiveWorkspaceUnavailableError();
  const restaurant = liveRestaurantRowSchema.safeParse(restaurantResult.data);
  const menu = liveMenuRowSchema.array().safeParse(menuResult.data);
  const tables = liveTableRowSchema.array().safeParse(tablesResult.data);
  const team = liveMemberRowSchema.array().safeParse(teamResult.data);
  if (!restaurant.success || !menu.success || !tables.success || !team.success)
    throw new LiveWorkspaceUnavailableError();
  // Defense in depth: mapping never accepts rows outside this verified membership.
  if (
    [...menu.data, ...tables.data, ...team.data].some((row) => row.restaurant_id !== restaurantId)
  )
    throw new LiveWorkspaceUnavailableError();
  return {
    restaurant: {
      id: restaurant.data.id,
      name: restaurant.data.name,
      outlet: restaurant.data.outlet,
      phone: restaurant.data.phone,
      address: restaurant.data.address,
      country: restaurant.data.country_code,
      currency: restaurant.data.currency_code,
      businessType: restaurant.data.business_type,
      ownerName: restaurant.data.owner_name,
      email: restaurant.data.contact_email,
      onboardingStep: restaurant.data.onboarding_step,
      setupDraft: restaurant.data.setup_draft,
      menuCategoryOrder: restaurant.data.menu_category_order,
      version: restaurant.data.version,
      setupCompletedAt: restaurant.data.setup_completed_at,
      orderingEnabled: restaurant.data.ordering_enabled,
    },
    member: liveMemberFromRow(member.data),
    menu: menu.data.map((row) => ({
      id: row.id,
      name: row.name,
      category: row.category,
      price: row.price_minor / 10 ** currencyDigits(restaurant.data.currency_code),
      priceMinor: row.price_minor,
      details: row.details,
    })),
    tables: tables.data.map((row) => ({ id: row.id, number: row.number, seats: row.seats })),
    team: team.data.map(liveMemberFromRow),
  };
}

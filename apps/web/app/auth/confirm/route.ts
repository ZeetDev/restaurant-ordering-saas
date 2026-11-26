import { type NextRequest, NextResponse } from "next/server";

import type { EmailOtpType } from "@supabase/supabase-js";

import { authConfigurationStatus, getAuthConfig, isLiveMode } from "@/lib/auth/config";
import { safeAuthDestination } from "@/lib/auth/redirects";
import { createSupabaseRouteClient } from "@/lib/supabase/route";

export async function GET(request: NextRequest) {
  if (!isLiveMode()) return new NextResponse("Not found", { status: 404 });
  if (!authConfigurationStatus().configured)
    return new NextResponse("Account services are not configured.", {
      status: 503,
      headers: { "Cache-Control": "no-store" },
    });
  const { appUrl } = getAuthConfig();
  const query = request.nextUrl.searchParams;
  const tokenHash = query.get("token_hash");
  const type = query.get("type");
  const valid =
    tokenHash &&
    /^[a-zA-Z0-9_-]{16,2048}$/.test(tokenHash) &&
    query.getAll("token_hash").length === 1 &&
    query.getAll("type").length === 1 &&
    type &&
    ["signup", "recovery", "invite", "email", "email_change"].includes(type);
  const destination =
    type === "recovery" ? "/reset-password" : safeAuthDestination(query.get("next"));
  const failure =
    type === "recovery"
      ? "/forgot-password?error=link-unavailable"
      : type === "signup" || type === "email"
        ? "/verify-email?error=link-unavailable"
        : "/sign-in?error=confirmation-failed";
  const response = NextResponse.redirect(new URL(destination, appUrl));
  response.headers.set("Cache-Control", "private, no-store, max-age=0");
  response.headers.set("Referrer-Policy", "no-referrer");
  response.headers.set("Pragma", "no-cache");
  if (!valid) {
    response.headers.set("Location", new URL(failure, appUrl).href);
    return response;
  }
  try {
    const client = createSupabaseRouteClient(request, response);
    const { error } = await client.auth.verifyOtp({
      token_hash: tokenHash,
      type: type as EmailOtpType,
    });
    if (error) throw new Error("Invalid confirmation.");
    const verified = await client.auth.getUser();
    if (verified.error || !verified.data.user) throw new Error("Invalid identity.");
  } catch {
    response.headers.set("Location", new URL(failure, appUrl).href);
  }
  return response;
}

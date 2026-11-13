import { type NextRequest, NextResponse } from "next/server";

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
  const code = request.nextUrl.searchParams.get("code");
  const destination = safeAuthDestination(request.nextUrl.searchParams.get("next"));
  const response = NextResponse.redirect(new URL(destination, appUrl));
  response.headers.set("Cache-Control", "private, no-store, max-age=0");
  response.headers.set("Referrer-Policy", "no-referrer");
  response.headers.set("Pragma", "no-cache");
  if (
    request.nextUrl.searchParams.has("error") ||
    !code ||
    code.length > 4096 ||
    request.nextUrl.searchParams.getAll("code").length !== 1
  ) {
    response.headers.set("Location", new URL("/sign-in?error=auth-failed", appUrl).href);
    return response;
  }
  try {
    const client = createSupabaseRouteClient(request, response);
    const { error } = await client.auth.exchangeCodeForSession(code);
    if (error) throw new Error("Invalid callback.");
    const verified = await client.auth.getUser();
    if (verified.error || !verified.data.user) throw new Error("Invalid identity.");
  } catch {
    response.headers.set("Location", new URL("/sign-in?error=auth-failed", appUrl).href);
  }
  return response;
}

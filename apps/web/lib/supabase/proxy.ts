import { type NextRequest, NextResponse } from "next/server";

import { createServerClient } from "@supabase/ssr";

import { authConfigurationStatus, getAuthConfig, isLiveMode } from "../auth/config";
import {
  isDedicatedPreviewPath,
  isPreviewOnlyPath,
  isProtectedAppPath,
  safeAuthDestination,
} from "../auth/redirects";

function privateResponse(response: NextResponse) {
  response.headers.set("Cache-Control", "private, no-store, max-age=0");
  response.headers.set("Pragma", "no-cache");
  response.headers.set("Expires", "0");
  return response;
}

export async function updateSupabaseSession(request: NextRequest) {
  if (!isLiveMode()) return NextResponse.next({ request });
  const pathname = request.nextUrl.pathname;
  if (isPreviewOnlyPath(pathname)) {
    const customerRoute = pathname === "/r" || pathname.startsWith("/r/");
    return privateResponse(
      new NextResponse(
        customerRoute
          ? "Customer ordering is not enabled for live service yet. Please ask the restaurant team for help."
          : "Not found",
        { status: customerRoute ? 503 : 404 },
      ),
    );
  }
  const protectedPath = isProtectedAppPath(pathname);
  if (!authConfigurationStatus().configured) {
    return protectedPath
      ? privateResponse(NextResponse.redirect(new URL("/sign-in?error=configuration", request.url)))
      : NextResponse.next({ request });
  }
  const config = getAuthConfig();
  let response = NextResponse.next({ request });
  const supabase = createServerClient(config.supabaseUrl, config.publishableKey, {
    cookieOptions: { sameSite: "lax", secure: config.appUrl.startsWith("https:"), httpOnly: true },
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(values, cacheHeaders) {
        for (const { name, value } of values) request.cookies.set(name, value);
        const previous = response;
        response = NextResponse.next({ request });
        for (const value of previous.cookies.getAll()) response.cookies.set(value);
        for (const { name, value, options } of values) response.cookies.set(name, value, options);
        for (const [name, value] of Object.entries(cacheHeaders)) response.headers.set(name, value);
      },
    },
  });
  // Refresh and verify before generating a response. A cookie's user object is not identity proof.
  let verified = false;
  let connectionFailed = false;
  try {
    const { data, error } = await supabase.auth.getClaims();
    verified = !error && !!data?.claims?.sub;
  } catch {
    connectionFailed = true;
  }
  if (protectedPath && !verified) {
    const signIn = new URL("/sign-in", config.appUrl);
    if (connectionFailed) signIn.searchParams.set("error", "auth-failed");
    signIn.searchParams.set(
      "next",
      safeAuthDestination(request.nextUrl.pathname + request.nextUrl.search),
    );
    const denied = NextResponse.redirect(signIn);
    for (const cookie of response.cookies.getAll()) denied.cookies.set(cookie);
    return privateResponse(denied);
  }
  if (protectedPath && isDedicatedPreviewPath(pathname)) {
    const destination = NextResponse.redirect(new URL("/workspace", config.appUrl));
    for (const cookie of response.cookies.getAll()) destination.cookies.set(cookie);
    return privateResponse(destination);
  }
  return privateResponse(response);
}

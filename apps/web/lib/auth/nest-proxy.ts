import { type NextRequest, NextResponse } from "next/server";

import { authConfigurationStatus, getNestAuthConfig } from "./config";
import { nestCookieName, nestCookieOptions, nestPrivateHeaders } from "./nest-session";
import { nestLinkToken } from "./nest-transport";
import { isPreviewOnlyPath, isProtectedAppPath } from "./redirects";

export function nestAuthProxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  if (isPreviewOnlyPath(pathname)) {
    const ordering = pathname === "/r" || pathname.startsWith("/r/");
    return new NextResponse(ordering ? "Customer ordering is unavailable." : "Not found", {
      status: ordering ? 503 : 404,
      headers: nestPrivateHeaders,
    });
  }
  const kind =
    pathname === "/verify-email" ? "verify" : pathname === "/reset-password" ? "reset" : null;
  if (!kind && !isProtectedAppPath(pathname)) return NextResponse.next();
  if (!authConfigurationStatus().configured) {
    if (kind) {
      if (!searchParams.has("token")) return NextResponse.next({ headers: nestPrivateHeaders });
      return NextResponse.redirect(new URL(pathname, request.url), { headers: nestPrivateHeaders });
    }
    return new NextResponse("Account services unavailable.", {
      status: 503,
      headers: nestPrivateHeaders,
    });
  }
  const { appUrl } = getNestAuthConfig();
  if (kind) {
    if (request.method !== "GET" || !searchParams.has("token"))
      return NextResponse.next({ headers: nestPrivateHeaders });
    const values = searchParams.getAll("token");
    const token = values.length === 1 ? nestLinkToken.safeParse(values[0]) : null;
    const cleanUrl = new URL(pathname, appUrl);
    if (!token?.success) cleanUrl.searchParams.set("error", "link-unavailable");
    const response = NextResponse.redirect(cleanUrl, { headers: nestPrivateHeaders });
    response.cookies.set(nestCookieName(kind), token?.success ? token.data : "", {
      ...nestCookieOptions(),
      maxAge: token?.success ? 600 : 0,
    });
    return response;
  }
  if (["/workspace", "/onboarding", "/admin"].includes(pathname)) {
    if (!request.cookies.has(nestCookieName("session")))
      return NextResponse.redirect(new URL("/sign-in", appUrl), { headers: nestPrivateHeaders });
    // Pages and actions independently verify identity and business authorization with NestJS.
    return NextResponse.next({ headers: nestPrivateHeaders });
  }
  // Operational and staff pages still use their separate app adapters.
  return NextResponse.redirect(new URL("/admin", appUrl), {
    status: 303,
    headers: nestPrivateHeaders,
  });
}

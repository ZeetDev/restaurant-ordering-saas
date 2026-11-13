import type { NextRequest, NextResponse } from "next/server";

import { createServerClient } from "@supabase/ssr";

import { getAuthConfig } from "../auth/config";

/** Attach every refreshed cookie and SDK cache header to the response we actually return. */
export function createSupabaseRouteClient(request: NextRequest, response: NextResponse) {
  const config = getAuthConfig();
  return createServerClient(config.supabaseUrl, config.publishableKey, {
    cookieOptions: { sameSite: "lax", secure: config.appUrl.startsWith("https:"), httpOnly: true },
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(values, cacheHeaders) {
        for (const { name, value, options } of values) {
          request.cookies.set(name, value);
          response.cookies.set(name, value, options);
        }
        for (const [name, value] of Object.entries(cacheHeaders)) response.headers.set(name, value);
      },
    },
  });
}

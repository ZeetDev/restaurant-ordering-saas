import { type NextRequest, NextResponse } from "next/server";

import { isProtectedAppPath } from "@/lib/auth/redirects";
import { localDemoCookieName, localDemoMode } from "@/lib/deployment-mode";
import { updateSupabaseSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  if (localDemoMode) {
    const pathname = request.nextUrl.pathname;
    if (
      isProtectedAppPath(pathname) &&
      pathname !== "/reset-password" &&
      !request.cookies.has(localDemoCookieName)
    ) {
      const destination = new URL("/sign-in", request.url);
      destination.searchParams.set("next", pathname);
      return NextResponse.redirect(destination);
    }
    return NextResponse.next();
  }
  return updateSupabaseSession(request);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|images/|fonts/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|woff2?)$).*)",
  ],
};

import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { getNestAuthConfig } from "./config";
import {
  nestCookieName,
  nestCookieOptions,
  nestPrivateHeaders,
  refreshNestTokens,
  startNestSession,
} from "./nest-session";
import { expectNestStatus, nestLinkToken, nestRequest, readNestCookie } from "./nest-transport";

function googleReturn(path: string) {
  return NextResponse.redirect(new URL(path, getNestAuthConfig().appUrl), {
    status: 303,
    headers: nestPrivateHeaders,
  });
}

export async function startNestGoogle() {
  try {
    const response = await nestRequest("/auth/google");
    await expectNestStatus(response, 302);
    const destination = new URL(response.headers.get("Location") ?? "");
    if (
      destination.origin !== "https://accounts.google.com" ||
      destination.username ||
      destination.password
    )
      throw new Error("Unexpected Google destination.");
    const state = readNestCookie(response, "oauth_state");
    if (
      destination.searchParams.get("state") !== state.value ||
      destination.searchParams.get("redirect_uri") !==
        getNestAuthConfig().appUrl + "/auth/google/callback"
    )
      throw new Error("Google callback configuration does not match the application origin.");
    const redirect = NextResponse.redirect(destination, { headers: nestPrivateHeaders });
    redirect.cookies.set(nestCookieName("oauth"), state.value, {
      ...nestCookieOptions(),
      expires: new Date(state.expiresAt),
    });
    return redirect;
  } catch {
    return googleReturn("/sign-in?error=google-unavailable");
  }
}

export async function completeNestGoogle(request: Request) {
  const store = await cookies();
  const name = nestCookieName("oauth");
  const state = store.get(name)?.value;
  store.set(name, "", { ...nestCookieOptions(), maxAge: 0 });
  try {
    const query = new URL(request.url).searchParams;
    if (
      !state ||
      !nestLinkToken.safeParse(state).success ||
      query.getAll("state").length !== 1 ||
      query.get("state") !== state
    )
      return googleReturn("/sign-in?error=auth-failed");
    if (query.get("error") === "access_denied")
      return googleReturn("/sign-in?error=google-cancelled");
    const code = query.get("code");
    if (!code || code.length > 4096 || query.getAll("code").length !== 1 || query.has("error"))
      return googleReturn("/sign-in?error=auth-failed");

    const params = new URLSearchParams({ state, code });
    const response = await nestRequest("/auth/google/callback?" + params, {
      cookie: "oauth_state=" + state,
    });
    await expectNestStatus(response, 302);
    if (response.headers.get("Location") !== getNestAuthConfig().appUrl + "/auth/callback")
      return googleReturn("/sign-in?error=auth-failed");
    const refresh = readNestCookie(response, "refresh_token");
    await startNestSession(await refreshNestTokens(refresh.value));
    return googleReturn("/workspace");
  } catch {
    return googleReturn("/sign-in?error=auth-failed");
  }
}

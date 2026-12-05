import { createHash, randomUUID } from "node:crypto";

import { cookies } from "next/headers";

import { getNestAuthConfig } from "./config";
import {
  expectNestStatus,
  getNestUser,
  nestAccessToken,
  NestAuthError,
  nestLinkToken,
  nestRequest,
  readNestTokens,
  verifyNestTokens,
} from "./nest-transport";

type Session = Awaited<ReturnType<typeof readNestTokens>>;
type CookieStore = Awaited<ReturnType<typeof cookies>>;
const activeRefreshes = new Map<string, Promise<Session>>();

export function nestCookieName(name: string) {
  const prefix = getNestAuthConfig().secure ? "__Host-" : "";
  return prefix + "table-service-api-" + name;
}

export function nestCookieOptions() {
  return {
    httpOnly: true,
    secure: getNestAuthConfig().secure,
    sameSite: "lax" as const,
    path: "/",
  };
}

function readSession(store: CookieStore) {
  const id = store.get(nestCookieName("session"))?.value;
  if (!id || !/^[a-f0-9-]{36}$/.test(id)) return null;
  const name = nestCookieName(id);
  const [access, refresh, extra] = (store.get(name)?.value ?? "").split("~");
  if (
    extra !== undefined ||
    !nestAccessToken.safeParse(access).success ||
    !nestLinkToken.safeParse(refresh).success ||
    !access ||
    !refresh
  )
    return null;
  return { id, access, refresh };
}

function saveTokens(store: CookieStore, id: string, session: Session) {
  store.set(nestCookieName(id), session.access + "~" + session.refresh.value, {
    ...nestCookieOptions(),
    expires: new Date(session.refresh.expiresAt),
  });
}

function removeCookie(store: CookieStore, name: string) {
  store.set(nestCookieName(name), "", { ...nestCookieOptions(), maxAge: 0 });
}

export function refreshNestTokens(refresh: string) {
  const key = createHash("sha256").update(refresh).digest("hex");
  const active = activeRefreshes.get(key);
  if (active) return active;
  const request = nestRequest("/auth/refresh", {
    method: "POST",
    cookie: "refresh_token=" + refresh,
  })
    .then(readNestTokens)
    .finally(() => activeRefreshes.delete(key));
  activeRefreshes.set(key, request);
  return request;
}

export async function startNestSession(session: Session) {
  await verifyNestTokens(session);
  const store = await cookies();
  const previous = readSession(store);
  if (previous) {
    // Revoke the previous family before switching accounts in this browser.
    await revoke(previous.refresh);
    removeCookie(store, previous.id);
  }
  const id = randomUUID();
  saveTokens(store, id, session);
  // Only explicit sign-in sets the binding. Refresh never restores a binding removed by logout.
  store.set(nestCookieName("session"), id, { ...nestCookieOptions(), maxAge: 90 * 86400 });
}

export async function lookupNestSession() {
  return (await getNestSessionAccess(true))?.user ?? null;
}

export async function getNestSessionAccess(rotate = false) {
  const store = await cookies();
  const session = readSession(store);
  if (!session) return null;
  try {
    return { access: session.access, user: await getNestUser(session.access) };
  } catch (error) {
    if (!(error instanceof NestAuthError) || error.status !== 401 || !rotate) throw error;
  }

  try {
    const refreshed = await refreshNestTokens(session.refresh);
    const user = await verifyNestTokens(refreshed);
    saveTokens(store, session.id, refreshed);
    return { access: refreshed.access, user };
  } catch (error) {
    if (!(error instanceof NestAuthError) || error.status !== 401) throw error;
    // A stale request must not clear cookies written by a newer request.
    return null;
  }
}

async function revoke(refresh: string) {
  const response = await nestRequest("/auth/logout", {
    method: "POST",
    cookie: "refresh_token=" + refresh,
  });
  await expectNestStatus(response, 204);
}

export async function endNestSession() {
  const store = await cookies();
  const session = readSession(store);
  try {
    if (session) await revoke(session.refresh);
    return true;
  } catch {
    return false;
  } finally {
    if (session) removeCookie(store, session.id);
    removeCookie(store, "session");
  }
}

export type NestLinkKind = "verify" | "reset";
export async function readNestLink(kind: NestLinkKind) {
  const token = (await cookies()).get(nestCookieName(kind))?.value;
  return nestLinkToken.safeParse(token).success ? token : undefined;
}

export async function clearNestLink(kind: NestLinkKind) {
  removeCookie(await cookies(), kind);
}

export const nestPrivateHeaders = {
  "Cache-Control": "private, no-store",
  "Referrer-Policy": "no-referrer",
};

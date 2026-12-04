import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

import { localDemoCookieName, localDemoMode } from "./deployment-mode";
import { demoSessionLifetime, localDemoIdentity } from "./local-demo-store";

export async function localDemoAllowed() {
  if (!localDemoMode) return false;
  const host = (await headers()).get("host") ?? "";
  return /^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i.test(host);
}

export async function localDemoToken() {
  return (await cookies()).get(localDemoCookieName)?.value;
}

export async function setLocalDemoToken(token: string) {
  (await cookies()).set(localDemoCookieName, token, {
    httpOnly: true,
    sameSite: "strict",
    path: "/",
    maxAge: demoSessionLifetime,
  });
}

export async function clearLocalDemoToken() {
  (await cookies()).delete(localDemoCookieName);
}

export async function requireLocalDemoIdentity(path: string) {
  const identity = (await localDemoAllowed()) && localDemoIdentity(await localDemoToken());
  if (!identity) redirect(`/sign-in?next=${encodeURIComponent(path)}`);
  return identity;
}

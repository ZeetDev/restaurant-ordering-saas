import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { createServerClient } from "@supabase/ssr";

import { authConfigurationStatus, getAuthConfig } from "../auth/config";

/** Request-scoped cookie client. Never reuse one user's client for another request. */
export async function createSupabaseServerClient() {
  const config = getAuthConfig();
  const cookieStore = await cookies();
  return createServerClient(config.supabaseUrl, config.publishableKey, {
    cookieOptions: { sameSite: "lax", secure: config.appUrl.startsWith("https:"), httpOnly: true },
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll(values) {
        try {
          for (const { name, value, options } of values) cookieStore.set(name, value, options);
        } catch {
          // Server Components cannot write cookies; the Proxy refreshes before rendering.
        }
      },
    },
  });
}

/** Identity comes from Auth, never a browser-local owner or a staff URL parameter. */
export async function getVerifiedUser() {
  if (!authConfigurationStatus().configured) return null;
  try {
    const client = await createSupabaseServerClient();
    const { data, error } = await client.auth.getUser();
    return error ? null : data.user;
  } catch {
    return null;
  }
}

export async function requireVerifiedUser() {
  const user = await getVerifiedUser();
  if (!user) redirect("/sign-in");
  return user;
}

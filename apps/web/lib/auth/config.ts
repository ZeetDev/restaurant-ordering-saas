import { previewMode } from "../deployment-mode";

export type AuthConfig = { supabaseUrl: string; publishableKey: string; appUrl: string };
type AuthEnvironment = {
  NEXT_PUBLIC_SUPABASE_URL?: string;
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?: string;
  NEXT_PUBLIC_SUPABASE_ANON_KEY?: string;
  NEXT_PUBLIC_APP_URL?: string;
  NODE_ENV?: string;
};

export function getAppMode() {
  return previewMode ? "preview" : "live";
}

export function isLiveMode() {
  return getAppMode() === "live";
}

function safeOrigin(value: string | undefined, production: boolean) {
  const url = new URL(value ?? "");
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    (url.pathname !== "/" && url.pathname !== "") ||
    (url.protocol !== "https:" && !(local && !production && url.protocol === "http:"))
  )
    throw new Error("Invalid public URL.");
  return url.origin;
}

function isSecretKey(key: string) {
  if (key.startsWith("sb_secret_")) return true;
  try {
    const payload = key.split(".")[1];
    if (!payload) return false;
    const decoded = JSON.parse(atob(payload.replaceAll("-", "+").replaceAll("_", "/"))) as {
      role?: string;
    };
    return decoded.role === "service_role";
  } catch {
    return false;
  }
}

/** Public connection settings only. Service-role keys are deliberately rejected. */
export function parseAuthConfig(environment: AuthEnvironment): AuthConfig {
  try {
    const production = environment.NODE_ENV === "production";
    const publishableKey = (
      environment.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
      environment.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
      ""
    ).trim();
    if (!publishableKey || publishableKey.length < 20 || isSecretKey(publishableKey))
      throw new Error("Invalid public key.");
    return {
      supabaseUrl: safeOrigin(environment.NEXT_PUBLIC_SUPABASE_URL, production),
      publishableKey,
      appUrl: safeOrigin(environment.NEXT_PUBLIC_APP_URL, production),
    };
  } catch {
    throw new Error(
      "Account services are not configured yet. Please contact the platform administrator.",
    );
  }
}

export function getAuthConfig() {
  return parseAuthConfig({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
    NODE_ENV: process.env.NODE_ENV,
  });
}

export function authConfigurationStatus() {
  try {
    getAuthConfig();
    return { configured: true, message: "" };
  } catch {
    return {
      configured: false,
      message:
        "Account services are not configured yet. Please contact the platform administrator.",
    };
  }
}

import { nestAuthMode, previewMode } from "../deployment-mode";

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
  return getAppMode() === "live" && !nestAuthMode;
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
    throw new Error("Sign-in unavailable. Contact your administrator.");
  }
}

export function getAuthConfig() {
  if (nestAuthMode) throw new Error("Supabase is unavailable in API auth mode.");
  return parseAuthConfig({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
    NODE_ENV: process.env.NODE_ENV,
  });
}

export function getNestAuthConfig() {
  if (!nestAuthMode) throw new Error("API authentication is disabled.");
  const production = process.env.NODE_ENV === "production";
  const appUrl = safeOrigin(process.env.NEXT_PUBLIC_APP_URL, production);
  const apiUrl = safeOrigin(process.env.NEST_AUTH_API_URL, production);
  if (appUrl === apiUrl) throw new Error("Use a separate NestJS API origin.");
  return { apiUrl, appUrl, secure: appUrl.startsWith("https:") };
}

export function authConfigurationStatus() {
  try {
    if (nestAuthMode) getNestAuthConfig();
    else getAuthConfig();
    return { configured: true, message: "" };
  } catch {
    return {
      configured: false,
      message: "Sign-in unavailable. Contact your administrator.",
    };
  }
}

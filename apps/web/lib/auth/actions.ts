"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

import { validateBusinessLocale } from "../business-money";
import { createSupabaseServerClient } from "../supabase/server";

import { authConfigurationStatus, getAuthConfig, isLiveMode } from "./config";
import { safeAuthDestination } from "./redirects";
import type { AuthActionState } from "./types";
import { authField, validateLiveCredentials } from "./validation";

function result(previous: AuthActionState, values: AuthActionState): AuthActionState {
  return { ...values, submission: (previous.submission ?? 0) + 1 };
}

async function readyForAuth() {
  if (!isLiveMode()) return "Sign-in unavailable in this preview.";
  const configuration = authConfigurationStatus();
  if (!configuration.configured) return configuration.message;
  const origin = (await headers()).get("origin");
  if (origin !== getAuthConfig().appUrl) return "Open the official website to continue.";
  return "";
}

function unavailable(previous: AuthActionState, message: string) {
  return result(previous, { success: false, message });
}

export async function signInAction(
  previous: AuthActionState,
  form: FormData,
): Promise<AuthActionState> {
  const problem = await readyForAuth();
  if (problem) return unavailable(previous, problem);
  const email = authField(form, "email").trim().toLowerCase();
  const password = authField(form, "password");
  const errors = validateLiveCredentials({ email, password }, "sign-in");
  if (Object.keys(errors).length) return result(previous, { errors });
  try {
    const client = await createSupabaseServerClient();
    const { error } = await client.auth.signInWithPassword({ email, password });
    if (error)
      return unavailable(
        previous,
        error.status === 429
          ? "Too many attempts. Try again shortly."
          : error.code === "email_not_confirmed"
            ? "Verify your email or request a new link."
            : "Couldn’t sign in. Check your email and password.",
      );
    const verified = await client.auth.getUser();
    if (verified.error || !verified.data.user)
      return unavailable(previous, "Couldn’t verify sign-in. Try again.");
  } catch {
    return unavailable(previous, "Connection failed. Your details are saved here; try again.");
  }
  redirect(safeAuthDestination(authField(form, "next")));
}

export async function signUpAction(
  previous: AuthActionState,
  form: FormData,
): Promise<AuthActionState> {
  const problem = await readyForAuth();
  if (problem) return unavailable(previous, problem);
  const email = authField(form, "email").trim().toLowerCase();
  const name = authField(form, "name").trim();
  const password = authField(form, "password");
  const confirmation = authField(form, "confirmation");
  const errors = validateLiveCredentials({ email, name, password, confirmation }, "sign-up");
  if (Object.keys(errors).length) return result(previous, { errors });
  let verifiedSession = false;
  try {
    const client = await createSupabaseServerClient();
    const { data, error } = await client.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: name },
        emailRedirectTo: `${getAuthConfig().appUrl}/auth/callback?next=%2Fworkspace`,
      },
    });
    if (error)
      return unavailable(
        previous,
        error.status === 429
          ? "Please wait before requesting another email."
          : "Couldn’t create account. Check your details or sign in.",
      );
    if (data.session) {
      const verified = await client.auth.getUser();
      verifiedSession = !verified.error && !!verified.data.user;
    }
  } catch {
    return unavailable(previous, "Connection failed. Your details are saved here; try again.");
  }
  if (verifiedSession) redirect("/workspace");
  return result(previous, {
    success: true,
    message: "Check your email to verify your account.",
  });
}

export async function googleSignInAction(
  previous: AuthActionState,
  form: FormData,
): Promise<AuthActionState> {
  const problem = await readyForAuth();
  if (problem) return unavailable(previous, problem);
  const config = getAuthConfig();
  const country = authField(form, "country");
  const currency = authField(form, "currency");
  if (country || currency) {
    const errors = validateBusinessLocale(country, currency);
    if (Object.keys(errors).length) return result(previous, { errors });
    (await cookies()).set("business-setup-locale", JSON.stringify({ country, currency }), {
      httpOnly: true,
      sameSite: "lax",
      secure: config.appUrl.startsWith("https:"),
      path: "/",
      maxAge: 3600,
    });
  }
  const callback = new URL("/auth/callback", config.appUrl);
  callback.searchParams.set("next", safeAuthDestination(authField(form, "next")));
  let destination: string;
  try {
    const client = await createSupabaseServerClient();
    const { data, error } = await client.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: callback.href,
        skipBrowserRedirect: true,
        queryParams: { prompt: "select_account" },
      },
    });
    if (error || !data.url) return unavailable(previous, "Google unavailable. Sign in with email.");
    const provider = new URL(data.url);
    if (
      provider.origin !== new URL(config.supabaseUrl).origin ||
      provider.pathname !== "/auth/v1/authorize"
    )
      return unavailable(previous, "Couldn’t open Google safely. Sign in with email.");
    destination = provider.href;
  } catch {
    return unavailable(previous, "Couldn’t connect to Google. Try again.");
  }
  redirect(destination);
}

export async function forgotPasswordAction(
  previous: AuthActionState,
  form: FormData,
): Promise<AuthActionState> {
  const problem = await readyForAuth();
  if (problem) return unavailable(previous, problem);
  const email = authField(form, "email").trim().toLowerCase();
  const errors = validateLiveCredentials({ email }, "recovery");
  if (Object.keys(errors).length) return result(previous, { errors });
  try {
    const client = await createSupabaseServerClient();
    const { error } = await client.auth.resetPasswordForEmail(email, {
      redirectTo: `${getAuthConfig().appUrl}/auth/callback?next=%2Freset-password`,
    });
    if (error && error.status === 429)
      return unavailable(previous, "Please wait before requesting another email.");
    if (error) return unavailable(previous, "Couldn’t send reset link. Try again later.");
  } catch {
    return unavailable(previous, "Couldn’t connect. Try again.");
  }
  return result(previous, {
    success: true,
    retryAt: Date.now() + 60_000,
    message: "If an account matches, you’ll receive a reset link.",
  });
}

export async function updatePasswordAction(
  previous: AuthActionState,
  form: FormData,
): Promise<AuthActionState> {
  const problem = await readyForAuth();
  if (problem) return unavailable(previous, problem);
  const password = authField(form, "password");
  const confirmation = authField(form, "confirmation");
  const errors = validateLiveCredentials({ email: "", password, confirmation }, "password");
  if (Object.keys(errors).length) return result(previous, { errors });
  try {
    const client = await createSupabaseServerClient();
    const verified = await client.auth.getUser();
    if (verified.error || !verified.data.user)
      return unavailable(previous, "Reset session expired. Request a new link.");
    const { error } = await client.auth.updateUser({ password });
    if (error)
      return unavailable(
        previous,
        error.code === "same_password"
          ? "Choose a different password."
          : "Couldn’t update password. Request a new reset link.",
      );
  } catch {
    return unavailable(previous, "Update unconfirmed. Try signing in with your new password.");
  }
  return result(previous, {
    success: true,
    message: "Password updated.",
  });
}

export async function resendVerificationAction(
  previous: AuthActionState,
  form: FormData,
): Promise<AuthActionState> {
  const problem = await readyForAuth();
  if (problem) return unavailable(previous, problem);
  const email = authField(form, "email").trim().toLowerCase();
  const errors = validateLiveCredentials({ email }, "recovery");
  if (Object.keys(errors).length) return result(previous, { errors });
  try {
    const client = await createSupabaseServerClient();
    const { error } = await client.auth.resend({
      type: "signup",
      email,
      options: { emailRedirectTo: `${getAuthConfig().appUrl}/auth/callback?next=%2Fworkspace` },
    });
    if (error && error.status === 429)
      return unavailable(previous, "Please wait before requesting another email.");
    if (error && (error.status ?? 500) >= 500)
      return unavailable(previous, "Email unavailable. Try again later.");
  } catch {
    return unavailable(previous, "Couldn’t connect. Try again.");
  }
  return result(previous, {
    success: true,
    message: "If verification is needed, you’ll receive an email link.",
  });
}

/** A POST-only Server Action; no logout link or GET endpoint changes the session. */
export async function signOutAction() {
  const problem = await readyForAuth();
  if (problem) redirect("/sign-in?error=configuration");
  try {
    const client = await createSupabaseServerClient();
    const { error } = await client.auth.signOut();
    if (error) return { success: false, message: "We couldn’t sign you out. Please try again." };
  } catch {
    return { success: false, message: "We couldn’t sign you out. Please try again." };
  }
  redirect("/sign-in");
}

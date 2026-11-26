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
  if (!isLiveMode()) return "Real account services are disabled in this design preview.";
  const configuration = authConfigurationStatus();
  if (!configuration.configured) return configuration.message;
  const origin = (await headers()).get("origin");
  if (origin !== getAuthConfig().appUrl)
    return "Open this form on the platform's configured website and try again.";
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
          ? "Too many attempts. Wait a moment before trying again."
          : error.code === "email_not_confirmed"
            ? "Confirm your email before signing in. You can request another verification email."
            : "We couldn’t sign you in with those details. Check your email and password, then try again.",
      );
    const verified = await client.auth.getUser();
    if (verified.error || !verified.data.user)
      return unavailable(previous, "Your sign-in could not be verified. Please try again.");
  } catch {
    return unavailable(
      previous,
      "We couldn’t connect to account services. Your form is preserved; try again.",
    );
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
  const country = authField(form, "country");
  const currency = authField(form, "currency");
  const errors = {
    ...validateLiveCredentials({ email, name, password, confirmation }, "sign-up"),
    ...validateBusinessLocale(country, currency),
  };
  if (Object.keys(errors).length) return result(previous, { errors });
  let verifiedSession = false;
  try {
    const client = await createSupabaseServerClient();
    const { data, error } = await client.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: name, country, currency },
        emailRedirectTo: `${getAuthConfig().appUrl}/auth/callback?next=%2Fworkspace`,
      },
    });
    if (error)
      return unavailable(
        previous,
        error.status === 429
          ? "Please wait before requesting another account email."
          : "We couldn’t create this account. Check your details or use Sign in if you already have an account.",
      );
    if (data.session) {
      const verified = await client.auth.getUser();
      verifiedSession = !verified.error && !!verified.data.user;
    }
  } catch {
    return unavailable(
      previous,
      "We couldn’t connect to account services. Your form is preserved; try again.",
    );
  }
  if (verifiedSession) redirect("/workspace");
  return result(previous, {
    success: true,
    message:
      "Check your email to confirm your account, then return to sign in. If you already have an account, use Sign in or reset your password.",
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
    if (error || !data.url)
      return unavailable(
        previous,
        "Google sign-in is unavailable. Try again or sign in with email.",
      );
    const provider = new URL(data.url);
    if (
      provider.origin !== new URL(config.supabaseUrl).origin ||
      provider.pathname !== "/auth/v1/authorize"
    )
      return unavailable(
        previous,
        "Google sign-in could not be started safely. Use email sign-in or contact support.",
      );
    destination = provider.href;
  } catch {
    return unavailable(previous, "We couldn’t connect to Google sign-in. Please try again.");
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
      return unavailable(previous, "Please wait before requesting another recovery email.");
    if (error)
      return unavailable(previous, "We couldn’t prepare a recovery email. Please try again later.");
  } catch {
    return unavailable(previous, "We couldn’t reach account services. Please try again.");
  }
  return result(previous, {
    success: true,
    retryAt: Date.now() + 60_000,
    message:
      "If an account matches this email, you’ll receive a password reset link. Check your inbox and spam folder.",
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
      return unavailable(
        previous,
        "Your reset session has expired. Request a fresh password reset link.",
      );
    const { error } = await client.auth.updateUser({ password });
    if (error)
      return unavailable(
        previous,
        error.code === "same_password"
          ? "Choose a password different from your current password."
          : "The password could not be updated. You may need a fresh reset link or recent sign-in. Please try again.",
      );
  } catch {
    return unavailable(
      previous,
      "We couldn’t confirm the password update. Try signing in with your new password before requesting another reset.",
    );
  }
  return result(previous, {
    success: true,
    message: "Your password was updated. You can continue to your workspace.",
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
      return unavailable(previous, "Please wait before requesting another verification email.");
    if (error && (error.status ?? 500) >= 500)
      return unavailable(
        previous,
        "Account email services are unavailable. Please try again later.",
      );
  } catch {
    return unavailable(previous, "We couldn’t reach account services. Please try again.");
  }
  return result(previous, {
    success: true,
    message:
      "If this email needs verification, a confirmation link will arrive shortly. Check your inbox and spam folder.",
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

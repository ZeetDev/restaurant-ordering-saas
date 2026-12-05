import { headers } from "next/headers";

import { getNestAuthConfig } from "./config";
import { clearNestLink, readNestLink, startNestSession } from "./nest-session";
import {
  expectNestStatus,
  NestAuthError,
  nestRequest,
  readNestRegistration,
  readNestTokens,
} from "./nest-transport";
import type { AuthActionState } from "./types";

type NestOperation =
  | "login"
  | "register"
  | "verify-email"
  | "resend-verification"
  | "forgot-password"
  | "reset-password";

export async function nestAuthAction(
  previous: AuthActionState,
  operation: NestOperation,
  fields: { email?: string; name?: string; password?: string } = {},
): Promise<AuthActionState> {
  const submission = (previous.submission ?? 0) + 1;
  const failure = (message: string): AuthActionState => ({ submission, message });
  try {
    if ((await headers()).get("origin") !== getNestAuthConfig().appUrl)
      return failure("Open the official website to continue.");
    const kind =
      operation === "verify-email"
        ? "verify"
        : operation === "reset-password"
          ? "reset"
          : undefined;
    const token = kind ? await readNestLink(kind) : undefined;
    if (kind && !token) return failure("This link is missing or expired. Request a new one.");
    const response = await nestRequest("/auth/" + operation, {
      body: { ...fields, ...(token && { token }) },
    });
    if (operation === "login") {
      await startNestSession(await readNestTokens(response));
      return { submission, success: true, destination: "/workspace" };
    }
    if (operation === "register") {
      const user = await readNestRegistration(response);
      if (user.email !== fields.email || user.emailVerified) throw new NestAuthError(502);
    } else {
      await expectNestStatus(response, kind ? 204 : 202);
    }
    if (kind) await clearNestLink(kind);
    return {
      submission,
      success: true,
      retryAt:
        operation === "forgot-password" || operation === "resend-verification"
          ? Date.now() + 60_000
          : undefined,
    };
  } catch (error) {
    if (!(error instanceof NestAuthError))
      return failure("Couldn’t reach account services. Try again.");
    if (error.status === 429) return failure("Too many attempts. Wait a moment and try again.");
    if (operation === "login") {
      if (error.reason === "unverified")
        return failure("Verify your email before signing in. You can request a new link.");
      if (error.reason === "suspended") return failure("This account is suspended.");
      if (error.status === 401) return failure("Check your email and password and try again.");
    }
    if (operation === "register" && error.status === 409)
      return {
        submission,
        errors: {
          email: "An account already uses this email. Sign in or request a verification link.",
        },
      };
    if ((operation === "verify-email" || operation === "reset-password") && error.status === 400)
      return failure("This link is invalid or expired. Request a new one.");
    if (error.status === 400) return failure("Check your details and try again.");
    return failure("Account services couldn’t complete the request. Try again.");
  }
}

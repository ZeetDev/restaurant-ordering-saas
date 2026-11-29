// Public demonstration values only. These never authenticate against a service.
export const authDemoPassword = "ServiceDemo2026!";
export const authDemoContact = "aarav@example.com";
export const authDemoDestination = "/admin";

export const authPreviewGroups = [
  {
    title: "Sign in & recovery",
    description: "One entrance for every restaurant role.",
    screens: [
      {
        title: "Sign in",
        href: "/sign-in?preview=demo",
        description: "Demo accounts, validation and role-based entry.",
      },
      {
        title: "Forgot password",
        href: "/forgot-password?preview=demo",
        description: "Recovery request and email preview.",
      },
      {
        title: "Connection error",
        href: "/sign-in?preview=connection-error",
        description: "Submit to see a recoverable error with your input preserved.",
      },
      {
        title: "Too many attempts",
        href: "/sign-in?preview=rate-limited",
        description: "Temporary sign-in restriction and recovery guidance.",
      },
      {
        title: "Loading",
        href: "/sign-in?preview=loading",
        description: "The shared account-screen loading state.",
      },
      {
        title: "Unexpected error",
        href: "/sign-in?preview=error",
        description: "The route error fallback with a working retry action.",
      },
    ],
  },
  {
    title: "Staff access & setup",
    description: "Follow the full path from an admin-created account to staff setup.",
    screens: [
      {
        title: "Create staff access",
        href: "/admin/staff/new",
        description: "Save a person, review their role and generate a setup link.",
      },
      {
        title: "Manage an existing account",
        href: "/admin/staff/riya-floor/access",
        description: "Generate, copy, replace or revoke a sample link.",
      },
      {
        title: "Invitation expired",
        href: "/accept-invite?preview=expired",
        description: "Ask the restaurant admin for a fresh invitation.",
      },
      {
        title: "Invitation revoked",
        href: "/accept-invite?preview=revoked",
        description: "Access removed before setup was completed.",
      },
      {
        title: "Invitation already used",
        href: "/accept-invite?preview=used",
        description: "Return to sign-in or recover your password.",
      },
      {
        title: "Account inactive",
        href: "/accept-invite?preview=inactive",
        description: "An administrator must restore account access.",
      },
      {
        title: "Invalid invitation",
        href: "/accept-invite",
        description: "Missing or unrecognized link with a useful next step.",
      },
    ],
  },
  {
    title: "Session & access states",
    description: "Dedicated feedback with a clear way forward.",
    screens: [
      {
        title: "Session expired",
        href: "/session-expired",
        description: "Return to sign-in without changing restaurant work.",
      },
      {
        title: "Access denied",
        href: "/access-denied",
        description: "Explain the role boundary and return to a workspace.",
      },
      {
        title: "Reset link expired",
        href: "/reset-password?preview=expired",
        description: "Request a new password reset link.",
      },
      {
        title: "Reset link already used",
        href: "/reset-password?preview=used",
        description: "Sign in or request another reset.",
      },
      {
        title: "Reset link missing",
        href: "/reset-password",
        description: "Recovery for an incomplete reset URL.",
      },
    ],
  },
] as const;

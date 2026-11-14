import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { authConfigurationStatus } from "@/lib/auth/config";
import { validateBusinessLocale } from "@/lib/business-money";
import { liveBusinessSnapshot } from "@/lib/live/business-setup-adapter";
import { getLiveWorkspace } from "@/lib/live/workspace";
import { requireVerifiedUser } from "@/lib/supabase/server";

import { AuthShell } from "@/components/auth/auth-shell";
import { LiveAuthUnavailable } from "@/components/auth/live-auth-forms";

import { emptyBusinessProfile } from "@/data/static/business-setup";

import { LiveBusinessOnboarding } from "./live-business-onboarding";
import { LiveWorkspaceLoadError } from "./live-workspace-screen";

export async function LiveBusinessOnboardingPage({ requestedStep }: { requestedStep: string }) {
  if (!authConfigurationStatus().configured)
    return (
      <AuthShell>
        <LiveAuthUnavailable />
      </AuthShell>
    );
  const user = await requireVerifiedUser();
  if (!user.email_confirmed_at) redirect("/verify-email");
  let workspace;
  try {
    workspace = await getLiveWorkspace();
  } catch {
    return <LiveWorkspaceLoadError />;
  }
  if (workspace && workspace.member.role !== "owner") redirect("/workspace");
  let country = typeof user.user_metadata.country === "string" ? user.user_metadata.country : "";
  let currency = typeof user.user_metadata.currency === "string" ? user.user_metadata.currency : "";
  if (!workspace && Object.keys(validateBusinessLocale(country, currency)).length) {
    try {
      const locale = JSON.parse((await cookies()).get("business-setup-locale")?.value ?? "{}");
      if (!Object.keys(validateBusinessLocale(locale.country, locale.currency)).length) {
        country = locale.country;
        currency = locale.currency;
      }
    } catch {
      /* Unusable location hints never authorize or block setup. */
    }
  }
  const validLocale = !Object.keys(validateBusinessLocale(country, currency)).length;
  const name =
    typeof user.user_metadata.full_name === "string"
      ? user.user_metadata.full_name.slice(0, 80)
      : "";
  const initial = workspace
    ? liveBusinessSnapshot(workspace)
    : {
        id: "new",
        version: 0,
        profile: {
          ...emptyBusinessProfile,
          country: validLocale ? country : "",
          currency: validLocale ? currency : "",
          ownerName: name,
          email: user.email ?? "",
        },
        menu: [],
        tables: [],
        step: "restaurant" as const,
        completed: false,
        draft: {},
      };
  return <LiveBusinessOnboarding initial={initial} requestedStep={requestedStep} />;
}

import type { Metadata } from "next";

import { getNestSessionAccess } from "@/lib/auth/nest-session";
import { NestAuthError } from "@/lib/auth/nest-transport";
import { localDemoMode, nestAuthMode, previewMode } from "@/lib/deployment-mode";
import { localDemoAllowed, localDemoToken } from "@/lib/local-demo-session";
import { localDemoDestination } from "@/lib/local-demo-store";
import { getVerifiedUser } from "@/lib/supabase/server";

import { PublicHome } from "@/components/public/public-home";

import { publicProduct } from "@/data/static/public-site";

export const metadata: Metadata = {
  title: { absolute: `${publicProduct.name} · Restaurant ordering and service` },
  description: publicProduct.description,
};

async function workspaceHref() {
  if (localDemoMode) {
    if (!(await localDemoAllowed())) return;
    return localDemoDestination(await localDemoToken());
  }
  if (nestAuthMode) {
    try {
      if (await getNestSessionAccess()) return "/workspace";
    } catch (error) {
      // Workspace entry can renew an expired access token through the session endpoint.
      if (error instanceof NestAuthError && error.status === 401) return "/workspace";
    }
    return;
  }
  if (!previewMode && (await getVerifiedUser())) return "/workspace";
}

export default async function HomePage() {
  return <PublicHome workspaceHref={await workspaceHref()} />;
}

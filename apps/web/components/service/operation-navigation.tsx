"use client";

import { useDedicatedActor } from "./dedicated-workspace-boundary";
export { DedicatedWorkspaceLink as default } from "./dedicated-workspace-link";

/** Programmatic navigation retains the selected person and role-panel destination. */
export function useOperationHref() {
  const actorId = useDedicatedActor();
  return (href: string) => {
    if (!actorId || !/^\/(admin|floor-staff|kitchen|cashier)(\/|\?|$)/.test(href)) return href;
    const url = new URL(href, "https://preview.invalid");
    if (!url.searchParams.has("staff")) url.searchParams.set("staff", actorId);
    return `${url.pathname}${url.search}${url.hash}`;
  };
}

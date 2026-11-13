"use client";

import { type ComponentProps, createContext, useContext } from "react";
import NextLink from "next/link";

import { serviceOperationHref } from "@/lib/service-navigation";

import { useDedicatedActor } from "./dedicated-workspace-boundary";
import { DedicatedWorkspaceLink } from "./dedicated-workspace-link";

export const OperationNavigation = createContext<string | null>(null);

export function useOperationHref() {
  const staffId = useContext(OperationNavigation);
  const dedicatedActor = useDedicatedActor();
  return (href: string) => {
    if (staffId) return serviceOperationHref(href, staffId);
    if (!dedicatedActor || !/^\/(admin|floor-staff|kitchen|cashier)(\/|\?|$)/.test(href))
      return href;
    const url = new URL(href, "https://preview.invalid");
    url.searchParams.set("staff", dedicatedActor);
    return `${url.pathname}${url.search}${url.hash}`;
  };
}

/** Dedicated screens retain their normal links outside the combined shell. */
export default function OperationLink({ href, ...props }: ComponentProps<typeof NextLink>) {
  const staffId = useContext(OperationNavigation);
  const operationHref = useOperationHref();
  if (!staffId) return <DedicatedWorkspaceLink {...props} href={href} />;
  return <NextLink {...props} href={typeof href === "string" ? operationHref(href) : href} />;
}

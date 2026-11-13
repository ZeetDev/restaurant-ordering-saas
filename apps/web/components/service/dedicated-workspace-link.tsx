"use client";

import { type ComponentProps, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

type LinkProps = ComponentProps<typeof Link>;

/** Keep an explicitly selected sample person while moving around a station. */
export function DedicatedWorkspaceLink(props: LinkProps) {
  return (
    <Suspense
      fallback={
        <span className={props.className} role="link" aria-disabled="true">
          {props.children}
        </span>
      }
    >
      <ContextualLink {...props} />
    </Suspense>
  );
}

function ContextualLink({ href, ...props }: LinkProps) {
  const search = useSearchParams();
  if (typeof href !== "string" || !search.has("staff")) return <Link href={href} {...props} />;
  const target = new URL(href, "https://preview.invalid");
  if (
    target.origin !== "https://preview.invalid" ||
    !/^\/(admin|floor-staff|kitchen|cashier)(\/|$)/.test(target.pathname)
  )
    return <Link href={href} {...props} />;
  if (!target.searchParams.has("staff"))
    for (const staff of search.getAll("staff")) target.searchParams.append("staff", staff);
  return <Link href={`${target.pathname}${target.search}${target.hash}`} {...props} />;
}

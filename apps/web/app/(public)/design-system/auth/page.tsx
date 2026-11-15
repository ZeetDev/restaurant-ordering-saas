import Link from "next/link";

import { Badge } from "@workspace/ui/components/m3e/badge";
import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";

import { pageMetadata } from "@/lib/page-metadata";

import { authDemoPassword, authPreviewGroups } from "@/data/static/auth";

export const metadata = pageMetadata("Authentication screens");

export default function AuthPreviewPage() {
  return (
    <main className="mx-auto min-h-dvh max-w-5xl px-5 py-8 sm:px-8 sm:py-12">
      <Button nativeButton={false} render={<Link href="/demo" />} variant={"ghost"}>
        <Icon name="arrow_back" aria-hidden="true" />
        Demo workspaces
      </Button>
      <div className="mt-8 flex flex-wrap items-center gap-3">
        <h1 className="text-headline-large font-bold tracking-tight">
          Authentication & team access
        </h1>
        <Badge variant={"outline"}>Design preview</Badge>
      </div>
      <p className="mt-4 max-w-prose text-sm/6 text-muted-foreground">
        Follow sign-in, recovery and staff setup from start to finish. Actions update browser-local
        demo data. No accounts, emails, SMS, passwords or live sessions are created.
      </p>
      <p className="mt-3 text-body-medium text-muted-foreground">
        Choose a person under “Demo accounts” on sign-in. Public demo password:{" "}
        <span className="font-semibold text-foreground">{authDemoPassword}</span>.
      </p>
      <div className="mt-12 grid gap-12">
        {authPreviewGroups.map((group) => (
          <section
            key={group.title}
            aria-labelledby={`group-${group.screens[0].title.replaceAll(" ", "-")}`}
          >
            <h2
              id={`group-${group.screens[0].title.replaceAll(" ", "-")}`}
              className="text-headline-small font-bold"
            >
              {group.title}
            </h2>
            <p className="mt-2 text-body-medium text-muted-foreground">{group.description}</p>
            <ul className="mt-5 divide-y divide-border border-y border-border">
              {group.screens.map((screen) => (
                <li key={screen.href}>
                  <Link
                    href={screen.href}
                    className="flex min-h-20 items-center justify-between gap-5 rounded-md px-3 py-5 outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <div>
                      <h3 className="text-label-large font-semibold">{screen.title}</h3>
                      <p className="mt-1 text-body-medium text-muted-foreground">
                        {screen.description}
                      </p>
                    </div>
                    <Icon
                      name="arrow_forward"
                      aria-hidden="true"
                      className="size-5 shrink-0 text-primary"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </main>
  );
}

import Link from "next/link";

import { Badge } from "@workspace/ui/components/m3e/badge";
import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";

import { pageMetadata } from "@/lib/page-metadata";

import { previewNavigation } from "@/data/static/preview-navigation";

export const metadata = pageMetadata("Sample restaurant");

export default function DemoPage() {
  return (
    <main className="mx-auto min-h-dvh max-w-4xl px-5 py-8 sm:px-6">
      <Button nativeButton={false} render={<Link href="/" />} variant={"ghost"}>
        <Icon name="arrow_back" aria-hidden="true" />
        Back to home
      </Button>
      <div className="mt-8">
        <Badge variant={"outline"}>Sample restaurant</Badge>
      </div>
      <h1 className="mt-5 text-headline-large font-bold">Explore a restaurant in service</h1>
      <p className="mt-3 max-w-prose text-sm/6 text-muted-foreground">
        Try each role in Spice Garden’s sample workspace. The demo uses its own records and stays
        separate from your restaurant setup.
      </p>
      <ul className="mt-8 divide-y divide-border border-y border-border">
        {previewNavigation.map((page) => (
          <li key={page.href}>
            <Link
              href={page.href === "/sign-in" ? "/sign-in?preview=demo" : page.href}
              className="flex min-h-20 items-center justify-between gap-5 rounded-md px-3 py-5 outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div>
                <h2 className="text-title-large font-bold">{page.title}</h2>
                <p className="mt-1 text-body-medium text-muted-foreground">{page.description}</p>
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
      <p className="mt-6 text-body-small text-muted-foreground">
        Demo actions update sample data only. No real orders, payments, messages or service requests
        are sent.
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <Button nativeButton={false} render={<Link href="/design-system" />} variant={"outline"}>
          Design system
        </Button>
        <Button
          nativeButton={false}
          render={<Link href="/design-system/auth" />}
          variant={"outline"}
        >
          Authentication screens
        </Button>
      </div>
    </main>
  );
}

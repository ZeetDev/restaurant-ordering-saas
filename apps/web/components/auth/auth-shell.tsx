import { type ReactNode } from "react";
import Link from "next/link";

import { Badge } from "@workspace/ui/components/m3e/badge";
// @icons chef_hat group receipt_long
import { Icon } from "@workspace/ui/components/m3e/icon";

import { previewMode } from "@/lib/deployment-mode";

import { ProductBrand } from "@/components/public/product-brand";

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh bg-background lg:grid-cols-[minmax(20rem,5fr)_minmax(0,7fr)]">
      <a
        href="#auth-content"
        className="sr-only fixed top-3 left-3 z-50 rounded-full bg-primary px-5 py-3 text-primary-foreground focus:not-sr-only"
      >
        Skip to form
      </a>
      <aside className="hidden flex-col justify-between border-r border-border bg-secondary-container p-10 lg:flex xl:px-16">
        <ProductBrand />
        <div className="my-16 max-w-sm">
          <Icon name="restaurant" aria-hidden="true" className="mb-8 size-10 text-primary" />
          <h2 className="text-headline-large font-bold tracking-tight text-balance">
            Every role.
            <br />
            One smooth service.
          </h2>
          <p className="mt-5 text-sm/7 text-muted-foreground">
            From the first order to the final bill, give your team a clear place to do their best
            work.
          </p>
          <ul className="mt-10 divide-y divide-border border-y border-border">
            {[
              { icon: "chef_hat", title: "Kitchen", text: "Keep preparation moving." },
              { icon: "group", title: "Floor staff", text: "Take care of every table." },
              {
                icon: "receipt_long",
                title: "Cashier & admin",
                text: "Bring the service together.",
              },
            ].map(({ icon: iconName, title, text }) => (
              <li key={title} className="flex items-center gap-4 py-4">
                <Icon name={iconName} aria-hidden="true" className="size-5 shrink-0 text-primary" />
                <div>
                  <p className="text-label-large font-semibold">{title}</p>
                  <p className="mt-1 text-body-medium text-muted-foreground">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <p className="text-body-small text-muted-foreground">
          For cafés, restaurants and every place serving food
        </p>
      </aside>
      <div className="flex min-w-0 flex-col">
        <header className="flex flex-wrap items-center justify-between gap-3 p-5 sm:px-8 lg:justify-end lg:px-12 lg:py-8">
          <div className="lg:hidden">
            <ProductBrand />
          </div>
          {previewMode && <Badge variant={"outline"}>Design preview</Badge>}
        </header>
        <main
          id="auth-content"
          className="flex flex-1 items-center justify-center px-5 py-8 sm:px-8 lg:p-12"
        >
          <div className="w-full max-w-md min-w-0">{children}</div>
        </main>
        <footer className="flex flex-wrap items-center justify-center gap-x-6 gap-y-1 p-5 text-body-small text-muted-foreground">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center gap-2 rounded-full px-2 underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Icon name="arrow_back" aria-hidden="true" className="size-4" />
            Back to home
          </Link>
          {previewMode && (
            <Link
              href="/demo"
              className="inline-flex min-h-11 items-center rounded-full px-2 underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring"
            >
              Explore sample role panels
            </Link>
          )}
        </footer>
      </div>
    </div>
  );
}

export function AuthHeading({ title, description }: { title: string; description: string }) {
  return (
    <div className="mb-8">
      <h1 className="text-headline-large font-bold tracking-tight text-balance wrap-anywhere">
        {title}
      </h1>
      <p className="mt-3 text-sm/6 text-muted-foreground">{description}</p>
    </div>
  );
}

export function AuthBackLink({
  href = "/sign-in",
  children = "Back to sign in",
}: {
  href?: string;
  children?: ReactNode;
}) {
  return (
    <Link
      href={href}
      className="mb-6 inline-flex min-h-11 items-center gap-2 rounded-full px-2 text-label-large font-semibold text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
    >
      <Icon name="arrow_back" aria-hidden="true" className="size-4" />
      {children}
    </Link>
  );
}

import Link from "next/link";

import { Button } from "@workspace/ui/components/button";
import type { ReactNode } from "react";

import { ProductBrand } from "@/components/public/product-brand";

export function OwnerSetupFrame({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-background">
      <a
        href="#owner-content"
        className="sr-only fixed top-3 left-3 z-50 rounded-control bg-primary px-5 py-3 text-primary-foreground focus:not-sr-only"
      >
        Skip to content
      </a>
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 p-5 sm:px-8">
          <ProductBrand />
          <Button variant="ghost" nativeButton={false} render={<Link href="/workspace" />}>
            Save & exit
          </Button>
        </div>
      </header>
      <main id="owner-content" className="mx-auto max-w-6xl px-5 py-8 sm:px-8 lg:py-12">
        {children}
      </main>
      <footer className="mx-auto max-w-6xl px-5 py-6 text-caption text-muted-foreground sm:px-8">
        UI preview · Setup is kept in this browser. No accounts, emails, live orders or payments are
        created.
      </footer>
    </div>
  );
}

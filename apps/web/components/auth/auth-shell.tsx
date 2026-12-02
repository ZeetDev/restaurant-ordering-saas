import { type ReactNode } from "react";
import Link from "next/link";

import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Typography } from "@workspace/ui/components/m3e/typography";

import { PageContainer } from "@/components/layout/page-container";
import { ProductBrand } from "@/components/public/product-brand";

import { AuthInteractions, AuthPreferences } from "./auth-interactions";

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-surface-container-low text-on-surface">
      <Typography
        as="a"
        variant="S3"
        tone="default"
        href="#auth-content"
        className="sr-only fixed top-3 left-3 z-50 rounded-full bg-primary px-5 py-3 text-on-primary focus:not-sr-only"
      >
        Skip to form
      </Typography>
      <PageContainer as="header" className="flex flex-wrap items-center justify-between gap-3 py-5">
        <ProductBrand />
      </PageContainer>
      <PageContainer
        as="main"
        id="auth-content"
        tabIndex={-1}
        className="flex flex-1 items-center justify-center py-6 sm:py-10"
      >
        <PageContainer
          as="section"
          size="sm"
          aria-label="Account access"
          className="rounded-3xl bg-surface-container-lowest py-8 sm:py-10"
        >
          <AuthInteractions>{children}</AuthInteractions>
        </PageContainer>
      </PageContainer>
      <PageContainer
        as="footer"
        size="sm"
        className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 pt-2 pb-6"
      >
        <Button variant="ghost" nativeButton={false} render={<Link href="/" />}>
          Home
        </Button>
        <AuthPreferences />
      </PageContainer>
    </div>
  );
}

export function AuthHeading({
  title,
  description,
  icon,
}: {
  title: string;
  description?: string;
  icon?: string;
}) {
  return (
    <div className="mb-7">
      {icon && (
        <span className="mb-5 grid size-14 place-items-center rounded-2xl bg-secondary-container text-on-secondary-container">
          <Icon name={icon} aria-hidden="true" className="size-7" />
        </span>
      )}
      <Typography as="h1" variant="H1" className="text-balance wrap-anywhere">
        {title}
      </Typography>
      {description && (
        <Typography tone="muted" className="mt-2">
          {description}
        </Typography>
      )}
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
    <div className="mb-5">
      <Button variant="ghost" nativeButton={false} render={<Link href={href} />}>
        <Icon name="arrow_back" data-icon="inline-start" aria-hidden="true" />
        {children}
      </Button>
    </div>
  );
}

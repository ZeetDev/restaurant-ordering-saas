import Link from "next/link";

import { CustomerAppShell } from "@workspace/ui/components/app-shell";
import { Button } from "@workspace/ui/components/button";
import { Description, Text } from "@workspace/ui/components/typography";
import { ArrowRight, Bell, ChevronRight, Droplet, Utensils } from "lucide-react";

import { customerHomeSteps } from "@/data/static/customer-home";
import { customerMenu } from "@/data/static/customer-menu";

import { CustomerBottomBar } from "./customer-bottom-bar";
import { CustomerHomeCarousel } from "./customer-home-carousel";
import { CustomerTopBar } from "./customer-top-bar";

export function CustomerHomeScreen({ restaurantSlug }: { restaurantSlug: string }) {
  const base = `/r/${restaurantSlug}`;
  return (
    <div className="min-h-dvh bg-muted/40">
      <CustomerAppShell
        header={
          <CustomerTopBar
            restaurantName={customerMenu.restaurant.name}
            restaurantSlug={restaurantSlug}
            tableLabel={customerMenu.restaurant.tableLabel}
            subtitle="Welcome to your table"
          />
        }
        bottomNavigation={<CustomerBottomBar restaurantSlug={restaurantSlug} activeItem="home" />}
      >
        <div className="@container px-5 pt-6 pb-2 sm:px-6 sm:pt-8">
          <div className="mb-6">
            <Text variant="caption" weight="semibold" tone="brand">
              Good food. Great company.
            </Text>
            <Text as="h1" variant="title" className="mt-3 max-w-[18ch]" balance>
              Settle in. Your table is ready.
            </Text>
            <Description className="mt-3 max-w-[42ch]">
              Browse, order, and relax. Make yourself at home, no sign-up needed.
            </Description>
          </div>
          <CustomerHomeCarousel restaurantSlug={restaurantSlug} />
          <section aria-labelledby="home-help-heading" className="mt-8">
            <Text as="h2" id="home-help-heading" variant="heading">
              A little help at your table
            </Text>
            <div className="mt-4 grid grid-cols-1 gap-3 min-[640px]:gap-4 @min-[20rem]:grid-cols-2">
              <Link
                href={`${base}/request-service?request=staff`}
                className="flex min-w-0 flex-col gap-4 rounded-card border border-border bg-card p-4 transition-colors duration-200 ease-out outline-none hover:border-primary/40 hover:bg-secondary/30 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background active:bg-secondary motion-reduce:transition-none"
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="grid size-10 shrink-0 place-items-center rounded-control bg-secondary text-primary">
                    <Bell aria-hidden="true" className="size-5" strokeWidth={1.75} />
                  </span>
                  <ChevronRight
                    aria-hidden="true"
                    className="size-4 shrink-0 text-muted-foreground"
                  />
                </span>
                <span>
                  <Text as="span" variant="label" className="block">
                    Call staff
                  </Text>
                  <Description as="span" size="caption" className="mt-1 block">
                    We’re here to help
                  </Description>
                </span>
              </Link>
              <Link
                href={`${base}/request-service?request=water`}
                className="flex min-w-0 flex-col gap-4 rounded-card border border-border bg-card p-4 transition-colors duration-200 ease-out outline-none hover:border-primary/40 hover:bg-secondary/30 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background active:bg-secondary motion-reduce:transition-none"
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="grid size-10 shrink-0 place-items-center rounded-control bg-secondary text-primary">
                    <Droplet aria-hidden="true" className="size-5" strokeWidth={1.75} />
                  </span>
                  <ChevronRight
                    aria-hidden="true"
                    className="size-4 shrink-0 text-muted-foreground"
                  />
                </span>
                <span>
                  <Text as="span" variant="label" className="block">
                    Request items
                  </Text>
                  <Description as="span" size="caption" className="mt-1 block">
                    Water, plates &amp; more
                  </Description>
                </span>
              </Link>
            </div>
          </section>
          <section
            aria-labelledby="home-start-heading"
            className="mt-8 border-t border-border pt-6"
          >
            <Text as="h2" id="home-start-heading" variant="heading">
              Your table, your pace
            </Text>
            <ol className="mt-4 space-y-4">
              {customerHomeSteps.map((step, index) => (
                <li key={step.id} className="flex items-start gap-3">
                  <span
                    aria-hidden="true"
                    className="grid size-8 shrink-0 place-items-center rounded-control bg-secondary text-caption font-semibold text-secondary-foreground tabular-nums"
                  >
                    {index + 1}
                  </span>
                  <div className="min-w-0">
                    <Text variant="label">{step.title}</Text>
                    <Description size="caption" className="mt-0.5">
                      {step.description}
                    </Description>
                  </div>
                </li>
              ))}
            </ol>
            <Button
              className="mt-6 h-auto min-h-(--height-md) w-full py-3 whitespace-normal"
              render={<Link href={base} />}
              nativeButton={false}
              role="link"
            >
              <Utensils aria-hidden="true" /> Explore the full menu{" "}
              <ArrowRight aria-hidden="true" />
            </Button>
          </section>
        </div>
      </CustomerAppShell>
    </div>
  );
}

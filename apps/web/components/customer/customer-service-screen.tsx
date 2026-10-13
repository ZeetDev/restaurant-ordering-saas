"use client";

import { useState } from "react";

import { CustomerAppShell } from "@workspace/ui/components/app-shell";
import { Button } from "@workspace/ui/components/button";
import { Textarea } from "@workspace/ui/components/textarea";
import { Description, Text } from "@workspace/ui/components/typography";
import { Bell, Check, CircleDot, Droplet, Sparkles, StickyNote, Utensils } from "lucide-react";

import { customerServiceOptions } from "@/data/static/customer-home";
import { customerMenu } from "@/data/static/customer-menu";

import { CustomerBottomBar } from "./customer-bottom-bar";
import { CustomerTopBar } from "./customer-top-bar";

const icons = {
  staff: Bell,
  clean: Sparkles,
  water: Droplet,
  plate: CircleDot,
  cutlery: Utensils,
  tissues: StickyNote,
};

export function CustomerServiceScreen({
  restaurantSlug,
  initialRequest = "staff",
}: {
  restaurantSlug: string;
  initialRequest?: (typeof customerServiceOptions)[number]["id"];
}) {
  const [selected, setSelected] = useState<string>(initialRequest);
  return (
    <CustomerAppShell
      header={
        <CustomerTopBar
          cartSource="service"
          restaurantName={customerMenu.restaurant.name}
          restaurantSlug={restaurantSlug}
          tableLabel={customerMenu.restaurant.tableLabel}
          subtitle="Request service"
        />
      }
      bottomNavigation={<CustomerBottomBar restaurantSlug={restaurantSlug} activeItem="service" />}
    >
      <div className="px-5 py-8 sm:px-6">
        <Text as="h1" variant="title">
          A little help?
        </Text>
        <Description className="mt-2">
          Choose what you need at {customerMenu.restaurant.tableLabel}.
        </Description>
        <fieldset className="mt-6">
          <legend className="sr-only">Choose a service request</legend>
          <div className="grid grid-cols-2 gap-3">
            {customerServiceOptions.map((option) => {
              const Icon = icons[option.id];
              return (
                <label key={option.id} className="relative cursor-pointer">
                  <input
                    className="peer sr-only"
                    type="radio"
                    name="service"
                    value={option.id}
                    checked={selected === option.id}
                    onChange={() => setSelected(option.id)}
                  />
                  <span className="flex min-h-28 flex-col justify-between gap-4 rounded-card border border-border bg-card p-4 peer-checked:border-primary peer-checked:bg-secondary peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring">
                    <span className="flex items-center justify-between gap-2">
                      <Icon aria-hidden="true" className="size-6 text-primary" />
                      {selected === option.id ? (
                        <Check aria-hidden="true" className="size-5 text-primary" />
                      ) : null}
                    </span>
                    <span className="text-label font-semibold">{option.label}</span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
        <div className="mt-8">
          <div className="mb-3 flex justify-between gap-4">
            <label htmlFor="service-message" className="text-label font-semibold">
              Add a message
            </label>
            <span className="text-caption text-muted-foreground">Optional</span>
          </div>
          <Textarea
            id="service-message"
            className="rounded-card"
            maxLength={500}
            placeholder="Anything else we should know?"
            aria-describedby="service-availability"
          />
        </div>
        <Description id="service-availability" className="mt-6">
          Online service requests aren’t available yet. Please speak to a member of staff for help.
        </Description>
        <Button disabled className="mt-4 w-full" size="xl" aria-describedby="service-availability">
          Send request
        </Button>
        <p className="mt-3 text-center text-caption text-muted-foreground">
          {customerServiceOptions.find((option) => option.id === selected)?.label} ·{" "}
          {customerMenu.restaurant.tableLabel}
        </p>
      </div>
    </CustomerAppShell>
  );
}

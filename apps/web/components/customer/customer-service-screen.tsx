"use client";

import { useState } from "react";
import Link from "next/link";

import { CustomerAppShell } from "@workspace/ui/components/app-shell";
import { Button } from "@workspace/ui/components/button";
import { Notice } from "@workspace/ui/components/notice";
import { Surface } from "@workspace/ui/components/surface";
import { Textarea } from "@workspace/ui/components/textarea";
import { Description, Text } from "@workspace/ui/components/typography";
import {
  Bell,
  Check,
  CircleDot,
  Droplet,
  ReceiptText,
  Sparkles,
  StickyNote,
  Utensils,
} from "lucide-react";

import { useCustomerVisit } from "@/lib/customer-cart";
import { customerVisitAdapter } from "@/lib/customer-visit-adapter";

import { customerServiceOptions } from "@/data/static/customer-home";
import { customerMenu } from "@/data/static/customer-menu";

import { CustomerBottomBar } from "./customer-bottom-bar";
import { CustomerStateScreen } from "./customer-state-screen";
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
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { ready, visit, updateVisit } = useCustomerVisit(restaurantSlug);
  const selectedOption = customerServiceOptions.find((option) => option.id === selected);

  async function sendRequest() {
    if (!selectedOption || isSubmitting) return;
    setIsSubmitting(true);
    setError("");
    try {
      const request = await customerVisitAdapter.sendServiceRequest({
        optionId: selectedOption.id,
        label: selectedOption.label,
        message,
      });
      updateVisit({ lastServiceRequest: request });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "We couldn’t send your request.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (ready && visit.lastServiceRequest) {
    const request = visit.lastServiceRequest;
    return (
      <CustomerStateScreen
        actions={
          <>
            <Button
              onClick={() => {
                updateVisit({ lastServiceRequest: undefined });
                setMessage("");
                setError("");
              }}
            >
              Request something else
            </Button>
            <Button
              nativeButton={false}
              role="link"
              render={<Link href={`/r/${restaurantSlug}/bill`} />}
              variant="outline"
            >
              View table bill
            </Button>
          </>
        }
        description="Your table team has been notified. You can keep browsing while they make their way over."
        icon={<Check className="size-9" />}
        statusLabel="Request sent"
        title={`${request.label} is on the way`}
        tone="success"
      >
        <Text variant="label">{request.label}</Text>
        <Description size="caption" className="mt-1">
          {customerMenu.restaurant.tableLabel}
          {request.message ? ` · “${request.message}”` : ""}
        </Description>
      </CustomerStateScreen>
    );
  }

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
            aria-describedby={error ? "service-error" : "service-description"}
            className="rounded-card"
            maxLength={500}
            onChange={(event) => setMessage(event.target.value)}
            placeholder="Anything else we should know?"
            value={message}
          />
        </div>

        <Surface variant="flat" className="mt-6 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <Text variant="label">Ready to leave?</Text>
            <Description id="service-description" size="caption" className="mt-1">
              Review accepted orders before requesting the bill.
            </Description>
          </div>
          <Button
            nativeButton={false}
            role="link"
            render={<Link href={`/r/${restaurantSlug}/bill`} />}
            size="sm"
            variant="outline"
          >
            <ReceiptText aria-hidden="true" className="size-4" />
            View bill
          </Button>
        </Surface>

        {error ? (
          <Notice
            className="mt-5"
            id="service-error"
            role="alert"
            title="Request not sent"
            tone="error"
          >
            {error}
          </Notice>
        ) : null}
        <Button
          className="mt-5 w-full"
          disabled={!ready || !selectedOption}
          isLoading={isSubmitting}
          loadingText="Sending request"
          onClick={() => void sendRequest()}
          size="xl"
        >
          Send request
        </Button>
        <p className="mt-3 text-center text-caption text-muted-foreground">
          {selectedOption?.label} · {customerMenu.restaurant.tableLabel}
        </p>
      </div>
    </CustomerAppShell>
  );
}

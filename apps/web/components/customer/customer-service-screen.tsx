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

import { customerMenu } from "@/data/static/customer-menu";
import type { CustomerServiceId } from "@/data/static/customer-service";
import { customerServiceOptions, customerServiceSettings } from "@/data/static/customer-service";

import { CustomerBottomBar } from "./customer-bottom-bar";
import { CustomerStateScreen } from "./customer-state-screen";
import { CustomerTopBar } from "./customer-top-bar";

const fallbackIcons = {
  staff: Bell,
  clean: Sparkles,
  water: Droplet,
  plate: CircleDot,
  cutlery: Utensils,
  tissues: StickyNote,
};
type ServiceOption = (typeof customerServiceOptions)[number];

function ServiceIllustration({
  option,
  className = "size-20",
}: {
  option: ServiceOption;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const Fallback = fallbackIcons[option.id];
  return (
    <span
      aria-hidden="true"
      className={`relative inline-grid shrink-0 place-items-center ${className}`}
    >
      {failed ? (
        <Fallback className="size-8 text-primary" strokeWidth={1.5} />
      ) : (
        <Image
          fill
          alt=""
          src={option.image}
          sizes="(max-width: 640px) 160px, 192px"
          className="object-contain"
          onError={() => setFailed(true)}
        />
      )}
    </span>
  );
}

function ServiceChoice({
  option,
  selected,
  idPrefix,
  radioRef,
}: {
  option: ServiceOption;
  selected: boolean;
  idPrefix: string;
  radioRef: (node: HTMLElement | null) => void;
}) {
  const wide = option.layout === "wide";
  return (
    <label
      htmlFor={`${idPrefix}-${option.id}`}
      className={`relative cursor-pointer rounded-card border p-4 transition-[background-color,border-color] duration-200 ease-out active:border-primary has-focus-visible:ring-2 has-focus-visible:ring-ring has-focus-visible:ring-offset-2 has-focus-visible:ring-offset-background ${wide ? "col-span-2 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 @max-[17rem]:col-span-1" : "flex min-h-36 flex-col items-start gap-2"} ${selected ? "border-primary bg-secondary" : "border-border bg-card [@media(hover:hover)_and_(pointer:fine)]:hover:bg-muted"}`}
    >
      <ServiceIllustration option={option} className={wide ? "size-20" : "size-16"} />
      <span
        className={`min-w-0 ${wide ? "@max-[17rem]:col-span-3 @max-[17rem]:row-start-2" : "mt-1"}`}
      >
        <span
          id={`${idPrefix}-${option.id}-label`}
          className="block text-label font-semibold wrap-anywhere"
        >
          {option.label}
        </span>
        <span
          id={`${idPrefix}-${option.id}-description`}
          className="mt-1 block text-caption wrap-anywhere text-muted-foreground"
        >
          {option.description}
        </span>
      </span>
      <RadioGroupItem
        ref={radioRef}
        id={`${idPrefix}-${option.id}`}
        value={option.id}
        aria-labelledby={`${idPrefix}-${option.id}-label`}
        aria-describedby={`${idPrefix}-${option.id}-description`}
        className={`size-5 ${wide ? "col-start-3 row-start-1" : "absolute top-4 right-4"}`}
      />
    </label>
  );
}

export function CustomerServiceScreen({
  restaurantSlug,
  initialRequest = "staff",
}: {
  restaurantSlug: string;
  initialRequest?: CustomerServiceId;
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
        }
        bottomNavigationExpanded
        bottomNavigation={
          <CustomerBottomBar
            restaurantSlug={restaurantSlug}
            activeItem="service"
            action={
              <Button
                className="h-auto min-h-(--height-xl) w-full flex-wrap py-4 whitespace-normal"
                size="xl"
                type={presenting ? "button" : "submit"}
                form={presenting ? undefined : formId}
                onClick={presenting ? editRequest : undefined}
                variant={presenting ? "outline" : "default"}
                aria-describedby={presenting ? undefined : "service-availability"}
              >
                {presenting ? <ArrowLeft aria-hidden="true" /> : null}
                {presenting ? "Change request" : "Show request to staff"}
                {!presenting ? <ArrowRight aria-hidden="true" /> : null}
              </Button>
            }
          />
        }
      >
        <div className="mx-auto max-w-xl px-5 pt-6 pb-8 sm:px-6">
          {presenting ? (
            <section aria-labelledby="service-presentation-title">
              <h1
                ref={presentationTitle}
                tabIndex={-1}
                id="service-presentation-title"
                className="text-title font-bold outline-none"
              >
                Ready to show our team
              </h1>
              <Description className="mt-2">This request has not been sent online.</Description>
              <Surface className="mt-6 text-center" variant="flat" padding="lg">
                <Text as="p" variant="heading" numeric>
                  {tableLabel}
                </Text>
                <ServiceIllustration
                  key={selectedOption.id}
                  option={selectedOption}
                  className="mx-auto mt-4 size-36"
                />
                <Text as="h2" variant="title" className="mt-4">
                  {selectedOption.label}
                </Text>
                {draft.message.trim() ? (
                  <p className="mt-5 border-t border-border pt-5 text-left text-body wrap-anywhere whitespace-pre-wrap">
                    {draft.message.trim()}
                  </p>
                ) : null}
              </Surface>
              <p className="mt-5 text-body text-muted-foreground">
                Show this screen to a member of staff so they can help with your request.
              </p>
              <Button
                className="mt-6 w-full"
                variant="ghost"
                nativeButton={false}
                role="link"
                render={<Link href={`/r/${restaurantSlug}`} />}
              >
                Back to the menu
                <ArrowRight aria-hidden="true" />
              </Button>
            </section>
          ) : (
            <form
              id={formId}
              onSubmit={(event) => {
                event.preventDefault();
                showRequest();
              }}
              aria-labelledby="service-title"
            >
              <Text as="h1" variant="title" id="service-title">
                Make yourself comfortable.
              </Text>
              <Description className="mt-2">
                A little help, or something for your table?
              </Description>
              <p
                id="service-availability"
                className="mt-5 flex items-start gap-2 text-caption text-muted-foreground"
              >
                <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                <span>
                  Online requests aren’t available yet. Choose what you need and show it to our
                  team.
                </span>
              </p>

              <fieldset className="@container mt-6 min-w-0">
                <legend className="sr-only">Choose a service request</legend>
                <RadioGroup
                  className="grid-cols-2 gap-3 @max-[17rem]:grid-cols-1"
                  value={draft.selected}
                  aria-label="Choose a service request"
                  onValueChange={(value) => {
                    const next = customerServiceOptions.find((option) => option.id === value);
                    if (!next) return;
                    updateDraft({ selected: next.id });
                    setAnnouncement(`${next.label} selected.`);
                  }}
                >
                  {customerServiceOptions.map((option) => (
                    <ServiceChoice
                      key={option.id}
                      option={option}
                      selected={draft.selected === option.id}
                      idPrefix={formId}
                      radioRef={(node) => {
                        radioRefs.current[option.id] = node ?? undefined;
                      }}
                    />
                  ))}
                </RadioGroup>
              </fieldset>

              <Surface className="mt-6" variant="flat">
                <TextareaField
                  id={`${formId}-message`}
                  label="Add a note"
                  optional
                  rows={3}
                  maxLength={customerServiceSettings.messageLimit}
                  value={draft.message}
                  onChange={(event) => updateDraft({ message: event.target.value })}
                  placeholder={selectedOption.placeholder}
                  description="For allergies or urgent help, speak to staff directly."
                  className="scroll-mb-52"
                />
              </Surface>
            </form>
          )}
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
      </CustomerAppShell>
    </div>
  );
}

"use client";

import { useId, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";

import {
  IconArrowLeft,
  IconArrowRight,
  IconBell,
  IconCheck,
  IconCircleDot,
  IconDroplet,
  IconInfoCircle,
  IconNote,
  IconReceipt,
  IconSparkles,
  IconToolsKitchen2,
} from "@tabler/icons-react";
import { useActivityOpened } from "@workspace/ui/components/activity";
import { CustomerAppShell } from "@workspace/ui/components/app-shell";
import { Button } from "@workspace/ui/components/button";
import { RadioGroup, RadioGroupItem } from "@workspace/ui/components/m3e/radio-group";
import { Notice } from "@workspace/ui/components/notice";
import { Surface } from "@workspace/ui/components/surface";
import { TextareaField } from "@workspace/ui/components/textarea-field";
import { Description, Text } from "@workspace/ui/components/typography";

import { useCustomerVisit } from "@/lib/customer-cart";
import { useCustomerServiceDraft } from "@/lib/customer-service";
import { customerVisitAdapter } from "@/lib/customer-visit-adapter";
import { useRestaurantPreview } from "@/lib/use-restaurant-preview";

import { customerDesignPreview } from "@/data/static/customer-design-preview";
import { customerMenu } from "@/data/static/customer-menu";
import type { CustomerServiceId } from "@/data/static/customer-service";
import { customerServiceOptions, customerServiceSettings } from "@/data/static/customer-service";

import { CustomerActivityBadge, useCustomerIdentity } from "./customer-activity";
import { CustomerBottomBar } from "./customer-bottom-bar";
import styles from "./customer-service-screen.module.css";
import { CustomerStateScreen } from "./customer-state-screen";
import { CustomerTopBar } from "./customer-top-bar";

const fallbackIcons = {
  staff: IconBell,
  clean: IconSparkles,
  water: IconDroplet,
  plate: IconCircleDot,
  cutlery: IconToolsKitchen2,
  tissues: IconNote,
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
        <Fallback className="size-8 text-primary" stroke={1.5} />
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
      className={`relative cursor-pointer rounded-card border p-4 transition-[background-color,border-color] duration-200 ease-out active:border-primary has-focus-visible:ring-2 has-focus-visible:ring-ring has-focus-visible:ring-offset-2 has-focus-visible:ring-offset-background ${wide ? "col-span-2 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 @max-[17rem]:col-span-1 @max-[17rem]:gap-2" : "flex min-h-36 flex-col items-start gap-2"} ${selected ? "border-primary bg-secondary-container" : "border-border bg-card [@media(hover:hover)_and_(pointer:fine)]:hover:bg-muted"}`}
    >
      <ServiceIllustration
        option={option}
        className={wide ? "size-20 @max-[17rem]:size-16" : "size-16"}
      />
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
  const { draft, updateDraft } = useCustomerServiceDraft(restaurantSlug, initialRequest);
  const [presenting, setPresenting] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const formId = useId();
  const presentationTitle = useRef<HTMLHeadingElement>(null);
  const radioRefs = useRef<Partial<Record<CustomerServiceId, HTMLElement>>>({});
  const rules = useRestaurantPreview().adminSetupDrafts.rules.value;
  const requestsEnabled = restaurantSlug === "checkout-preview" || rules.serviceRequests;
  const { tableLabel } = useCustomerIdentity();
  function showRequest() {
    setPresenting(true);
  }
  function editRequest() {
    setPresenting(false);
  }
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { ready, visit, updateVisit } = useCustomerVisit(restaurantSlug);
  useActivityOpened(
    ready && visit.lastServiceRequest ? [`request:${visit.lastServiceRequest.id}`] : [],
    `customer-service:${restaurantSlug}:${visit.lastServiceRequest?.id ?? "form"}`,
  );
  const selectedOption =
    customerServiceOptions.find((option) => option.id === draft.selected) ??
    customerServiceOptions[0];

  async function sendRequest() {
    if (!selectedOption || isSubmitting) return;
    setIsSubmitting(true);
    setError("");
    try {
      const request = await customerVisitAdapter.sendServiceRequest({
        restaurantSlug,
        optionId: selectedOption.id,
        label: selectedOption.label,
        message: draft.message,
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
                updateDraft({ message: "" });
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
        description={
          request.completed
            ? "Your table team has completed this request."
            : "Your table team has been notified. You can keep browsing while they make their way over."
        }
        icon={<IconCheck className="size-9" />}
        statusLabel={request.completed ? "Request completed" : "Request sent"}
        title={
          request.completed ? `${request.label} · Completed` : `${request.label} is on the way`
        }
        tone="success"
      >
        <Text variant="label">{request.label}</Text>
        <CustomerActivityBadge group="service" interactive />
        <Description size="caption" className="mt-1">
          {tableLabel}
          {request.message ? ` · “${request.message}”` : ""}
        </Description>
      </CustomerStateScreen>
    );
  }

  return (
    <div className="min-h-dvh bg-muted/45">
      <CustomerAppShell
        className={styles.shell}
        header={
          <CustomerTopBar
            cartSource="service"
            restaurantName={customerMenu.restaurant.name}
            restaurantSlug={restaurantSlug}
            tableLabel={tableLabel}
            subtitle="Table service"
          />
        }
        bottomNavigationExpanded
        bottomNavigation={
          <CustomerBottomBar
            restaurantSlug={restaurantSlug}
            activeItem="service"
            action={
              <div className="mx-auto max-w-xl sm:px-6">
                <Button
                  className="h-auto min-h-(--height-xl) w-full flex-wrap py-4 whitespace-normal"
                  size="xl"
                  type="button"
                  onClick={
                    customerDesignPreview
                      ? () => void sendRequest()
                      : presenting
                        ? editRequest
                        : showRequest
                  }
                  disabled={!requestsEnabled}
                  isLoading={isSubmitting}
                  loadingText="Sending request"
                  variant={presenting ? "outline" : "default"}
                  aria-describedby={presenting ? undefined : "service-availability"}
                >
                  {presenting ? <IconArrowLeft aria-hidden="true" /> : null}
                  {customerDesignPreview
                    ? "Send request"
                    : presenting
                      ? "Change request"
                      : "Show request to staff"}
                  {!presenting ? <IconArrowRight aria-hidden="true" /> : null}
                </Button>
              </div>
            }
          />
        }
      >
        <div className="mx-auto max-w-xl px-5 pt-6 pb-8 sm:px-6">
          {!requestsEnabled && (
            <Notice tone="info" title="Please speak with the table team">
              Online service requests are disabled for this restaurant.
            </Notice>
          )}
          {rules.message && <p className="mb-4 text-body text-muted-foreground">{rules.message}</p>}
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
                <IconArrowRight aria-hidden="true" />
              </Button>
            </section>
          ) : (
            <form
              id={formId}
              onSubmit={(event) => {
                event.preventDefault();
                if (customerDesignPreview) void sendRequest();
                else showRequest();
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
                <IconInfoCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                <span>
                  {customerDesignPreview
                    ? "Design preview · No real request will be sent."
                    : "Online requests aren’t available yet. Choose what you need and show it to our team."}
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
            <IconReceipt aria-hidden="true" className="size-4" />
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
        <p className="sr-only" role="status" aria-live="polite">
          {announcement}
        </p>
        <p className="mt-3 text-center text-caption text-muted-foreground">
          {selectedOption?.label} · {tableLabel}
        </p>
      </CustomerAppShell>
    </div>
  );
}

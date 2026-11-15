"use client";

import { useId, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";

import { useActivityOpened } from "@workspace/ui/behavior/activity";
import { TextareaField } from "@workspace/ui/behavior/textarea-field";
import {
  Alert as NativeM3Alert,
  AlertDescription as NativeM3AlertDescription,
  AlertTitle as NativeM3AlertTitle,
} from "@workspace/ui/components/m3e/alert";
import { Button } from "@workspace/ui/components/m3e/button";
import {
  Card as NativeM3Card,
  CardContent as NativeM3CardContent,
} from "@workspace/ui/components/m3e/card";
// @icons auto_awesome note notifications radio_button_checked restaurant water_drop
import { Icon } from "@workspace/ui/components/m3e/icon";
import { RadioGroup, RadioGroupItem } from "@workspace/ui/components/m3e/radio-group";

import { useCustomerVisit } from "@/lib/customer-cart";
import { useCustomerServiceDraft } from "@/lib/customer-service";
import { customerVisitAdapter } from "@/lib/customer-visit-adapter";
import { useRestaurantPreview } from "@/lib/use-restaurant-preview";

import { CustomerAppShell } from "@/components/layout/app-shell";

import { customerDesignPreview } from "@/data/static/customer-design-preview";
import { customerMenu } from "@/data/static/customer-menu";
import {
  type CustomerServiceId,
  customerServiceOptions,
  customerServiceSettings,
} from "@/data/static/customer-service";

import { CustomerActivityBadge, useCustomerIdentity } from "./customer-activity";
import { CustomerBottomBar } from "./customer-bottom-bar";
import { CustomerStateScreen } from "./customer-state-screen";
import { CustomerTopBar } from "./customer-top-bar";

const fallbackIcons = {
  staff: "notifications",
  clean: "auto_awesome",
  water: "water_drop",
  plate: "radio_button_checked",
  cutlery: "restaurant",
  tissues: "note",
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
  const fallbackIconName = fallbackIcons[option.id];
  return (
    <span
      aria-hidden="true"
      className={`relative inline-grid shrink-0 place-items-center ${className}`}
    >
      {failed ? (
        <Icon name={fallbackIconName} className="size-8 text-primary" />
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
      data-selected={selected || undefined}
      className={`relative cursor-pointer rounded-md border p-4 transition-[background-color,border-color] duration-200 ease-out active:border-primary has-focus-visible:ring-2 has-focus-visible:ring-ring has-focus-visible:ring-offset-2 has-focus-visible:ring-offset-background ${wide ? "col-span-2 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 @max-[17rem]:col-span-1 @max-[17rem]:gap-2" : "flex min-h-36 flex-col items-start gap-2"} ${selected ? "border-primary bg-secondary-container" : "border-border bg-card [@media(hover:hover)_and_(pointer:fine)]:hover:bg-muted"}`}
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
          className="block text-label-large font-semibold wrap-anywhere"
        >
          {option.label}
        </span>
        <span
          id={`${idPrefix}-${option.id}-description`}
          className="mt-1 block text-body-small wrap-anywhere text-muted-foreground"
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
      ></RadioGroupItem>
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
              variant={"outline"}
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
        icon={<Icon name="check" className="size-9" />}
        statusLabel={request.completed ? "Request completed" : "Request sent"}
        title={
          request.completed ? `${request.label} · Completed` : `${request.label} is on the way`
        }
        tone="success"
      >
        <p className={"text-label-large"}>{request.label}</p>
        <CustomerActivityBadge group="service" interactive></CustomerActivityBadge>
        <p className={"text-body-small"}>
          {tableLabel}
          {request.message ? ` · “${request.message}”` : ""}
        </p>
      </CustomerStateScreen>
    );
  }

  return (
    <div className="min-h-dvh bg-muted/45">
      <CustomerAppShell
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
                  type="button"
                  onClick={
                    customerDesignPreview
                      ? () => void sendRequest()
                      : presenting
                        ? editRequest
                        : showRequest
                  }
                  aria-describedby={presenting ? undefined : "service-availability"}
                  variant={presenting ? "outline" : "default"}
                  disabled={!requestsEnabled || isSubmitting}
                  aria-busy={isSubmitting}
                >
                  {isSubmitting ? (
                    "Sending request"
                  ) : (
                    <>
                      {presenting ? <Icon name="arrow_back" aria-hidden="true" /> : null}
                      {customerDesignPreview
                        ? "Send request"
                        : presenting
                          ? "Change request"
                          : "Show request to staff"}
                      {!presenting ? <Icon name="arrow_forward" aria-hidden="true" /> : null}
                    </>
                  )}
                </Button>
              </div>
            }
          />
        }
      >
        <div className="mx-auto max-w-xl px-5 pt-6 pb-8 sm:px-6">
          {!requestsEnabled && (
            <NativeM3Alert variant={"info"} role={"status"}>
              <NativeM3AlertTitle>{"Please speak with the table team"}</NativeM3AlertTitle>
              <NativeM3AlertDescription>
                Online service requests are disabled for this restaurant.
              </NativeM3AlertDescription>
            </NativeM3Alert>
          )}
          {rules.message && (
            <p className="mb-4 text-body-medium text-muted-foreground">{rules.message}</p>
          )}
          {presenting ? (
            <section aria-labelledby="service-presentation-title">
              <h1
                ref={presentationTitle}
                tabIndex={-1}
                id="service-presentation-title"
                className="text-headline-small font-bold outline-none"
              >
                Ready to show our team
              </h1>
              <p className={"text-body-medium"}>This request has not been sent online.</p>
              <NativeM3Card variant={"outlined"}>
                <NativeM3CardContent>
                  <p className={"text-title-large"}>{tableLabel}</p>
                  <ServiceIllustration
                    key={selectedOption.id}
                    option={selectedOption}
                    className="mx-auto mt-4 size-36"
                  />
                  <h2 className={"text-headline-small"}>{selectedOption.label}</h2>
                  {draft.message.trim() ? (
                    <p className="mt-5 border-t border-border pt-5 text-left text-body-medium wrap-anywhere whitespace-pre-wrap">
                      {draft.message.trim()}
                    </p>
                  ) : null}
                </NativeM3CardContent>
              </NativeM3Card>
              <p className="mt-5 text-body-medium text-muted-foreground">
                Show this screen to a member of staff so they can help with your request.
              </p>
              <Button
                nativeButton={false}
                role="link"
                render={<Link href={`/r/${restaurantSlug}`} />}
                variant={"ghost"}
              >
                Back to the menu
                <Icon name="arrow_forward" aria-hidden="true" />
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
              <h1 id="service-title" className={"text-headline-small"}>
                Make yourself comfortable.
              </h1>
              <p className={"text-body-medium"}>A little help, or something for your table?</p>
              <p
                id="service-availability"
                className="mt-5 flex items-start gap-2 text-body-small text-muted-foreground"
              >
                <Icon name="info" aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                <span>
                  {customerDesignPreview
                    ? "Design preview · No real request will be sent."
                    : "Online requests aren’t available yet. Choose what you need and show it to our team."}
                </span>
              </p>

              <fieldset className="@container mt-6 min-w-0">
                <legend className="sr-only">Choose a service request</legend>
                <RadioGroup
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

              <NativeM3Card variant={"outlined"}>
                <NativeM3CardContent>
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
                  ></TextareaField>
                </NativeM3CardContent>
              </NativeM3Card>
            </form>
          )}
        </div>
        <NativeM3Card variant={"outlined"}>
          <NativeM3CardContent>
            <div className="min-w-0">
              <p className={"text-label-large"}>Ready to leave?</p>
              <p id="service-description" className={"text-body-small"}>
                Review accepted orders before requesting the bill.
              </p>
            </div>
            <Button
              nativeButton={false}
              role="link"
              render={<Link href={`/r/${restaurantSlug}/bill`} />}
              variant={"outline"}
            >
              <Icon name="receipt_long" aria-hidden="true" className="size-4" />
              View bill
            </Button>
          </NativeM3CardContent>
        </NativeM3Card>
        {error ? (
          <NativeM3Alert id="service-error" variant={"destructive"} role={"alert"}>
            <NativeM3AlertTitle>{"Request not sent"}</NativeM3AlertTitle>
            <NativeM3AlertDescription>{error}</NativeM3AlertDescription>
          </NativeM3Alert>
        ) : null}
        <p className="sr-only" role="status" aria-live="polite">
          {announcement}
        </p>
        <p className="mt-3 text-center text-body-small text-muted-foreground">
          {selectedOption?.label} · {tableLabel}
        </p>
      </CustomerAppShell>
    </div>
  );
}

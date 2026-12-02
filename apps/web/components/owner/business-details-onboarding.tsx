"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";

import { useHaptics } from "@workspace/ui/behavior/haptics";
import { Button } from "@workspace/ui/components/m3e/button";
import { Checkbox } from "@workspace/ui/components/m3e/checkbox";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@workspace/ui/components/m3e/combobox";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { InputGroupAddon } from "@workspace/ui/components/m3e/input-group";
import { Label } from "@workspace/ui/components/m3e/label";
import { IconTooltip } from "@workspace/ui/components/m3e/tooltip";
import { Typography } from "@workspace/ui/components/m3e/typography";

import {
  readBusinessDetailsDraft,
  readManualSetupDraft,
  setupReadiness,
  writeBusinessDetailsDraft,
} from "@/lib/manual-setup-preview";
import {
  type OnboardingBusinessDetails,
  type OnboardingDetailsStep,
  validateOnboardingBusinessDetails,
} from "@/lib/onboarding-business-details";

import { AuthField, fieldDescription } from "@/components/auth/auth-field";
import { authSnackbar, AuthValidationSummary } from "@/components/auth/auth-snackbar";
import { PageContainer } from "@/components/layout/page-container";

import { businessTypes } from "@/data/static/business-locales";
import { businessTypeIcons } from "@/data/static/onboarding-business-details";

import { OwnerOnboardingShell } from "./owner-onboarding-shell";
import { OwnerField } from "./owner-setup-fields";
import { SignupLocationFields } from "./signup-location-fields";

const subscribe = () => () => {};

const businessTypeOptions = businessTypes.map((type) => type.value);
const businessTypeLabels = Object.fromEntries(
  businessTypes.map((type) => [type.value, type.label]),
);

// @icons restaurant local_cafe storefront local_shipping bakery_dining local_bar takeout_dining store
function BusinessTypeCombobox({
  value,
  onChange,
  error,
}: {
  value: string;
  onChange: (value: string) => void;
  error?: string;
}) {
  const { feedback } = useHaptics();
  return (
    <AuthField id="details-businessType" label="Business type" error={error}>
      <Combobox
        name="businessType"
        required
        items={businessTypeOptions}
        itemToStringLabel={(option) => businessTypeLabels[option] ?? option}
        value={value || null}
        onOpenChange={(_, details) => {
          if (details.reason === "trigger-press") feedback("selection");
        }}
        onValueChange={(next) => {
          if ((next ?? "") === value) return;
          onChange(next ?? "");
          feedback("selection");
        }}
      >
        <ComboboxInput
          id="details-businessType"
          placeholder="Choose a business type"
          required
          showClear
          aria-invalid={!!error}
          aria-describedby={fieldDescription("details-businessType", error)}
        >
          <InputGroupAddon align="inline-start">
            <Icon name={businessTypeIcons[value] ?? "storefront"} fill={false} aria-hidden="true" />
          </InputGroupAddon>
        </ComboboxInput>
        <ComboboxContent>
          <ComboboxEmpty>No business types found.</ComboboxEmpty>
          <ComboboxList>
            {(option: string) => (
              <ComboboxItem key={option} value={option}>
                <Icon
                  name={businessTypeIcons[option] ?? "storefront"}
                  fill={false}
                  aria-hidden="true"
                />
                {businessTypeLabels[option]}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </AuthField>
  );
}

function BusinessDetailsForm({
  initial,
  initialStep,
}: {
  initial: OnboardingBusinessDetails;
  initialStep: OnboardingDetailsStep;
}) {
  const [value, setValue] = useState(initial);
  const [savedSetup] = useState(() => readManualSetupDraft().value);
  const currencyLocked = savedSetup.menu.length > 0;
  const [step, setStep] = useState<OnboardingDetailsStep>(initialStep);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submission, setSubmission] = useState(0);
  const [contactNotice, setContactNotice] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const router = useRouter();
  const { feedback } = useHaptics();
  const [storageWarned, setStorageWarned] = useState(false);
  const completedSteps = ["restaurant", "contact"].filter(
    (entry) =>
      !Object.keys(validateOnboardingBusinessDetails(value, entry as OnboardingDetailsStep)).length,
  );
  const readiness = setupReadiness(savedSetup, value);
  completedSteps.push(
    ...Object.entries(readiness.valid)
      .filter(([, valid]) => valid)
      .map(([entry]) => entry),
  );
  if (savedSetup.onboardingCompleted) completedSteps.push("review");
  function updateDetails(next: OnboardingBusinessDetails) {
    setValue(next);
    if (!writeBusinessDetailsDraft(next) && !storageWarned) {
      setStorageWarned(true);
      authSnackbar(
        "Your details are kept in this tab, but could not be saved. Keep this tab open.",
        "warning",
      );
    }
  }
  function change<K extends keyof OnboardingBusinessDetails>(
    key: K,
    next: OnboardingBusinessDetails[K],
  ) {
    updateDetails({ ...value, [key]: next });
    setErrors((current) => {
      const nextErrors = { ...current };
      delete nextErrors[key];
      return nextErrors;
    });
  }
  function clearContactErrors(index?: number) {
    setErrors((current) =>
      Object.fromEntries(
        Object.entries(current).filter(([key]) =>
          index === undefined
            ? !/^(contactLabel|additionalPhone)\d+$/.test(key)
            : key !== `contactLabel${index}` && key !== `additionalPhone${index}`,
        ),
      ),
    );
  }
  function save() {
    if (writeBusinessDetailsDraft(value)) return true;
    authSnackbar(
      "Your details are kept in this tab, but could not be saved. Keep this tab open.",
      "warning",
    );
    feedback("error");
    return false;
  }
  function openStep(next: OnboardingDetailsStep) {
    save();
    setStep(next);
    setErrors({});
    feedback("selection");
    router.push(`/onboarding?step=${next}`, { scroll: false });
  }
  function finish() {
    const next = validateOnboardingBusinessDetails(value, step === "restaurant" ? step : undefined);
    setErrors(next);
    setSubmission((current) => current + 1);
    if (Object.keys(next).length) {
      if (Object.keys(validateOnboardingBusinessDetails(value, "restaurant")).length)
        setStep("restaurant");
      return;
    }
    if (step === "restaurant") {
      openStep("contact");
      return;
    }
    save();
    feedback("tap");
    router.push("/onboarding?step=menu");
  }
  const field = (
    key: "name" | "phone" | "address" | "whatsapp" | "email",
    label: string,
    props: Partial<React.ComponentProps<typeof OwnerField>> = {},
  ) => (
    <OwnerField
      id={`details-${key}`}
      label={label}
      value={value[key]}
      error={errors[key]}
      onChange={(event) => change(key, event.target.value)}
      leftIcon={
        key === "whatsapp" ? (
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
            focusable="false"
          >
            <path d="M20.52 3.449A11.896 11.896 0 0 0 12.04 0C5.46 0 .106 5.354.103 11.934c0 2.104.55 4.158 1.595 5.969L0 24l6.244-1.638a11.94 11.94 0 0 0 5.792 1.475h.005c6.577 0 11.932-5.354 11.935-11.934a11.86 11.86 0 0 0-3.456-8.454ZM12.04 21.82h-.004a9.91 9.91 0 0 1-5.064-1.386l-.363-.216-3.75.984 1-3.648-.237-.374a9.884 9.884 0 0 1-1.516-5.245c.002-5.47 4.454-9.92 9.928-9.92a9.86 9.86 0 0 1 7.02 2.91 9.861 9.861 0 0 1 2.907 7.022c-.003 5.473-4.455 9.923-9.921 9.923Zm5.446-7.431c-.298-.15-1.765-.871-2.039-.971-.273-.1-.472-.149-.67.15-.2.298-.771.97-.945 1.169-.174.199-.348.224-.646.074-.298-.149-1.26-.464-2.4-1.48-.887-.79-1.486-1.766-1.66-2.065-.174-.299-.019-.46.13-.609.134-.133.298-.348.447-.522.15-.174.2-.298.299-.497.1-.199.05-.373-.025-.522-.075-.15-.672-1.618-.92-2.215-.242-.581-.487-.502-.67-.511l-.572-.01c-.2 0-.523.074-.796.373s-1.044 1.02-1.044 2.488 1.069 2.886 1.218 3.085c.15.199 2.104 3.213 5.097 4.505.712.307 1.268.49 1.701.627.715.227 1.366.195 1.88.118.573-.086 1.765-.721 2.014-1.418.248-.697.248-1.294.174-1.418-.075-.125-.274-.2-.572-.349Z" />
          </svg>
        ) : (
          <Icon
            name={
              key === "email"
                ? "mail"
                : key === "name"
                  ? "storefront"
                  : key === "address"
                    ? "location_on"
                    : "call"
            }
            fill={false}
          />
        )
      }
      {...props}
    />
  );
  return (
    <OwnerOnboardingShell
      step={step}
      restaurantName={value.name}
      completedSteps={completedSteps}
      onStepChange={(next) => {
        if (next === "restaurant" || next === "contact") openStep(next);
        else {
          save();
          feedback("selection");
          router.push(`/onboarding?step=${next}`);
        }
      }}
      headingRef={heading}
      formId="restaurant-onboarding-form"
      onSaveExit={() => {
        if (save()) {
          feedback("tap");
          router.push("/");
        }
      }}
      onBack={step === "contact" ? () => openStep("restaurant") : undefined}
    >
      <form
        id="restaurant-onboarding-form"
        className="space-y-7"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          finish();
        }}
      >
        <AuthValidationSummary errors={errors} prefix="details" submission={submission} />
        {step === "restaurant" ? (
          <>
            <SignupLocationFields
              prefix="details"
              country={value.country}
              currency={value.currency}
              currencyLocked={currencyLocked}
              errors={errors}
              onChange={(locale) => {
                updateDetails({ ...value, ...locale });
                setErrors((current) => {
                  const next = { ...current };
                  delete next.country;
                  delete next.currency;
                  return next;
                });
              }}
            />
            {field("name", "Restaurant name", {
              required: true,
              maxLength: 80,
              autoComplete: "organization",
              placeholder: "The Green Table",
            })}
            <BusinessTypeCombobox
              error={errors.businessType}
              value={value.businessType}
              onChange={(next) => change("businessType", next)}
            />

            {field("address", "Address", {
              required: true,
              multiline: true,
              maxLength: 240,
              autoComplete: "street-address",
              placeholder: "12 Market Road, Ahmedabad 380001",
              hint: "For a food truck or stall, use your usual service location.",
            })}
          </>
        ) : (
          <>
            {field("email", "Restaurant email (optional)", {
              type: "email",
              maxLength: 120,
              autoComplete: "email",
              autoCapitalize: "none",
              spellCheck: false,
              placeholder: "hello@example.com",
            })}
            <div className="space-y-4">
              {field("phone", "Restaurant phone", {
                required: true,
                type: "tel",
                maxLength: 40,
                autoComplete: "tel",
                placeholder: "+91 98765 43210",
              })}
              <div className="flex items-start gap-3 py-1">
                <Checkbox
                  id="details-primaryIsWhatsapp"
                  checked={value.primaryIsWhatsapp}
                  onCheckedChange={(checked) => {
                    change("primaryIsWhatsapp", checked);
                    setErrors((current) => {
                      const next = { ...current };
                      delete next.whatsapp;
                      return next;
                    });
                    feedback("selection");
                  }}
                />
                <Label htmlFor="details-primaryIsWhatsapp">
                  This phone number is also on WhatsApp
                </Label>
              </div>
              {!value.primaryIsWhatsapp &&
                field("whatsapp", "WhatsApp number (optional)", {
                  type: "tel",
                  maxLength: 40,
                  placeholder: "+91 98765 43210",
                })}
            </div>
            <section className="space-y-5" aria-labelledby="contact-options-title">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <Typography as="h2" variant="S2" id="contact-options-title">
                    Other phone numbers
                  </Typography>
                  <Typography variant="Caption" tone="muted" id="contact-limit">
                    Up to 2 extra numbers.
                  </Typography>
                </div>
                <Button
                  id="add-contact"
                  type="button"
                  variant="outlined"
                  disabled={value.additionalPhones.length >= 2}
                  aria-describedby="contact-limit"
                  onClick={() => {
                    if (value.additionalPhones.length >= 2) return;
                    const index = value.additionalPhones.length;
                    change("additionalPhones", [
                      ...value.additionalPhones,
                      { id: crypto.randomUUID(), label: "", phone: "" },
                    ]);
                    feedback("selection");
                    setContactNotice("");
                    requestAnimationFrame(() =>
                      document.getElementById(`details-contactLabel${index}`)?.focus(),
                    );
                  }}
                >
                  Add number
                </Button>
              </div>
              <Typography role="status" className="sr-only">
                {contactNotice}
              </Typography>
              <div className="space-y-6">
                {value.additionalPhones.map((contact, i) => (
                  <div
                    key={contact.id}
                    role="group"
                    aria-label={`Contact ${i + 1}`}
                    className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_auto]"
                  >
                    <div className="col-start-1 row-start-1">
                      <OwnerField
                        id={`details-contactLabel${i}`}
                        label="Contact name"
                        placeholder="Alex Morgan"
                        leftIcon={<Icon name="person" fill={false} />}
                        value={contact.label}
                        maxLength={50}
                        error={errors[`contactLabel${i}`]}
                        onChange={(event) => {
                          change(
                            "additionalPhones",
                            value.additionalPhones.map((entry) =>
                              entry.id === contact.id
                                ? { ...entry, label: event.target.value }
                                : entry,
                            ),
                          );
                          clearContactErrors(i);
                        }}
                      />
                    </div>
                    <div className="col-start-1 row-start-2 sm:col-start-2 sm:row-start-1">
                      <OwnerField
                        id={`details-additionalPhone${i}`}
                        label="Phone number"
                        type="tel"
                        leftIcon={<Icon name="call" fill={false} />}
                        placeholder="+91 98765 43210"
                        value={contact.phone}
                        maxLength={40}
                        error={errors[`additionalPhone${i}`]}
                        onChange={(event) => {
                          change(
                            "additionalPhones",
                            value.additionalPhones.map((entry) =>
                              entry.id === contact.id
                                ? { ...entry, phone: event.target.value }
                                : entry,
                            ),
                          );
                          clearContactErrors(i);
                        }}
                      />
                    </div>
                    <div className="col-start-2 row-span-2 row-start-1 pt-7 sm:col-start-3">
                      <IconTooltip
                        icon="delete"
                        label="Delete contact"
                        render={
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-md"
                            aria-label={`Delete contact ${i + 1}${contact.label ? `: ${contact.label}` : ""}`}
                            onClick={() => {
                              change(
                                "additionalPhones",
                                value.additionalPhones.filter((entry) => entry.id !== contact.id),
                              );
                              clearContactErrors();
                              setContactNotice(`Contact ${i + 1} deleted.`);
                              feedback("selection");
                              requestAnimationFrame(() => {
                                const remaining = value.additionalPhones.length - 1;
                                document
                                  .getElementById(
                                    remaining >= 2 ? "details-contactLabel0" : "add-contact",
                                  )
                                  ?.focus();
                              });
                            }}
                          >
                            <Icon
                              name="delete"
                              fill={false}
                              className="text-error"
                              aria-hidden="true"
                            />
                          </Button>
                        }
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}
      </form>
    </OwnerOnboardingShell>
  );
}

export function BusinessDetailsOnboarding({
  initialStep = "restaurant",
}: {
  initialStep?: OnboardingDetailsStep;
}) {
  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  if (!hydrated)
    return (
      <PageContainer as="main" size="md" className="py-10" role="status">
        Loading business details…
      </PageContainer>
    );
  return (
    <BusinessDetailsForm
      key={initialStep}
      initial={readBusinessDetailsDraft()}
      initialStep={initialStep}
    />
  );
}

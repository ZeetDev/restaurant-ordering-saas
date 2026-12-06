"use client";

import { useEffectEvent, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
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
import { useM3Theme } from "@workspace/ui/components/m3e/m3-theme-provider";
import { IconTooltip } from "@workspace/ui/components/m3e/tooltip";
import { Typography } from "@workspace/ui/components/m3e/typography";

import { localDemoMode } from "@/lib/deployment-mode";
import { flushLocalWorkspace } from "@/lib/local-workspace-client";
import {
  readBusinessDetailsDraft,
  readManualSetupDraft,
  setupReadiness,
  writeBusinessDetailsDraft,
} from "@/lib/manual-setup-preview";
import {
  hasRequiredBrandingLogos,
  type OnboardingBusinessDetails,
  type OnboardingDetailsStep,
  type OnboardingProfileStep,
  type RestaurantBranding,
  validateOnboardingBusinessDetails,
} from "@/lib/onboarding-business-details";

import { AuthField, fieldDescription } from "@/components/auth/auth-field";
import { authSnackbar, AuthValidationSummary } from "@/components/auth/auth-snackbar";
import { RestaurantPhoneField } from "@/components/auth/restaurant-phone-field";
import { PageContainer } from "@/components/layout/page-container";

import { businessTypes } from "@/data/static/business-locales";
import { businessTypeIcons } from "@/data/static/onboarding-business-details";

import { OnboardingAddress } from "./onboarding-address";
import { OwnerOnboardingShell } from "./owner-onboarding-shell";
import { OwnerField } from "./owner-setup-fields";
import { RestaurantBrandingFields } from "./restaurant-branding-fields";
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
  initialStep: OnboardingProfileStep;
}) {
  const [value, setValue] = useState(initial);
  const latest = useRef(initial);
  const [savedSetup] = useState(() => readManualSetupDraft().value);
  const currencyLocked = savedSetup.menu.length > 0;
  const [step, setStep] = useState<OnboardingProfileStep>(() => {
    if (initialStep === "branding") {
      if (Object.keys(validateOnboardingBusinessDetails(initial, "restaurant")).length)
        return "restaurant";
      if (Object.keys(validateOnboardingBusinessDetails(initial, "contact")).length)
        return "contact";
    }
    return initialStep;
  });
  const [brandingBusy, setBrandingBusy] = useState(false);
  const submittingBranding = useRef(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submission, setSubmission] = useState(0);
  const [contactNotice, setContactNotice] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const router = useRouter();
  const { feedback } = useHaptics();
  const { theme, setSeedColor } = useM3Theme();
  const [storageWarned, setStorageWarned] = useState(false);
  const completedSteps = ["restaurant", "contact"].filter(
    (entry) =>
      !Object.keys(validateOnboardingBusinessDetails(value, entry as OnboardingDetailsStep)).length,
  );
  const branding: RestaurantBranding = value.branding ?? {
    fullLogo: null,
    iconLogo: null,
    color: theme.source.primary.toUpperCase(),
    reviewed: false,
  };
  const brandColor = step === "branding" ? value.branding?.color : undefined;
  const applyBrandColor = useEffectEvent((color: string) => {
    if (theme.source.primary.toUpperCase() !== color) setSeedColor(color, { variant: "tonalSpot" });
  });
  useLayoutEffect(() => {
    if (brandColor) applyBrandColor(brandColor);
  }, [brandColor]);

  const logosReady = hasRequiredBrandingLogos(branding);
  if (branding.reviewed && logosReady) completedSteps.push("branding");
  const readiness = setupReadiness(savedSetup, value);
  completedSteps.push(
    ...Object.entries(logosReady ? readiness.valid : {})
      .filter(([, valid]) => valid)
      .map(([entry]) => entry),
  );
  function updateDetails(next: OnboardingBusinessDetails) {
    latest.current = next;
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
    updateDetails({ ...latest.current, [key]: next });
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
    if (writeBusinessDetailsDraft(latest.current)) return true;
    authSnackbar(
      "Your details are kept in this tab, but could not be saved. Keep this tab open.",
      "warning",
    );
    feedback("error");
    return false;
  }
  function openStep(next: OnboardingProfileStep) {
    save();
    setStep(next);
    setErrors({});
    feedback("selection");
    router.push(`/onboarding?step=${next}`, { scroll: false });
  }
  async function finish() {
    if (brandingBusy || submittingBranding.current || (step === "branding" && !logosReady)) return;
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
    if (step === "contact") {
      openStep("branding");
      return;
    }
    feedback("tap");
    const nextDetails = { ...latest.current, branding: { ...branding, reviewed: true } };
    updateDetails(nextDetails);
    if (localDemoMode) {
      submittingBranding.current = true;
      setBrandingBusy(true);
      const saved = await flushLocalWorkspace();
      submittingBranding.current = false;
      setBrandingBusy(false);
      if (!saved) return;
    }
    router.push("/onboarding?step=menu");
  }
  const field = (
    key: "name" | "email",
    label: string,
    props: Partial<React.ComponentProps<typeof OwnerField>> = {},
  ) => (
    <OwnerField
      id={`details-${key}`}
      label={label}
      value={value[key]}
      error={errors[key]}
      onChange={(event) => change(key, event.target.value)}
      leftIcon={<Icon name={key === "email" ? "mail" : "storefront"} />}
      {...props}
    />
  );
  return (
    <OwnerOnboardingShell
      step={step}
      restaurantName={value.name}
      completedSteps={completedSteps}
      onStepChange={(next) => {
        if (next === "restaurant" || next === "contact" || next === "branding") openStep(next);
        else {
          save();
          feedback("selection");
          router.push(`/onboarding?step=${next}`);
        }
      }}
      headingRef={heading}
      formId="restaurant-onboarding-form"
      busy={brandingBusy}
      continueDisabled={step === "branding" && !logosReady}
      onSaveExit={
        step === "branding"
          ? undefined
          : async () => {
              if (save() && (!localDemoMode || (await flushLocalWorkspace()))) {
                feedback("tap");
                router.push("/");
              }
            }
      }
      onBack={
        step === "restaurant"
          ? undefined
          : () => openStep(step === "branding" ? "contact" : "restaurant")
      }
    >
      <form
        id="restaurant-onboarding-form"
        className="space-y-7"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void finish();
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

            <OnboardingAddress
              country={value.country}
              address={value.address}
              error={errors.address}
              onChange={(address) => change("address", address)}
            />
          </>
        ) : step === "branding" ? (
          <RestaurantBrandingFields
            value={branding}
            restaurantName={value.name}
            busy={brandingBusy}
            onBusyChange={setBrandingBusy}
            onChange={(branding) => change("branding", branding)}
          />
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
              <RestaurantPhoneField
                id="details-phone"
                label="Restaurant phone"
                required
                country={value.country}
                value={value.phone}
                error={errors.phone}
                onChange={(phone) => change("phone", phone)}
              />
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
              {!value.primaryIsWhatsapp && (
                <RestaurantPhoneField
                  id="details-whatsapp"
                  label="WhatsApp number (optional)"
                  country={value.country}
                  value={value.whatsapp}
                  error={errors.whatsapp}
                  onChange={(phone) => change("whatsapp", phone)}
                />
              )}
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
                      <RestaurantPhoneField
                        id={`details-additionalPhone${i}`}
                        label="Phone number"
                        country={value.country}
                        value={contact.phone}
                        error={errors[`additionalPhone${i}`]}
                        onChange={(phone) => {
                          change(
                            "additionalPhones",
                            value.additionalPhones.map((entry) =>
                              entry.id === contact.id ? { ...entry, phone } : entry,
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
  initialStep?: OnboardingProfileStep;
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

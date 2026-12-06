"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { useHaptics } from "@workspace/ui/behavior/haptics";
import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Typography } from "@workspace/ui/components/m3e/typography";

import { validateBusinessLocale } from "@/lib/business-money";
import { localDemoMode } from "@/lib/deployment-mode";
import { flushLocalWorkspace } from "@/lib/local-workspace-client";
import {
  completeManualOnboarding,
  hasSetupMenuDraft,
  manualOnboardingDestination,
  type ManualSetup,
  minSetupMenuItems,
  previewBill,
  readBusinessDetailsDraft,
  readManualSetupDraft,
  type SetupLocation,
  setupLocation,
  setupMenuRequirements,
  setupReadiness,
  setupSignature,
  setupStepErrors,
  setupTablesNeeded,
  tableSetupTestPath,
  writeManualSetupDraft,
} from "@/lib/manual-setup-preview";
import {
  hasRequiredBrandingLogos,
  type OnboardingBusinessDetails,
  validateOnboardingBusinessDetails,
} from "@/lib/onboarding-business-details";

import { authSnackbar, AuthValidationSummary } from "@/components/auth/auth-snackbar";
import { PageContainer } from "@/components/layout/page-container";

import {
  type ManualSetupStep,
  manualSetupSteps,
  walkthroughStages,
} from "@/data/static/manual-setup";

import { BusinessMoneyValue } from "./business-money-value";
import { ManualGuestServices } from "./manual-guest-services";
import { ManualMenuSetup, ManualTablesSetup } from "./manual-setup-inventory";
import {
  ManualBillingSettings,
  ManualServiceSettings,
  ManualTeamSettings,
} from "./manual-setup-settings";
import { OwnerOnboardingShell } from "./owner-onboarding-shell";

const subscribe = () => () => {};
const pathFor = (step: SetupLocation | "restaurant" | "contact" | "branding") =>
  `/onboarding?step=${step}`;
const tableStepIndex = manualSetupSteps.findIndex((entry) => entry.id === "tables");
const isAfterTables = (step: string) =>
  manualSetupSteps.findIndex((entry) => entry.id === step) > tableStepIndex;

function TestWalkthrough({
  tableId,
  value,
  details,
  complete,
  open,
}: {
  value: ManualSetup;
  details: OnboardingBusinessDetails;
  tableId?: string;
  complete: () => boolean;
  open: (step: SetupLocation) => void;
}) {
  const [stage, setStage] = useState(0);
  const [done, setDone] = useState(false);
  const [itemId, setItemId] = useState("");
  const { feedback } = useHaptics();
  const available = value.menu.filter((item) => item.details.available && item.details.visible);
  const item = available.find((entry) => entry.id === itemId) ?? available[0];
  const readiness = setupReadiness(value, details);
  const selectedTable =
    value.tables.find((table) => table.id === tableId) ?? (tableId ? undefined : value.tables[0]);
  if (value.tableService && tableId && !selectedTable)
    return (
      <div className="space-y-5">
        <Typography as="h2" variant="S1">
          This table is no longer in your setup
        </Typography>
        <Typography variant="B2" tone="muted">
          Choose an existing table and open its QR preview again.
        </Typography>
        <Button onClick={() => open("tables")}>Review tables</Button>
      </div>
    );
  const missing = (["menu", "tables", "billing"] as const).filter((step) => !readiness.valid[step]);
  if (missing.length || !item)
    return (
      <div className="space-y-5 rounded-3xl bg-surface-container-low p-6">
        <Typography as="h2" variant="S1">
          Give your test order a starting point
        </Typography>
        <Typography variant="B2" tone="muted">
          Save at least {minSetupMenuItems} menu items with one available to order, confirm your
          table or counter setup, and choose billing settings before trying the walkthrough.
        </Typography>
        <div className="flex flex-wrap gap-3">
          {missing.map((step) => (
            <Button key={step} variant="tonal" onClick={() => open(step)}>
              Set up {step === "billing" ? "billing" : step}
            </Button>
          ))}
        </div>
      </div>
    );
  const current = walkthroughStages[stage]!;
  const bill = previewBill(item.price, details.currency, value.billing);
  return (
    <div className="space-y-7">
      <Typography
        variant="B2"
        className="rounded-2xl bg-tertiary-container p-5 text-on-tertiary-container"
      >
        Test mode · No real order, service request or payment is created.
      </Typography>
      <ol
        aria-label="Test order progress"
        className="flex flex-wrap gap-x-5 gap-y-3 text-label-medium text-on-surface-variant"
      >
        {walkthroughStages.map((entry, index) => (
          <li
            key={entry.title}
            aria-current={!done && index === stage ? "step" : undefined}
            className={!done && index === stage ? "text-primary" : undefined}
          >
            {entry.title}
            {index < stage || done ? " · checked" : ""}
          </li>
        ))}
      </ol>
      <section
        className="space-y-5 rounded-3xl bg-surface-container-low p-6 sm:p-8"
        aria-labelledby="test-title"
      >
        <Typography as="h2" variant="H2" id="test-title">
          {done ? "Your walkthrough is complete" : current.title}
        </Typography>
        <Typography tone="muted">
          {done
            ? "You’ve followed an order from the guest’s menu to the cashier. Your restaurant is still in preview."
            : current.description}
        </Typography>
        {!done && (
          <>
            <Typography variant="S3" tone="muted">
              {details.name} ·{" "}
              {value.tableService ? `Table ${selectedTable?.number}` : "Counter service"}
            </Typography>
            {stage === 0 && (
              <div className="space-y-3">
                <Typography variant="B2">Choose an item to test</Typography>
                <div className="flex flex-wrap gap-3">
                  {available.map((entry) => (
                    <Button
                      key={entry.id}
                      variant={entry.id === item.id ? "tonal" : "outlined"}
                      aria-pressed={entry.id === item.id}
                      onClick={() => {
                        setItemId(entry.id);
                        feedback("selection");
                      }}
                    >
                      {entry.name}
                    </Button>
                  ))}
                </div>
              </div>
            )}
            <div className="flex flex-wrap justify-between gap-4 border-y border-outline-variant py-5">
              <Typography variant="S2">1 × {item.name}</Typography>
              <BusinessMoneyValue amount={item.price} currency={details.currency} />
            </div>
            {stage === 2 && (
              <Typography variant="B2">Test ticket · Accepted → Preparing → Ready</Typography>
            )}
            {stage === 3 && (
              <Typography variant="B2">Test handoff · Ready → Picked up → Served</Typography>
            )}
            {stage === 4 && (
              <dl className="space-y-4">
                {[
                  ["Menu subtotal", bill.subtotal],
                  [
                    value.billing.taxMode === "included"
                      ? "Tax (included)"
                      : value.billing.taxName || "Tax",
                    bill.tax,
                  ],
                  ["Service charge", bill.charge],
                  ["Bill total", bill.total],
                ].map(([label, amount]) => (
                  <div key={label} className="flex justify-between gap-4">
                    <Typography as="dt" variant="B2">
                      {label}
                    </Typography>
                    <Typography as="dd" variant="B2">
                      <BusinessMoneyValue amount={amount as number} currency={details.currency} />
                    </Typography>
                  </div>
                ))}
              </dl>
            )}
          </>
        )}
        <div className="flex flex-wrap justify-between gap-3">
          {stage > 0 && !done && (
            <Button
              variant="text"
              onClick={() => {
                setStage((previous) => previous - 1);
                feedback("selection");
              }}
            >
              Previous
            </Button>
          )}
          <Button
            onClick={() => {
              feedback("tap");
              if (done) {
                setStage(0);
                setDone(false);
              } else if (stage < walkthroughStages.length - 1) setStage((previous) => previous + 1);
              else if (complete()) setDone(true);
            }}
          >
            {done ? "Try another test" : current.action}
          </Button>
        </div>
      </section>
    </div>
  );
}

function ManualSetupForm({
  requestedStep,
  requestedTable,
}: {
  requestedStep: string;
  requestedTable?: string;
}) {
  const [restored] = useState(readManualSetupDraft);
  const [value, setValue] = useState(restored.value);
  const [details] = useState(readBusinessDetailsDraft);
  const brandingRequired =
    !restored.value.onboardingCompleted && !hasRequiredBrandingLogos(details.branding);
  const tableTest = requestedStep === "test" && !!requestedTable;
  const requestedLocation = setupLocation(requestedStep || restored.value.step);
  const redirectToMenu =
    requestedLocation !== "menu" &&
    requestedLocation !== "setup" &&
    !setupMenuRequirements(restored.value).met;
  const redirectToTables =
    !restored.value.onboardingCompleted &&
    !tableTest &&
    isAfterTables(requestedLocation) &&
    setupTablesNeeded(restored.value) > 0;
  const requiredStep = redirectToMenu ? "menu" : redirectToTables ? "tables" : undefined;
  const [step, setStep] = useState<SetupLocation>(
    requiredStep ?? (requestedLocation === "setup" ? "menu" : requestedLocation),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submission, setSubmission] = useState(0);
  const [finishing, setFinishing] = useState(false);
  const [storageIssue] = useState(restored.issue);
  const heading = useRef<HTMLHeadingElement>(null);
  const router = useRouter();
  const { feedback } = useHaptics();
  const readiness = setupReadiness(value, details);
  const menuBlocked = step === "menu" && !setupMenuRequirements(value).met;
  const tablesBlocked = step === "tables" && setupTablesNeeded(value) > 0;
  const currency = !Object.keys(validateBusinessLocale(details.country, details.currency)).length
    ? details.currency
    : "";
  const warned = useRef(false);
  useEffect(() => {
    if (tableTest || brandingRequired) return;
    if (!writeManualSetupDraft({ ...value, step })) {
      if (!warned.current) {
        warned.current = true;
        authSnackbar(
          "Keep this tab open to retain your setup. Browser storage is unavailable.",
          "warning",
        );
      }
    }
  }, [value, step, tableTest, brandingRequired]);
  useEffect(() => {
    if (brandingRequired) {
      router.replace(manualOnboardingDestination(restored.value, details), { scroll: false });
      return;
    }
    const destination =
      requiredStep ??
      ((requestedStep === "test" || requestedStep === "review") && !tableTest ? "team" : null);
    if (destination) router.replace(pathFor(destination), { scroll: false });
  }, [brandingRequired, details, requestedStep, requiredStep, restored.value, router, tableTest]);
  const update = (change: (value: ManualSetup) => ManualSetup) => {
    setValue(change);
    setErrors({});
  };
  function persistSetup(snapshot: ManualSetup, publishTeam = false) {
    if (writeManualSetupDraft(snapshot, { keepInMemoryOnFailure: false, publishTeam })) return true;
    authSnackbar("Couldn’t save your setup. Keep this tab open and try again.", "warning");
    feedback("error");
    return false;
  }
  function open(next: SetupLocation, snapshot = value) {
    if (step === next || menuBlocked || (tablesBlocked && isAfterTables(next))) return;
    // Commit before navigation, including in the storage-blocked, tab-only fallback.
    writeManualSetupDraft({ ...snapshot, step: next });
    setStep(next);
    setErrors({});
    feedback("selection");
    router.push(pathFor(next), { scroll: false });
  }
  function continueSetup() {
    if (menuBlocked || tablesBlocked || finishing) return;
    const nextErrors = setupStepErrors(step as ManualSetupStep, value, currency);
    if (step === "menu" && hasSetupMenuDraft(value))
      nextErrors.menuDraft =
        "Save or discard your item draft before continuing. Save & exit keeps the draft.";
    setErrors(nextErrors);
    setSubmission((previous) => previous + 1);
    if (Object.keys(nextErrors).length) return;
    feedback("tap");
    const index = manualSetupSteps.findIndex((task) => task.id === step);
    const next = manualSetupSteps[index + 1]?.id;
    const saved = {
      ...value,
      reviewed: [...new Set([...value.reviewed, step as ManualSetupStep])],
      step: next ?? step,
    };
    if (!next) {
      finishOnboarding(saved);
      return;
    }
    setValue(saved);
    writeManualSetupDraft(saved);
    open(next, saved);
  }
  async function finishOnboarding(snapshot: ManualSetup) {
    const result = completeManualOnboarding(snapshot, details);
    if (!result.ok) {
      authSnackbar("Complete the remaining setup tasks before opening your panel.", "warning");
      router.push(result.destination);
      return;
    }
    if (!persistSetup(result.value, true)) return;
    if (localDemoMode) {
      setFinishing(true);
      const saved = await flushLocalWorkspace();
      setFinishing(false);
      if (!saved) return;
    }
    setValue(result.value);
    feedback("success");
    router.push(result.destination);
  }
  const sectionProps = { value, update, errors };
  function back() {
    const index = manualSetupSteps.findIndex((entry) => entry.id === step);
    writeManualSetupDraft({ ...value, step });
    if (index === 0) {
      feedback("selection");
      router.push(pathFor("branding"));
    } else open(manualSetupSteps[index - 1]!.id);
  }
  if (brandingRequired)
    return (
      <PageContainer as="main" size="md" className="py-10" role="status">
        <Typography>Opening restaurant setup…</Typography>
      </PageContainer>
    );
  if (tableTest && !requiredStep)
    return (
      <PageContainer as="main" size="md" className="space-y-6 py-10">
        <Button
          variant="text"
          nativeButton={false}
          render={<Link href={pathFor("tables")} />}
          onClick={() => feedback("selection")}
        >
          <Icon name="arrow_back" />
          Back to tables
        </Button>
        <Typography as="h1" variant="H1">
          Table test order
        </Typography>
        <TestWalkthrough
          tableId={requestedTable}
          value={value}
          details={details}
          open={(next) => router.push(pathFor(next))}
          complete={() => {
            const tested = { ...value, testSignature: setupSignature(value, details) };
            if (!persistSetup(tested)) return false;
            setValue(tested);
            feedback("success");
            authSnackbar(
              "Test walkthrough complete. No live order or payment was created.",
              "success",
            );
            return true;
          }}
        />
      </PageContainer>
    );
  return (
    <OwnerOnboardingShell
      step={step as ManualSetupStep}
      headingRef={heading}
      restaurantName={details.name}
      showStepDescription={step !== "tables"}
      completedSteps={[
        ...(["restaurant", "contact"] as const).filter(
          (entry) => !Object.keys(validateOnboardingBusinessDetails(details, entry)).length,
        ),
        ...(details.branding?.reviewed && hasRequiredBrandingLogos(details.branding)
          ? ["branding"]
          : []),
        ...Object.entries(readiness.valid)
          .filter(
            ([entry, valid]) => valid && !menuBlocked && !(tablesBlocked && isAfterTables(entry)),
          )
          .map(([entry]) => entry),
      ]}
      onStepChange={(next) => {
        if (next === "restaurant" || next === "contact" || next === "branding") {
          writeManualSetupDraft({ ...value, step });
          feedback("selection");
          router.push(pathFor(next));
        } else open(next);
      }}
      onSaveExit={async () => {
        if (
          finishing ||
          !persistSetup({ ...value, step }) ||
          (localDemoMode && !(await flushLocalWorkspace()))
        )
          return;
        feedback("tap");
        router.push(value.onboardingCompleted ? "/admin" : "/");
      }}
      onBack={back}
      onContinue={continueSetup}
      continueLabel={
        finishing
          ? "Saving setup…"
          : step === "team"
            ? value.onboardingCompleted
              ? "Back to panel"
              : "Finish setup"
            : "Next"
      }
      continueDisabled={menuBlocked || tablesBlocked || finishing}
    >
      {storageIssue && (
        <Typography
          variant="B2"
          role="status"
          className="mt-6 rounded-2xl bg-tertiary-container p-5 text-on-tertiary-container"
        >
          {storageIssue}
        </Typography>
      )}
      {!readiness.basic && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-secondary-container p-5 text-on-secondary-container">
          <Typography variant="B2">
            Your restaurant and contact details still need attention.
          </Typography>
          <Button nativeButton={false} render={<Link href="/onboarding" />} variant="text">
            Edit details
          </Button>
        </div>
      )}
      <AuthValidationSummary
        errors={step === "menu" ? { menuDraft: errors.menuDraft } : errors}
        prefix="setup"
        submission={submission}
      />
      <div>
        {step === "menu" && (
          <>
            <ManualMenuSetup
              {...sectionProps}
              currency={currency}
              setErrors={setErrors}
              onValidation={() => setSubmission((previous) => previous + 1)}
              submission={submission}
            />
            {!currency && (
              <div className="mt-5">
                <Button nativeButton={false} render={<Link href="/onboarding" />}>
                  Choose country & currency
                </Button>
              </div>
            )}
          </>
        )}
        {step === "tables" && (
          <ManualTablesSetup
            {...sectionProps}
            setErrors={setErrors}
            submission={submission}
            onTestTable={(tableId) => {
              writeManualSetupDraft({ ...value, step });
              feedback("tap");
              router.push(tableSetupTestPath(tableId));
            }}
          />
        )}
        {step === "services" && <ManualGuestServices {...sectionProps} />}
        {step === "service" && (
          <ManualServiceSettings {...sectionProps} country={details.country} />
        )}
        {step === "billing" && <ManualBillingSettings {...sectionProps} currency={currency} />}
        {step === "team" && <ManualTeamSettings {...sectionProps} />}
      </div>
    </OwnerOnboardingShell>
  );
}

export function ManualSetupOnboarding({
  requestedStep = "",
  requestedTable,
}: {
  requestedStep?: string;
  requestedTable?: string;
}) {
  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  if (!hydrated)
    return (
      <PageContainer as="main" size="md" className="py-10" role="status">
        Loading your setup…
      </PageContainer>
    );
  return (
    <ManualSetupForm
      key={`${requestedStep || "saved"}:${requestedTable || ""}`}
      requestedStep={requestedStep}
      requestedTable={requestedTable}
    />
  );
}

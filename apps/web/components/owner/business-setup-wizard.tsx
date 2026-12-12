"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";

import { FormValidationSummary } from "@workspace/ui/behavior/form-validation-summary";
import { useHaptics } from "@workspace/ui/behavior/haptics";
import {
  Alert as NativeM3Alert,
  AlertDescription as NativeM3AlertDescription,
  AlertTitle as NativeM3AlertTitle,
} from "@workspace/ui/components/m3e/alert";
import { Badge } from "@workspace/ui/components/m3e/badge";
import { Button } from "@workspace/ui/components/m3e/button";
import { Carousel, CarouselContent, CarouselItem } from "@workspace/ui/components/m3e/carousel";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Item as NativeM3Item } from "@workspace/ui/components/m3e/item";
import { Typography } from "@workspace/ui/components/m3e/typography";

import {
  type BusinessMenuDraft,
  businessMenuDraftSchema,
  type BusinessMenuItem,
  type BusinessSetupCommand,
  type BusinessSetupSnapshot,
  changeMenuCategory,
  validateBusinessMenu,
  validateBusinessProfile,
  validateBusinessTables,
} from "@/lib/business-setup";

import { AdminConfirm } from "@/components/admin/admin-confirm";
import { PageContainer } from "@/components/layout/page-container";
import { ProductBrand } from "@/components/public/product-brand";

import { businessCountries, businessTypes } from "@/data/static/business-locales";
import { businessSetupSteps, emptyBusinessMenuDraft } from "@/data/static/business-setup";

import { BusinessMenuEditor } from "./business-menu-editor";
import { BusinessMoneyValue } from "./business-money-value";
import { BusinessProfileFields } from "./business-profile-fields";
import { BusinessTableEditor } from "./business-table-editor";
import { SetupValue } from "./owner-setup-fields";

type Props = {
  initial: BusinessSetupSnapshot;
  requestedStep: string;
  preview: boolean;
  storageIssue?: string;
  run: (command: BusinessSetupCommand, version: number) => Promise<BusinessSetupSnapshot>;
  reload: () => Promise<BusinessSetupSnapshot>;
};
function emptyMenu() {
  return businessMenuDraftSchema.parse(emptyBusinessMenuDraft);
}

export function BusinessSetupWizard({
  initial,
  requestedStep,
  preview,
  run,
  reload,
  storageIssue,
}: Props) {
  const router = useRouter();
  const [saved, setSaved] = useState(initial);
  const [profileStep, setProfileStep] = useState<"restaurant" | "contact">("restaurant");
  const { feedback } = useHaptics();
  const [profile, setProfile] = useState(initial.draft.profile ?? initial.profile);
  const [menuDraft, setMenuDraft] = useState(initial.draft.menuDraft ?? emptyMenu());
  const [rows, setRows] = useState(
    initial.draft.tableRows ??
      initial.tables.map((row) => ({
        ...row,
        number: String(row.number),
        seats: String(row.seats),
      })),
  );
  const [step, setStep] = useState<BusinessSetupSnapshot["step"]>(() =>
    Object.keys(validateBusinessProfile(initial.profile)).length ||
    (initial.draft.profile &&
      JSON.stringify(initial.draft.profile) !== JSON.stringify(initial.profile))
      ? "restaurant"
      : (businessSetupSteps.find((entry) => entry.id === requestedStep)?.id ?? initial.step),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submission, setSubmission] = useState(0);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const locked = useRef(false);
  const [imageBusy, setImageBusy] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<string | null>(initial.draft.menuEditingId ?? null);
  const [remove, setRemove] = useState<BusinessMenuItem | null>(null);
  const [reloadOpen, setReloadOpen] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const section = businessSetupSteps.find((entry) => entry.id === step)!;
  const index = businessSetupSteps.findIndex((entry) => entry.id === step);
  const disabled = busy || imageBusy;
  const hasItemDraft = !!(
    editing ||
    menuDraft.name.trim() ||
    menuDraft.price.trim() ||
    JSON.stringify(menuDraft.details) !== JSON.stringify(emptyBusinessMenuDraft.details)
  );
  const draft = () => ({ profile, menuDraft, menuEditingId: editing, tableRows: rows });
  function validate(next: Record<string, string>) {
    setErrors(next);
    setSubmission((value) => value + 1);
    return !Object.keys(next).length;
  }
  function showStep(next: BusinessSetupSnapshot["step"]) {
    setEditorOpen(false);
    setStep(next);
    setErrors({});
    setError("");
    setMessage("");
    router.replace(`/onboarding?step=${next}`, { scroll: false });
    requestAnimationFrame(() => {
      heading.current?.focus();
      heading.current?.scrollIntoView({ block: "start", behavior: "instant" });
    });
  }
  async function execute(command: BusinessSetupCommand): Promise<BusinessSetupSnapshot | null> {
    if (locked.current || imageBusy) return null;
    locked.current = true;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const next = await run(command, saved.version);
      setSaved(next);
      return next;
    } catch (cause) {
      const failure = cause as { message?: string; fieldErrors?: Record<string, string> };
      setError(
        failure.message ||
          "We couldn’t save. Your details are still here. Reconnect and try again.",
      );
      if (failure.fieldErrors) validate(failure.fieldErrors);
      return null;
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }
  async function navigate(next: BusinessSetupSnapshot["step"]) {
    if (disabled) return;
    if (step === "restaurant" && next !== "restaurant") {
      const profileErrors = validateBusinessProfile(profile);
      const restaurantErrors = Object.fromEntries(
        Object.entries(profileErrors).filter(
          ([key]) => !["phone", "email", "ownerName"].includes(key),
        ),
      );
      if (profileStep === "restaurant") {
        if (!validate(restaurantErrors)) return;
        setProfileStep("contact");
        feedback("selection");
        requestAnimationFrame(() => heading.current?.focus());
        return;
      }
      if (!validate(profileErrors)) {
        if (Object.keys(restaurantErrors).length) setProfileStep("restaurant");
        return;
      }
      const result = await execute({ type: "profile", profile });
      if (!result) return;
      feedback("success");
      setProfile(result.profile);
    } else if (step === "tables" && next === "review") {
      if (!validate(validateBusinessTables(rows))) return;
      if (!(await execute({ type: "tables", rows }))) return;
    } else {
      const result = await execute({ type: "progress", step: next, draft: draft() });
      if (!result) return;
    }
    showStep(next);
  }
  async function saveExit() {
    if (await execute({ type: "progress", step, draft: draft() })) router.push("/admin");
  }
  async function saveItem(itemDraft: BusinessMenuDraft) {
    if (!validate(validateBusinessMenu(itemDraft, profile.currency))) return;
    const result = await execute({
      type: "menuSave",
      id: editing ?? crypto.randomUUID(),
      draft: itemDraft,
    });
    if (result) {
      setEditorOpen(false);
      feedback("success");
      setEditing(null);
      setMenuDraft({ ...emptyMenu(), category: itemDraft.category });
      setErrors({});
      setMessage(
        `Menu item saved. ${result.menu.length} ${result.menu.length === 1 ? "item" : "items"} in your menu.`,
      );
    }
  }
  function openItemEditor() {
    setErrors({});
    setError("");
    setEditorOpen(true);
    feedback("tap");
  }
  function editItem(item: BusinessMenuItem) {
    if (editing === item.id) {
      openItemEditor();
      return;
    }
    if (hasItemDraft) {
      setError("Save or discard your item draft before editing another item.");
      return;
    }
    setEditing(item.id);
    setMenuDraft({
      name: item.name,
      category: item.category,
      price: String(item.price),
      details: structuredClone(item.details),
    });
    openItemEditor();
  }
  const footer = (
    <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6">
      <Button
        type="button"
        disabled={disabled}
        onClick={() => {
          if (step === "restaurant" && profileStep === "contact") {
            setProfileStep("restaurant");
            setErrors({});
            feedback("selection");
            requestAnimationFrame(() => heading.current?.focus());
          } else void navigate(businessSetupSteps[Math.max(0, index - 1)]!.id);
        }}
        variant={"ghost"}
      >
        <Icon name="arrow_back" aria-hidden="true" />
        Back
      </Button>
      <div className="flex flex-wrap gap-3">
        {step === "menu" && (
          <>
            <Button
              type="button"
              disabled={disabled}
              onClick={() => void navigate("tables")}
              variant={"ghost"}
            >
              Set up later
            </Button>
            <Button
              type="button"
              disabled={disabled}
              onClick={() => {
                if (hasItemDraft) {
                  setError(
                    "Save the item you’re editing before continuing, or choose Set up later to keep it as a draft.",
                  );
                  return;
                }
                void navigate("tables");
              }}
            >
              Continue to tables
              <Icon name="arrow_forward" aria-hidden="true" />
            </Button>
          </>
        )}
        {step === "tables" && (
          <Button
            type="button"
            onClick={async () => {
              if (!validate(validateBusinessTables(rows))) return;
              if (await execute({ type: "tables", rows })) showStep("review");
            }}
            disabled={disabled || busy}
            aria-busy={busy}
          >
            {busy ? (
              "Saving tables"
            ) : (
              <>
                {rows.length ? "Save tables & review" : "Continue without tables"}
                <Icon name="arrow_forward" aria-hidden="true" />
              </>
            )}
          </Button>
        )}
        {step === "restaurant" && (
          <Button
            type="submit"
            form="business-profile-form"
            disabled={disabled || busy}
            aria-busy={busy}
          >
            {busy ? (
              "Saving details"
            ) : (
              <>
                {profileStep === "restaurant"
                  ? "Continue to contact info"
                  : "Save & build your menu"}
                <Icon name="arrow_forward" aria-hidden="true" />
              </>
            )}
          </Button>
        )}
        {step === "review" && (
          <Button
            type="button"
            onClick={async () => {
              if (await execute({ type: "complete" })) router.push("/admin");
            }}
            disabled={disabled || busy}
            aria-busy={busy}
          >
            {busy ? (
              "Opening workspace"
            ) : (
              <>
                Open my workspace
                <Icon name="arrow_forward" aria-hidden="true" />
              </>
            )}
          </Button>
        )}
      </div>
    </div>
  );
  const actionError = error && (
    <NativeM3Alert variant="destructive" role="alert">
      <NativeM3AlertDescription>
        {error}
        <Button
          type="button"
          disabled={disabled}
          onClick={() => setReloadOpen(true)}
          variant="outline"
        >
          Review latest saved setup
        </Button>
      </NativeM3AlertDescription>
    </NativeM3Alert>
  );
  const validation = (
    <FormValidationSummary errors={errors} prefix="setup" submission={submission} />
  );
  const showingItemEditor = step === "menu" && editorOpen;
  return (
    <div className="min-h-dvh bg-background">
      <Typography
        as="a"
        variant="S3"
        tone="default"
        href="#setup-content"
        className="sr-only fixed top-3 left-3 z-50 rounded-full bg-primary px-5 py-3 text-primary-foreground focus:not-sr-only"
      >
        Skip to setup
      </Typography>
      <header className="border-b border-border bg-card">
        <PageContainer className="flex flex-wrap items-center justify-between gap-3 py-5">
          <ProductBrand />
          <div className="flex items-center gap-3">
            {preview && <Badge variant={"outline"}>Design preview</Badge>}
            <Button
              type="button"
              onClick={() => void saveExit()}
              variant={"ghost"}
              disabled={disabled || busy}
              aria-busy={busy}
            >
              {busy ? "Saving" : <>Save & exit</>}
            </Button>
          </div>
        </PageContainer>
      </header>
      <PageContainer className="grid gap-8 py-6 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-12 lg:py-10">
        <aside className="min-w-0">
          <nav aria-label="Account and business setup">
            <div className="pb-3 lg:hidden">
              <Carousel opts={{ align: "start", dragFree: true }}>
                <CarouselContent className="-ml-2">
                  <CarouselItem className="basis-auto pl-2">
                    <div className="flex min-h-12 items-center gap-3 px-4 text-label-large text-muted-foreground">
                      <span className="flex size-7 items-center justify-center rounded-full bg-secondary-container text-primary">
                        <Icon name="check" aria-hidden="true" className="size-4" />
                      </span>
                      <Typography as="span" variant="S3" tone="muted">
                        Account<span className="sr-only"> complete</span>
                      </Typography>
                    </div>
                  </CarouselItem>
                  {businessSetupSteps.map((entry, i) => (
                    <CarouselItem key={entry.id} className="basis-auto pl-2">
                      <NativeM3Item
                        render={
                          <button
                            type="button"
                            disabled={disabled}
                            aria-current={entry.id === step ? "step" : undefined}
                            onClick={() => void navigate(entry.id)}
                          />
                        }
                      >
                        <Typography
                          as="span"
                          variant="Caption"
                          className={`flex size-7 shrink-0 items-center justify-center rounded-full ${entry.id === step ? "bg-primary text-primary-foreground" : "border border-border"}`}
                        >
                          {i + 2}
                        </Typography>
                        {entry.label}
                      </NativeM3Item>
                    </CarouselItem>
                  ))}
                </CarouselContent>
              </Carousel>
            </div>
            <ol className="hidden gap-2 lg:grid">
              <li className="flex min-h-12 items-center gap-3 px-4 text-label-large text-muted-foreground">
                <span className="flex size-7 items-center justify-center rounded-full bg-secondary-container text-primary">
                  <Icon name="check" aria-hidden="true" className="size-4" />
                </span>
                <Typography as="span" variant="S3" tone="muted">
                  Account<span className="sr-only"> complete</span>
                </Typography>
              </li>
              {businessSetupSteps.map((entry, i) => (
                <li key={entry.id}>
                  <NativeM3Item
                    render={
                      <button
                        type="button"
                        disabled={disabled}
                        aria-current={entry.id === step ? "step" : undefined}
                        onClick={() => void navigate(entry.id)}
                      />
                    }
                  >
                    <Typography
                      as="span"
                      variant="Caption"
                      className={`flex size-7 shrink-0 items-center justify-center rounded-full ${entry.id === step ? "bg-primary text-primary-foreground" : "border border-border"}`}
                    >
                      {i + 2}
                    </Typography>
                    {entry.label}
                  </NativeM3Item>
                </li>
              ))}
            </ol>
          </nav>
          <div className="mt-8 hidden border-t border-border pt-6 lg:block">
            <Typography variant="S3" className="font-semibold wrap-anywhere">
              {profile.name || "Your food business"}
            </Typography>
            <Typography variant="Caption" tone="muted" className="mt-2">
              {preview ? "Saved in this browser." : "Saved to your business account."}
            </Typography>
          </div>
        </aside>
        <main id="setup-content" tabIndex={-1} className="min-w-0 pb-[env(safe-area-inset-bottom)]">
          <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-2xl">
              <Typography
                as="h1"
                variant="H1"
                ref={heading}
                tabIndex={-1}
                className="scroll-mt-6 text-balance outline-none"
              >
                {section.title}
              </Typography>
              <Typography tone="muted" className="mt-3">
                {section.description}
              </Typography>
            </div>
            <Typography as="span" variant="Caption" tone="muted">
              Step <SetupValue value={index + 2} /> of 5
            </Typography>
          </div>
          {storageIssue && (
            <NativeM3Alert variant={"tertiary"} role={"status"}>
              <NativeM3AlertDescription>{storageIssue}</NativeM3AlertDescription>
            </NativeM3Alert>
          )}
          {!showingItemEditor && actionError}
          {!showingItemEditor && validation}
          {message && (
            <Typography
              variant="B2"
              role="status"
              className="mb-5 flex items-center gap-2 text-on-secondary-container"
            >
              <Icon name="check" aria-hidden="true" className="size-5" />
              {message}
            </Typography>
          )}
          {step === "restaurant" && (
            <form
              id="business-profile-form"
              noValidate
              onSubmit={async (event) => {
                event.preventDefault();
                feedback("tap");
                await navigate("menu");
              }}
            >
              <fieldset disabled={disabled} className="min-w-0">
                <ol
                  aria-label="Restaurant setup progress"
                  className="mb-6 flex flex-wrap gap-x-6 gap-y-3"
                >
                  <Typography
                    as="li"
                    variant="S3"
                    tone="muted"
                    aria-current={profileStep === "restaurant" ? "step" : undefined}
                  >
                    1 · Restaurant info
                  </Typography>
                  <Typography
                    as="li"
                    variant="S3"
                    tone="muted"
                    aria-current={profileStep === "contact" ? "step" : undefined}
                  >
                    2 · Contact info
                  </Typography>
                </ol>
                <BusinessProfileFields
                  section={profileStep}
                  value={profile}
                  onChange={(next) => {
                    setProfile(next);
                    setErrors({});
                  }}
                  errors={errors}
                  currencyLocked={saved.menu.length > 0}
                />
              </fieldset>
            </form>
          )}
          {step === "menu" && (
            <>
              <BusinessMenuEditor
                open={editorOpen}
                onClose={() => {
                  setEditorOpen(false);
                  setErrors({});
                  setError("");
                }}
                draft={menuDraft}
                onChange={(next) => {
                  setMenuDraft(next);
                  setErrors({});
                }}
                currency={profile.currency}
                errors={errors}
                disabled={disabled}
                editing={!!editing}
                saving={busy}
                validation={
                  <>
                    {actionError}
                    {validation}
                  </>
                }
                onCancel={
                  hasItemDraft
                    ? () => {
                        setEditing(null);
                        setMenuDraft(emptyMenu());
                        setErrors({});
                        setError("");
                        setEditorOpen(false);
                        feedback("tap");
                      }
                    : undefined
                }
                onSave={(draft) => void saveItem(draft)}
                onBusyChange={setImageBusy}
                categories={[
                  ...new Set([
                    ...(saved.menuCategoryOrder ?? []),
                    ...saved.menu.flatMap((item) => [
                      item.category,
                      ...(item.details.categories ?? []),
                    ]),
                  ]),
                ]}
                onCategoryChange={async (change) => {
                  const result = await execute({ type: "menuCategories", change });
                  if (!result) return false;
                  setMenuDraft((current) => changeMenuCategory(current, change));
                  return true;
                }}
              />
              <section
                className="min-w-0 rounded-md border border-border bg-card p-5 sm:p-6"
                aria-labelledby="saved-menu-title"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <Typography as="h2" variant="S1" id="saved-menu-title">
                    Your menu{" "}
                    <span className="ml-2 text-muted-foreground">
                      <SetupValue value={saved.menu.length} />
                    </span>
                  </Typography>
                  <Button aria-haspopup="dialog" disabled={disabled} onClick={openItemEditor}>
                    <Icon name="add" aria-hidden="true" />
                    {hasItemDraft ? "Resume item draft" : "Create item"}
                  </Button>
                </div>
                {!saved.menu.length ? (
                  <Typography variant="B2" tone="muted" className="mt-4">
                    Your first item will appear here. Start with a bestseller or an everyday
                    favourite.
                  </Typography>
                ) : (
                  <ul className="mt-4 divide-y divide-border">
                    {saved.menu
                      .slice()
                      .reverse()
                      .map((item) => (
                        <li key={item.id} className="min-w-0 py-5 first:pt-0">
                          <div className="flex items-start gap-3">
                            {item.details.image && (
                              <Image
                                src={item.details.image}
                                alt={item.name}
                                width={64}
                                height={64}
                                unoptimized={item.details.image.startsWith("data:")}
                                className="size-16 rounded-md object-cover"
                              />
                            )}
                            <div className="min-w-0 flex-1">
                              <Typography as="h3" variant="S2" className="wrap-anywhere">
                                {item.name}
                              </Typography>
                              <Typography
                                variant="Caption"
                                tone="muted"
                                className="mt-1 wrap-anywhere"
                              >
                                {item.category}
                              </Typography>
                              <Typography variant="B2" className="mt-2 font-semibold">
                                <BusinessMoneyValue
                                  amount={item.price}
                                  currency={saved.profile.currency}
                                />
                              </Typography>
                            </div>
                          </div>
                          {item.details.optionGroups.length > 0 && (
                            <Typography variant="Caption" tone="muted" className="mt-3">
                              <SetupValue value={item.details.optionGroups.length} /> option groups
                            </Typography>
                          )}
                          <div className="mt-3 flex flex-wrap items-center gap-2">
                            <Badge
                              variant={((value: string) =>
                                value === "success" ||
                                value === "info" ||
                                value === "vegetarian" ||
                                value === "mild"
                                  ? "secondary"
                                  : value === "warning" || value === "medium"
                                    ? "tertiary"
                                    : value === "hot" || value === "nonVegetarian"
                                      ? "destructive"
                                      : value === "neutral"
                                        ? "outline"
                                        : "default")(
                                !item.details.visible
                                  ? "neutral"
                                  : item.details.available
                                    ? "success"
                                    : "warning",
                              )}
                            >
                              {!item.details.visible
                                ? "Hidden"
                                : item.details.available
                                  ? "Available"
                                  : "Sold out"}
                            </Badge>
                            <Button
                              type="button"
                              disabled={disabled}
                              onClick={() => editItem(item)}
                              aria-haspopup="dialog"
                              aria-label={`Edit ${item.name}`}
                              variant={"ghost"}
                            >
                              <Icon name="edit" aria-hidden="true" />
                              Edit
                            </Button>
                            <Button
                              type="button"
                              disabled={disabled}
                              onClick={() => setRemove(item)}
                              aria-label={`Remove ${item.name}`}
                              variant={"ghost"}
                            >
                              <Icon name="delete" aria-hidden="true" />
                              Remove
                            </Button>
                          </div>
                        </li>
                      ))}
                  </ul>
                )}
              </section>
            </>
          )}
          {step === "tables" && (
            <fieldset disabled={disabled} className="min-w-0">
              <BusinessTableEditor
                rows={rows}
                onChange={(next) => {
                  setRows(next);
                  setErrors({});
                }}
                errors={errors}
                disabled={disabled}
              />
            </fieldset>
          )}
          {step === "review" && (
            <div className="grid gap-8">
              <section className="border-y border-border py-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <Typography as="h2" variant="H2" className="wrap-anywhere">
                      {saved.profile.name}
                    </Typography>
                    <Typography variant="B2" tone="muted" className="mt-2">
                      {
                        businessTypes.find((type) => type.value === saved.profile.businessType)
                          ?.label
                      }{" "}
                      · {saved.profile.outlet}
                    </Typography>
                  </div>
                  <Button
                    type="button"
                    disabled={disabled}
                    onClick={() => void navigate("restaurant")}
                    variant={"outline"}
                  >
                    Edit business
                  </Button>
                </div>
                <dl className="mt-6 grid min-w-0 gap-5 sm:grid-cols-2">
                  {[
                    [
                      "Location",
                      businessCountries.find((country) => country.value === saved.profile.country)
                        ?.label,
                    ],
                    ["Menu currency", saved.profile.currency],
                    ["Owner", saved.profile.ownerName],
                    ["Phone", saved.profile.phone],
                    ["Email", saved.profile.email],
                    ["Address", saved.profile.address],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <Typography as="dt" variant="Caption" tone="muted">
                        {label}
                      </Typography>
                      <Typography as="dd" variant="B2" className="mt-1 wrap-anywhere">
                        {value}
                      </Typography>
                    </div>
                  ))}
                </dl>
              </section>
              <section>
                <div className="flex items-center justify-between gap-4">
                  <Typography as="h2" variant="S1">
                    Menu · <SetupValue value={saved.menu.length} /> items
                  </Typography>
                  <Button
                    type="button"
                    disabled={disabled}
                    onClick={() => void navigate("menu")}
                    variant={"ghost"}
                  >
                    Edit menu
                  </Button>
                </div>
                {!saved.menu.length ? (
                  <Typography variant="B2" tone="muted" className="mt-3">
                    Menu setup deferred. You can add items from your workspace.
                  </Typography>
                ) : (
                  <ul className="mt-3 divide-y divide-border">
                    {saved.menu.map((item) => (
                      <li
                        key={item.id}
                        className="flex flex-wrap justify-between gap-3 py-3 text-body-medium"
                      >
                        <Typography
                          as="span"
                          variant="B2"
                          className="min-w-0 flex-1 basis-40 wrap-anywhere"
                        >
                          {item.name}
                          <Typography
                            as="span"
                            variant="Caption"
                            tone="muted"
                            className="mt-1 block"
                          >
                            {item.category}
                          </Typography>
                        </Typography>
                        <BusinessMoneyValue amount={item.price} currency={saved.profile.currency} />
                      </li>
                    ))}
                  </ul>
                )}
              </section>
              <section>
                <div className="flex items-center justify-between gap-4">
                  <Typography as="h2" variant="S1">
                    Tables · <SetupValue value={saved.tables.length} />
                  </Typography>
                  <Button
                    type="button"
                    disabled={disabled}
                    onClick={() => void navigate("tables")}
                    variant={"ghost"}
                  >
                    Edit tables
                  </Button>
                </div>
                {!saved.tables.length ? (
                  <Typography variant="B2" tone="muted" className="mt-3">
                    No tables added. Suitable for counter service, or add them later.
                  </Typography>
                ) : (
                  <ul className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-3">
                    {saved.tables.map((table) => (
                      <li
                        key={table.id}
                        className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border py-3 text-body-medium"
                      >
                        <Typography as="span" variant="B2">
                          Table {table.number}
                        </Typography>
                        <Typography as="span" variant="B2" tone="muted">
                          {table.seats} seats
                        </Typography>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
              <NativeM3Alert variant={"info"} role={"status"}>
                <NativeM3AlertTitle>Before accepting orders</NativeM3AlertTitle>
                <NativeM3AlertDescription>
                  Your details, menu and tables are saved. Review team access in your workspace.
                  Guest services, ordering hours, billing and a test order are part of service
                  activation, which is still pending.
                </NativeM3AlertDescription>
              </NativeM3Alert>
            </div>
          )}
          {footer}
          <Typography variant="Caption" tone="muted" className="mt-6">
            {preview
              ? "Design preview. No real account, email, order or payment is created."
              : "Your business setup is saved to your account."}
          </Typography>
        </main>
      </PageContainer>
      <AdminConfirm
        open={!!remove}
        onOpenChange={(open) => {
          if (!open) setRemove(null);
        }}
        title="Remove this menu item?"
        description={`${remove?.name ?? "This item"} will be removed from your setup menu.`}
        action="Remove item"
        destructive
        onConfirm={() => {
          const item = remove;
          if (!item) return;
          setRemove(null);
          void execute({ type: "menuRemove", id: item.id }).then((result) => {
            if (result) {
              if (editing === item.id) {
                setEditing(null);
                setMenuDraft(emptyMenu());
              }
              setMessage("Menu item removed.");
            }
          });
        }}
      />
      <AdminConfirm
        open={reloadOpen}
        onOpenChange={setReloadOpen}
        title="Load the latest saved setup?"
        description="This replaces unfinished edits on this screen with your latest saved setup. Cancel to keep editing."
        action="Load saved setup"
        onConfirm={() => {
          setReloadOpen(false);
          void reload()
            .then((next) => {
              setSaved(next);
              setProfile(next.draft.profile ?? next.profile);
              setMenuDraft(next.draft.menuDraft ?? emptyMenu());
              setRows(
                next.draft.tableRows ??
                  next.tables.map((row) => ({
                    ...row,
                    number: String(row.number),
                    seats: String(row.seats),
                  })),
              );
              setEditing(next.draft.menuEditingId ?? null);
              setEditorOpen(false);
              setErrors({});
              setError("");
              if (
                next.draft.profile &&
                JSON.stringify(next.draft.profile) !== JSON.stringify(next.profile)
              )
                showStep("restaurant");
              setMessage("Latest saved setup loaded.");
            })
            .catch(() => setError("We couldn’t reconnect. Your current edits are still here."));
        }}
      />
    </div>
  );
}

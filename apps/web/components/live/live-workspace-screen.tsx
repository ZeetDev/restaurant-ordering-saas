"use client";

import {
  createContext,
  type ReactNode,
  useActionState,
  useContext,
  useState,
  useTransition,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { IconArrowRight, IconCheck, IconLock, IconTrash } from "@tabler/icons-react";
import { Button } from "@workspace/ui/components/button";
import { FormValidationSummary } from "@workspace/ui/components/form-validation-summary";
import { Input } from "@workspace/ui/components/input";
import { Notice } from "@workspace/ui/components/notice";
import { SlidingNumber } from "@workspace/ui/components/sliding-number";
import { Surface } from "@workspace/ui/components/surface";
import { TextareaField } from "@workspace/ui/components/textarea-field";
import { formatMoney } from "@workspace/ui/lib/currency";

import { signOutAction } from "@/lib/auth/actions";
import {
  addMenuItemAction,
  bootstrapWorkspaceAction,
  completeWorkspaceSetupAction,
  removeMenuItemAction,
  saveRestaurantProfileAction,
  saveRestaurantTablesAction,
  saveWorkspacePreferenceAction,
} from "@/lib/live/workspace-actions";
import type { LiveWorkspace } from "@/lib/live/workspace-model";

import { AuthActionError, AuthField, fieldDescription } from "@/components/auth/auth-field";
import { ProductBrand } from "@/components/public/product-brand";

type SaveResult = { ok: boolean; error?: string; fieldErrors?: Record<string, string> };
const SaveErrors = createContext<Record<string, string>>({});

function LiveSignOut() {
  const [state, action, pending] = useActionState(
    async () => (await signOutAction()) ?? { success: true, message: "" },
    { success: false, message: "" },
  );
  return (
    <form action={action}>
      <Button type="submit" variant="outline" isLoading={pending} loadingText="Signing out">
        Sign out
      </Button>
      {state.message && (
        <p role="alert" className="mt-2 text-body text-destructive">
          {state.message}
        </p>
      )}
    </form>
  );
}

export function LiveWorkspaceLoadError() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <main className="mx-auto grid max-w-2xl gap-5 p-5 sm:p-8">
      <ProductBrand />
      <Notice tone="error" title="We couldn’t load your restaurant">
        Your saved setup has not been changed. Check your connection and try again. If this
        continues, contact support.
      </Notice>
      <div className="flex flex-wrap gap-3">
        <Button
          isLoading={pending}
          loadingText="Trying again"
          onClick={() => startTransition(() => router.refresh())}
        >
          Try again
        </Button>
        <LiveSignOut />
      </div>
    </main>
  );
}

function SaveForm({
  action,
  children,
  submitLabel,
  className = "",
}: {
  action: (data: FormData) => Promise<SaveResult>;
  children?: ReactNode;
  submitLabel: string;
  className?: string;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submission, setSubmission] = useState(0);
  const [saved, setSaved] = useState(false);
  const router = useRouter();
  return (
    <form
      className={`grid min-w-0 gap-4 ${className}`}
      onSubmit={(event) => {
        event.preventDefault();
        if (pending) return;
        const data = new FormData(event.currentTarget);
        setError("");
        setFieldErrors({});
        setSubmission((value) => value + 1);
        setSaved(false);
        startTransition(async () => {
          try {
            const result = await action(data);
            if (!result.ok) {
              setFieldErrors(result.fieldErrors ?? {});
              if (!Object.keys(result.fieldErrors ?? {}).length)
                setError(result.error || "We couldn’t save. Your work is preserved; try again.");
              return;
            }
            setSaved(true);
            router.refresh();
          } catch {
            setError("We couldn’t connect. Your details are still here. Reconnect and try again.");
          }
        });
      }}
    >
      <FormValidationSummary errors={fieldErrors} prefix="live" submission={submission} />
      <SaveErrors value={fieldErrors}>
        <fieldset disabled={pending} className="grid min-w-0 gap-4">
          {children}
        </fieldset>
      </SaveErrors>
      <AuthActionError key={submission} message={error} />
      {saved && (
        <p role="status" className="flex items-center gap-2 text-body text-restaurant-success-ink">
          <IconCheck aria-hidden="true" className="size-4" />
          Saved to your restaurant workspace.
        </p>
      )}
      <Button
        type="submit"
        className="h-auto min-h-12 w-fit max-w-full py-3 whitespace-normal"
        isLoading={pending}
        loadingText="Saving"
      >
        {submitLabel}
      </Button>
    </form>
  );
}

function LiveField({
  label,
  name,
  ...props
}: React.ComponentProps<typeof Input> & { label: string; name: string }) {
  const error = useContext(SaveErrors)[name];
  return (
    <AuthField id={`live-${name}`} label={label} error={error}>
      <Input
        id={`live-${name}`}
        name={name}
        {...props}
        aria-invalid={!!error}
        aria-describedby={fieldDescription(`live-${name}`, error)}
      />
    </AuthField>
  );
}

function AddressField({ initial }: { initial: string }) {
  const [value, setValue] = useState(initial);
  const error = useContext(SaveErrors).address;
  return (
    <div>
      <TextareaField
        id="live-address"
        label="Restaurant address"
        name="address"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        required
        maxLength={240}
        autoComplete="street-address"
        aria-invalid={!!error}
        aria-describedby={error ? "live-address-error" : undefined}
      />
      {error && (
        <p id="live-address-error" className="mt-2 text-caption text-restaurant-error-ink">
          {error}
        </p>
      )}
    </div>
  );
}

function Count({ value }: { value: number }) {
  return (
    <>
      <span aria-hidden="true">
        <SlidingNumber value={value} />
      </span>
      <span className="sr-only">{value}</span>
    </>
  );
}

export function LiveWorkspaceScreen({
  workspace,
  menuRequestId,
  section = "overview",
}: {
  workspace: LiveWorkspace | null;
  menuRequestId: string;
  section?: string;
}) {
  const owner = workspace?.member.role === "owner";
  const profile = workspace?.restaurant;
  return (
    <div className="min-h-dvh bg-background">
      <a
        href="#live-workspace"
        className="sr-only fixed top-3 left-3 z-50 rounded-control bg-primary px-5 py-3 text-primary-foreground focus:not-sr-only"
      >
        Skip to workspace
      </a>
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 p-5 sm:px-8">
          <ProductBrand />
          <LiveSignOut />
        </div>
      </header>
      <main id="live-workspace" className="mx-auto max-w-6xl space-y-8 p-5 sm:px-8 sm:py-10">
        {!workspace ? (
          <div className="max-w-xl space-y-6">
            <h1 className="text-display font-bold">Welcome to your restaurant workspace</h1>
            <p className="text-body text-muted-foreground">
              Start with a private workspace for your own menu, tables and team. Your setup is saved
              to your account so you can return from another device.
            </p>
            <SaveForm
              action={bootstrapWorkspaceAction}
              submitLabel="Create my restaurant workspace"
            />
          </div>
        ) : (
          <>
            <div>
              <h1 className="text-display font-bold wrap-anywhere">
                {profile?.name || "Set up your restaurant"}
              </h1>
              <p className="mt-3 text-body wrap-anywhere text-muted-foreground">
                {workspace.member.name} · {workspace.member.role} ·{" "}
                {profile?.outlet || "Your outlet"}
              </p>
            </div>
            <nav
              aria-label="Restaurant workspace"
              className="flex flex-wrap gap-2 border-b border-border pb-4"
            >
              {[
                { id: "overview", label: "Overview" },
                { id: "restaurant", label: "Restaurant" },
                { id: "menu", label: "Menu" },
                { id: "tables", label: "Tables" },
                { id: "team", label: "Team" },
                { id: "preferences", label: "Workspace" },
              ]
                .filter((entry) => owner || ["overview", "preferences"].includes(entry.id))
                .map((entry) => (
                  <Button
                    key={entry.id}
                    variant={entry.id === section ? "secondary" : "ghost"}
                    nativeButton={false}
                    render={
                      <Link
                        href={`/workspace?section=${entry.id}`}
                        aria-current={entry.id === section ? "page" : undefined}
                      />
                    }
                  >
                    {entry.label}
                  </Button>
                ))}
            </nav>
            <Notice
              tone="warning"
              icon={<IconLock aria-hidden="true" className="size-5" />}
              title="Setup available · Restaurant service not activated"
            >
              Your setup is saved securely to your restaurant account. Customer ordering, staff
              invitations and payment collection are not enabled yet. Complete service and payment
              verification before inviting guests to place orders.
            </Notice>
            {section === "overview" && (
              <div className="grid min-w-0 gap-8 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
                <section>
                  <h2 className="text-title font-bold">Prepare for your first service</h2>
                  <ul className="mt-5 divide-y divide-border">
                    {[
                      {
                        label: "Restaurant details",
                        detail: profile?.name || "Add your name, address and contact information",
                        href: "restaurant",
                      },
                      {
                        label: "Your menu",
                        detail: (
                          <>
                            <Count value={workspace.menu.length} /> items saved
                          </>
                        ),
                        href: "menu",
                      },
                      {
                        label: "Tables",
                        detail: (
                          <>
                            <Count value={workspace.tables.length} /> tables saved
                          </>
                        ),
                        href: "tables",
                      },
                      {
                        label: "Workspace preference",
                        detail:
                          workspace.member.workspaceView === "combined"
                            ? "Combined service"
                            : "Dedicated panels",
                        href: "preferences",
                      },
                    ]
                      .filter((entry) => owner || entry.href === "preferences")
                      .map((entry) => (
                        <li key={entry.href}>
                          <Link
                            className="flex min-h-20 flex-wrap items-center justify-between gap-3 rounded-inset py-5 outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            href={`/workspace?section=${entry.href}`}
                          >
                            <span>
                              <span className="block text-label font-semibold">{entry.label}</span>
                              <span className="mt-2 block text-body text-muted-foreground">
                                {entry.detail}
                              </span>
                            </span>
                            <IconArrowRight aria-hidden="true" className="size-5" />
                          </Link>
                        </li>
                      ))}
                  </ul>
                </section>
                <Surface variant="flat">
                  <h2 className="text-heading font-bold">Service activation</h2>
                  <p className="mt-3 text-body text-muted-foreground">
                    Before service starts, ordering must be connected to this restaurant and online
                    UPI must be verified with the payment provider.
                  </p>
                  <p className="mt-3 text-body text-muted-foreground">
                    Marking setup complete does not activate ordering or collect a payment.
                  </p>
                  {owner && (
                    <SaveForm
                      className="mt-5"
                      action={completeWorkspaceSetupAction}
                      submitLabel={
                        profile?.setupCompletedAt ? "Recheck saved setup" : "Mark setup complete"
                      }
                    >
                      <input type="hidden" name="version" value={profile?.version} />
                    </SaveForm>
                  )}
                </Surface>
              </div>
            )}
            {section === "restaurant" && owner && (
              <section className="max-w-2xl">
                <h2 className="mb-5 text-title font-bold">Restaurant details</h2>
                <SaveForm
                  key={profile?.version}
                  action={saveRestaurantProfileAction}
                  submitLabel="Save restaurant details"
                >
                  <input type="hidden" name="version" value={profile?.version} />
                  <LiveField
                    label="Restaurant name"
                    name="name"
                    defaultValue={profile?.name}
                    required
                    maxLength={80}
                    autoComplete="organization"
                  />
                  <LiveField
                    label="Outlet name"
                    name="outlet"
                    defaultValue={profile?.outlet}
                    required
                    maxLength={80}
                  />
                  <LiveField
                    label="Restaurant phone"
                    name="phone"
                    defaultValue={profile?.phone}
                    required
                    maxLength={40}
                    type="tel"
                    autoComplete="tel"
                  />
                  <AddressField initial={profile?.address ?? ""} />
                </SaveForm>
              </section>
            )}
            {section === "menu" && owner && (
              <div className="grid min-w-0 items-start gap-8 lg:grid-cols-2">
                <section>
                  <h2 className="mb-5 text-title font-bold">Add a menu item</h2>
                  <SaveForm
                    key={menuRequestId}
                    action={addMenuItemAction}
                    submitLabel="Add menu item"
                  >
                    <input type="hidden" name="id" value={menuRequestId} />
                    <input type="hidden" name="version" value={profile?.version} />
                    <LiveField label="Item name" name="name" maxLength={80} required />
                    <LiveField label="Category" name="category" maxLength={60} required />
                    <LiveField
                      label="Price (₹)"
                      name="price"
                      inputMode="decimal"
                      required
                      type="number"
                      min="0.01"
                      max="100000"
                      step="0.01"
                    />
                  </SaveForm>
                </section>
                <section>
                  <h2 className="text-heading font-bold">
                    Saved menu · <Count value={workspace.menu.length} />
                  </h2>
                  {!workspace.menu.length ? (
                    <p className="mt-4 text-body text-muted-foreground">
                      Add your first dish. Only your own items appear here.
                    </p>
                  ) : (
                    <ul className="mt-4 divide-y divide-border">
                      {workspace.menu.map((item) => (
                        <li
                          key={item.id}
                          className="flex min-w-0 flex-wrap items-center justify-between gap-4 py-5"
                        >
                          <div className="min-w-0">
                            <h3 className="text-label font-semibold wrap-anywhere">{item.name}</h3>
                            <p className="mt-2 text-body text-muted-foreground">
                              {item.category} · {formatMoney(item.price)}
                            </p>
                          </div>
                          <details className="max-w-full">
                            <summary className="flex min-h-11 cursor-pointer items-center gap-2 rounded-control px-4 text-label outline-none focus-visible:ring-2 focus-visible:ring-ring">
                              <IconTrash aria-hidden="true" className="size-4" />
                              Remove
                            </summary>
                            <p className="my-3 text-body">
                              Remove {item.name} from the saved setup menu?
                            </p>
                            <SaveForm action={removeMenuItemAction} submitLabel="Confirm removal">
                              <input type="hidden" name="id" value={item.id} />
                              <input type="hidden" name="version" value={profile?.version} />
                            </SaveForm>
                          </details>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>
            )}
            {section === "tables" && owner && (
              <section className="max-w-2xl">
                <h2 className="text-title font-bold">Table setup</h2>
                <p className="mt-3 mb-6 text-body text-muted-foreground">
                  Save your starting layout. Table QR ordering stays unavailable until live service
                  is activated.
                </p>
                <SaveForm
                  key={profile?.version}
                  action={saveRestaurantTablesAction}
                  submitLabel="Save table layout"
                >
                  <input type="hidden" name="version" value={profile?.version} />
                  <LiveField
                    label="Number of tables"
                    name="count"
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={100}
                    required
                    defaultValue={workspace.tables.length || 1}
                  />
                  <LiveField
                    label="Seats per table"
                    name="seats"
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={30}
                    required
                    defaultValue={workspace.tables[0]?.seats || 2}
                  />
                  {!!workspace.tables.length && (
                    <label className="flex min-h-12 items-start gap-3 text-body">
                      <input
                        type="checkbox"
                        name="confirmReplace"
                        value="yes"
                        required
                        className="mt-1 size-5 shrink-0 accent-primary"
                      />
                      Replace the saved setup layout with these table and seating counts.
                    </label>
                  )}
                </SaveForm>
                <p className="mt-5 text-body text-muted-foreground">
                  <Count value={workspace.tables.length} /> tables saved
                </p>
              </section>
            )}
            {section === "team" && owner && (
              <section>
                <h2 className="text-title font-bold">Your restaurant team</h2>
                <ul className="mt-5 divide-y divide-border">
                  {workspace.team.map((member) => (
                    <li key={member.id} className="py-5">
                      <h3 className="text-label font-semibold wrap-anywhere">{member.name}</h3>
                      <p className="mt-2 text-body text-muted-foreground">
                        {member.email} · {member.role}
                      </p>
                    </li>
                  ))}
                </ul>
                <Notice className="mt-5" title="Staff invitations are not enabled yet">
                  No sample account or preview invitation can access this restaurant. Personal
                  invitations and role assignment must be connected before your team joins live
                  service.
                </Notice>
              </section>
            )}
            {section === "preferences" && (
              <section className="max-w-2xl">
                <h2 className="mb-5 text-title font-bold">How do you prefer to work?</h2>
                <SaveForm
                  action={saveWorkspacePreferenceAction}
                  submitLabel="Save workspace preference"
                >
                  <p className="text-body text-muted-foreground">
                    Choose a starting view for when service is activated. Your team can use
                    dedicated panels alongside a combined workspace. This choice does not change
                    permissions.
                  </p>
                  {[
                    { value: "combined", label: "Combined service" },
                    { value: "dedicated", label: "Separate role panels" },
                  ].map((choice) => (
                    <label
                      key={choice.value}
                      className="flex min-h-14 cursor-pointer items-center gap-3 rounded-card border border-border p-4 text-label"
                    >
                      <input
                        type="radio"
                        name="view"
                        value={choice.value}
                        defaultChecked={workspace.member.workspaceView === choice.value}
                        required
                        className="size-5 accent-primary"
                      />
                      {choice.label}
                    </label>
                  ))}
                </SaveForm>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}

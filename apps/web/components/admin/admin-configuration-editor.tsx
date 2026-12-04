"use client";

import { type ReactNode, useRef, useState } from "react";

import { useActivity, useActivityOpened } from "@workspace/ui/behavior/activity";
import {
  Alert as NativeM3Alert,
  AlertDescription as NativeM3AlertDescription,
  AlertTitle as NativeM3AlertTitle,
} from "@workspace/ui/components/m3e/alert";
import { Badge } from "@workspace/ui/components/m3e/badge";
import { Button } from "@workspace/ui/components/m3e/button";
import {
  Card as NativeM3Card,
  CardContent as NativeM3CardContent,
} from "@workspace/ui/components/m3e/card";
import { Input } from "@workspace/ui/components/m3e/input";
import { Textarea } from "@workspace/ui/components/m3e/textarea";

import { validateAdminConfiguration } from "@/lib/admin-configuration";
import { restaurantPreview } from "@/lib/restaurant-preview";
import { useRestaurantPreview, useRestaurantPreviewReady } from "@/lib/use-restaurant-preview";

import {
  type AdminSetupCommand,
  type AdminSetupDrafts,
  type AdminSetupKind,
  type AdminSetupValues,
} from "@/data/static/admin-configuration";

import { AdminActivityBadge } from "./admin-activity";
import { AdminConfirm } from "./admin-confirm";
import { useAdminEdits } from "./admin-preview-provider";
import { AdminRecordsLoading } from "./admin-record-controls";
import { AdminPanelHeading } from "./admin-ui";

export function AdminConfigurationEditor<K extends AdminSetupKind>({
  kind,

  title,

  description,

  children,

  preview,
}: {
  kind: K;

  title: string;

  description: string;

  children: (
    value: AdminSetupValues[K],

    onChange: (next: AdminSetupValues[K]) => void,

    errors: Record<string, string>,
  ) => ReactNode;

  preview: (value: AdminSetupValues[K]) => ReactNode;
}) {
  const state = useRestaurantPreview();

  const ready = useRestaurantPreviewReady();

  const { acknowledge } = useActivity();

  const { setupEdits, setSetupEdit, setFeedback } = useAdminEdits();

  const saved = state.adminSetupDrafts[kind];

  const edit = setupEdits[kind] as AdminSetupDrafts[K] | undefined;

  const value = (edit?.value ?? saved.value) as AdminSetupValues[K];

  const revision = edit?.revision ?? saved.revision;

  const stale = revision !== saved.revision;

  const form = useRef<HTMLFormElement>(null);

  const [error, setError] = useState("");

  const [errors, setErrors] = useState<Record<string, string>>({});

  const [confirm, setConfirm] = useState<"save" | "reload" | null>(null);

  useActivityOpened(ready ? [`config:${kind}`] : [], `admin-config:${kind}:${ready}`);

  const update = (next: AdminSetupValues[K]) => {
    setSetupEdit(kind, { value: next, revision } as AdminSetupDrafts[K]);

    setErrors({});

    setError("");
  };

  if (!ready) return <AdminRecordsLoading />;

  return (
    <div className="grid min-w-0 gap-6">
      <NativeM3Alert variant={"info"} role={"status"}>
        <NativeM3AlertTitle>{"Shared preview settings"}</NativeM3AlertTitle>
        <NativeM3AlertDescription>{description}</NativeM3AlertDescription>
      </NativeM3Alert>

      {error && (
        <NativeM3Alert variant={"destructive"} role={"alert"}>
          <NativeM3AlertDescription>{error}</NativeM3AlertDescription>
        </NativeM3Alert>
      )}

      {stale && (
        <NativeM3Alert variant={"tertiary"} role={"status"}>
          <NativeM3AlertTitle>{"This draft changed elsewhere"}</NativeM3AlertTitle>
          <NativeM3AlertDescription>
            Your form is preserved. Review the current saved version before saving again.
            <div className="mt-3">
              <Button onClick={() => setConfirm("reload")} variant={"outline"}>
                Load latest saved draft
              </Button>
            </div>
          </NativeM3AlertDescription>
        </NativeM3Alert>
      )}

      <div className="grid min-w-0 items-start gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(18rem,2fr)]">
        <NativeM3Card variant={"outlined"}>
          <NativeM3CardContent>
            <AdminPanelHeading
              title={title}
              description="Saved changes apply across this browser’s preview."
            >
              <Badge variant={"outline"}>
                {edit
                  ? "Unsaved changes"
                  : saved.revision
                    ? "Saved preview settings"
                    : "Sample settings"}
              </Badge>
            </AdminPanelHeading>
            <form
              ref={form}

              noValidate

              className="grid gap-5"

              onSubmit={(event) => {
                event.preventDefault();

                const next = validateAdminConfiguration(
                  kind,
                  value,
                  state.localOnboarding?.details?.country || "IN",
                );

                setErrors(next);

                if (Object.keys(next).length) {
                  form.current

                    ?.querySelector<HTMLElement>(`[id="setup-${Object.keys(next)[0]}"]`)

                    ?.focus();

                  return;
                }

                setConfirm("save");
              }}
            >
              {!!Object.keys(errors).length && (
                <NativeM3Alert variant={"destructive"} role={"alert"}>
                  <NativeM3AlertTitle>{"Review these settings"}</NativeM3AlertTitle>
                  <NativeM3AlertDescription>
                    {Object.values(errors).join(" ")}
                  </NativeM3AlertDescription>
                </NativeM3Alert>
              )}

              {children(value, update, errors)}

              <div className="flex flex-wrap gap-3 border-t border-border pt-5">
                <Button type="submit" disabled={stale}>
                  Save settings
                </Button>

                {edit && (
                  <Button type="button" onClick={() => setConfirm("reload")} variant={"outline"}>
                    Discard unsaved changes
                  </Button>
                )}

                <AdminActivityBadge ids={[`config:${kind}`]} interactive />
              </div>
            </form>
          </NativeM3CardContent>
        </NativeM3Card>

        <div className="grid min-w-0 gap-6">{preview(value)}</div>
      </div>

      <AdminConfirm
        open={confirm !== null}

        onOpenChange={(open) => {
          if (!open) setConfirm(null);
        }}

        title={confirm === "reload" ? "Discard unsaved changes?" : "Apply these preview settings?"}

        description={
          confirm === "reload"
            ? "Replace this unsaved form with the latest saved draft."
            : "Apply these settings to the shared browser preview. Recorded order and payment snapshots are preserved."
        }

        action={confirm === "reload" ? "Discard and load latest" : "Save settings"}

        onConfirm={() => {
          if (confirm === "reload") {
            setSetupEdit(kind, null);

            setErrors({});

            setError("");

            setConfirm(null);

            return;
          }

          try {
            restaurantPreview.dispatch({
              type: "adminSetupDraft",

              kind,

              value,

              expectedRevision: revision,
            } as AdminSetupCommand);

            acknowledge([`config:${kind}`]);

            setSetupEdit(kind, null);

            setFeedback(`${title} saved to the shared preview.`);

            setError("");
          } catch (cause) {
            setError(
              cause instanceof Error ? cause.message : "Unable to save. Your work is preserved.",
            );
          }

          setConfirm(null);
        }}
      />
    </div>
  );
}

export function AdminConfigurationField({
  name,

  label,

  value,

  onChange,

  error,

  maxLength,

  multiline = false,

  type = "text",
}: {
  name: string;

  label: string;

  value: string;

  onChange: (value: string) => void;

  error?: string;

  maxLength?: number;

  multiline?: boolean;

  type?: "text" | "email" | "tel" | "number";
}) {
  const props = {
    id: `setup-${name}`,

    value,

    maxLength,

    "aria-invalid": !!error,

    "aria-describedby": error ? `setup-error-${name}` : undefined,

    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      onChange(event.target.value),
  };

  return (
    <label className="grid min-w-0 gap-2 text-label-large font-semibold" htmlFor={`setup-${name}`}>
      {label}

      {multiline ? (
        <Textarea {...props} rows={3}></Textarea>
      ) : (
        <Input {...props} type={type}></Input>
      )}

      {error && (
        <span id={`setup-error-${name}`} className="text-body-small text-on-error-container">
          {error}
        </span>
      )}
    </label>
  );
}

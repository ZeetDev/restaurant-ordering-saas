"use client";

import { useState } from "react";
import Link from "next/link";

import { useHaptics } from "@workspace/ui/behavior/haptics";
import { PasswordInput } from "@workspace/ui/behavior/password-input";
import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Typography } from "@workspace/ui/components/m3e/typography";

import { AuthField, fieldDescription } from "./auth-field";
import { AuthValidationSummary } from "./auth-snackbar";

export function LocalAccountPassword({
  name,
  username,
  destination,
  staffManaged,
}: {
  name: string;
  username: string;
  destination: string;
  staffManaged: boolean;
}) {
  const [values, setValues] = useState({ currentPassword: "", password: "", confirmation: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [submission, setSubmission] = useState(0);
  const { feedback } = useHaptics();
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setMessage("");
    setErrors({});
    feedback("tap");
    try {
      const response = await fetch("/api/local-account-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const result = await response.json();
      if (!response.ok) {
        setErrors(result.errors ?? {});
        throw new Error(result.message ?? "Check the highlighted passwords.");
      }
      setSaved(true);
      setValues({ currentPassword: "", password: "", confirmation: "" });
      feedback("success");
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : "Couldn’t change your password.");
      feedback("error");
    } finally {
      setSubmission((value) => value + 1);
      setBusy(false);
    }
  }
  return (
    <div className="grid gap-6">
      <div>
        <Button variant="text" nativeButton={false} render={<Link href={destination} />}>
          <Icon name="arrow_back" aria-hidden="true" />
          Back to dashboard
        </Button>
      </div>
      <div className="grid gap-2">
        <Typography as="h1" variant="H1">
          Your account
        </Typography>
        <Typography variant="S2">{name}</Typography>
        <Typography variant="B2" tone="muted">
          {username}
        </Typography>
      </div>
      {saved ? (
        <Typography role="status">
          Password changed. Other signed-in sessions have been closed.
        </Typography>
      ) : (
        <form onSubmit={(event) => void save(event)} noValidate className="grid gap-5">
          <Typography as="h2" variant="S2">
            Change password
          </Typography>
          {staffManaged && (
            <Typography variant="B2" tone="muted">
              Your restaurant owner can view your current staff password.
            </Typography>
          )}
          <AuthValidationSummary errors={errors} prefix="account" submission={submission} />
          {(["currentPassword", "password", "confirmation"] as const).map((key) => (
            <AuthField
              key={key}
              id={`account-${key}`}
              label={
                key === "currentPassword"
                  ? "Current password"
                  : key === "password"
                    ? "New password"
                    : "Confirm new password"
              }
              error={errors[key]}
              hint={
                key === "password" ? "Use 12–128 characters with a letter and number." : undefined
              }
            >
              <PasswordInput
                id={`account-${key}`}
                leftIcon={<Icon name="lock" />}
                placeholder="RiverTable2026!"
                value={values[key]}
                required
                maxLength={128}
                disabled={busy}
                autoComplete={key === "currentPassword" ? "current-password" : "new-password"}
                aria-invalid={!!errors[key]}
                aria-describedby={fieldDescription(
                  `account-${key}`,
                  errors[key],
                  key === "password",
                )}
                onChange={(event) =>
                  setValues((previous) => ({ ...previous, [key]: event.target.value }))
                }
              />
            </AuthField>
          ))}
          {message && (
            <Typography variant="B2" tone="error" role="alert">
              {message}
            </Typography>
          )}
          <Button type="submit" size="md" disabled={busy} aria-busy={busy}>
            {busy ? "Saving password…" : "Change password"}
          </Button>
        </form>
      )}
    </div>
  );
}

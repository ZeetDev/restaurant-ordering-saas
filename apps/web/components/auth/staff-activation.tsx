"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

import { useHaptics } from "@workspace/ui/behavior/haptics";
import { Button } from "@workspace/ui/components/m3e/button";
import { Typography } from "@workspace/ui/components/m3e/typography";

import { AuthBackLink, AuthHeading } from "./auth-shell";
import { GeneratedStaffCredentials } from "./generated-staff-credentials";

type ActivatedStaff = { name: string; username: string; password: string; destination: string };

export function StaffActivation() {
  const [token, setToken] = useState("");
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ActivatedStaff>();
  const [error, setError] = useState("");
  const lock = useRef(false);
  const initialized = useRef(false);
  const { feedback } = useHaptics();
  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    const fragment = new URLSearchParams(window.location.hash.slice(1));
    setToken(fragment.get("token") ?? "");
    // Tokens stay out of subsequent URLs, browser history entries and referrers.
    window.history.replaceState(null, "", window.location.pathname);
    setReady(true);
  }, []);
  async function activate() {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    feedback("tap");
    try {
      const response = await fetch("/api/local-staff-activation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const value = await response.json();
      if (!response.ok) throw new Error(value.message ?? "Couldn’t activate this account.");
      setResult(value as ActivatedStaff);
      setToken("");
      feedback("success");
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Couldn’t activate this account. Try again.",
      );
      feedback("error");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  if (result)
    return (
      <>
        <AuthHeading
          title="Your staff access is ready"
          description={`Welcome, ${result.name}. Save your sign-in details before continuing.`}
        />
        <GeneratedStaffCredentials username={result.username} password={result.password} />
        <div className="mt-6">
          <Button
            size="md"
            onClick={() => {
              feedback("tap");
              window.location.replace(result.destination);
            }}
          >
            Go to dashboard
          </Button>
        </div>
      </>
    );
  return (
    <>
      <AuthBackLink />
      <AuthHeading
        title="Activate your staff account"
        description="Your restaurant has invited you to join the team. Activate to receive your sign-in details."
      />
      {ready && !/^[a-f0-9]{64}$/.test(token) ? (
        <Typography variant="B2" tone="error" role="alert">
          Open the complete link from your invitation email. If it was already used, sign in or ask
          your owner for new access.
        </Typography>
      ) : (
        <Button
          size="md"
          disabled={!ready || busy}
          aria-busy={busy}
          onClick={() => void activate()}
        >
          {busy ? "Activating account…" : "Activate account"}
        </Button>
      )}
      {error && (
        <Typography variant="B2" tone="error" role="alert" className="mt-4">
          {error}
        </Typography>
      )}
      <Typography as={Link} href="/sign-in" variant="B2" tone="link" className="mt-6 inline-block">
        Already activated? Sign in
      </Typography>
    </>
  );
}

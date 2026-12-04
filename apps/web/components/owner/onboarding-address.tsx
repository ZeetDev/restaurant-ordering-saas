"use client";

import { useEffect, useRef, useState } from "react";

import { useHaptics } from "@workspace/ui/behavior/haptics";
import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Typography } from "@workspace/ui/components/m3e/typography";

import { businessCountries } from "@/data/static/business-locales";

import { OwnerField } from "./owner-setup-fields";

export function OnboardingAddress({
  country,
  address,
  error,
  onChange,
}: {
  country: string;
  address: string;
  error?: string;
  onChange: (address: string) => void;
}) {
  const { feedback } = useHaptics();
  const request = useRef<AbortController | null>(null);
  const [busy, setBusy] = useState(false);
  const [detected, setDetected] = useState(false);
  const [issue, setIssue] = useState("");

  useEffect(
    () => () => {
      request.current?.abort();
      request.current = null;
    },
    [],
  );
  useEffect(() => {
    request.current?.abort();
  }, [country, address]);

  async function detect() {
    if (request.current) return;
    feedback("tap");
    setIssue("");
    if (!navigator.geolocation) {
      setIssue("Location detection is unavailable. Enter the address manually.");
      return;
    }

    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 12000 });
      });
      if (controller.signal.aborted) return;
      const response = await fetch("/api/restaurant-location", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        }),
      });
      if (!response.ok) throw new Error("Address unavailable");
      const result = (await response.json()) as { address: string; country: string };
      if (controller.signal.aborted) return;
      if (result.country !== country) {
        const name = businessCountries.find((entry) => entry.value === result.country)?.label;
        setIssue(
          name
            ? `Your location is in ${name}. Choose that country or enter the address manually.`
            : "Your location is outside the selected country. Check the country or enter the address.",
        );
        feedback("error");
        return;
      }
      onChange(result.address);
      setDetected(true);
      feedback("success");
    } catch (cause) {
      if (controller.signal.aborted) return;
      setIssue(
        typeof cause === "object" && cause && "code" in cause && cause.code === 1
          ? "Location permission was denied. Allow access in your browser or enter the address."
          : "Couldn’t find an address. Try again or enter it manually.",
      );
      feedback("error");
    } finally {
      if (request.current === controller) {
        request.current = null;
        setBusy(false);
      }
    }
  }

  return (
    <div className="grid gap-2">
      <OwnerField
        id="details-address"
        label="Address"
        required
        multiline
        maxLength={240}
        autoComplete="street-address"
        placeholder={
          country === "IN" ? "12 Market Road, Ahmedabad 380001" : "Street, city, postal code"
        }
        leftIcon={<Icon name="location_on" />}
        hint="For a food truck or stall, use your usual service location."
        value={address}
        error={error}
        onChange={(event) => {
          setIssue("");
          setDetected(false);
          onChange(event.target.value);
        }}
      />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button
          type="button"
          title="Use your device location to look up an address"
          variant="text"
          disabled={!country || busy}
          aria-busy={busy}
          onClick={() => void detect()}
        >
          <Icon name="my_location" aria-hidden="true" />
          {busy ? "Detecting location…" : "Detect current location"}
        </Button>
        {detected && (
          <Typography
            as="a"
            variant="Caption"
            tone="link"
            href="https://www.openstreetmap.org/copyright"
          >
            © OpenStreetMap contributors
          </Typography>
        )}
      </div>
      {issue && (
        <Typography variant="B2" tone="error" role="alert">
          {issue}
        </Typography>
      )}
      {detected && (
        <Typography variant="B2" tone="muted" role="status">
          Address added. Check it before continuing.
        </Typography>
      )}
    </div>
  );
}

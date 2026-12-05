"use client";

import { useState } from "react";

import { useHaptics } from "@workspace/ui/behavior/haptics";
import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Typography } from "@workspace/ui/components/m3e/typography";

export function GeneratedStaffCredentials({
  username,
  password,
  ownerView = false,
}: {
  username: string;
  password: string;
  ownerView?: boolean;
}) {
  const { feedback } = useHaptics();
  const [notice, setNotice] = useState("");
  const [error, setError] = useState(false);
  async function copy() {
    feedback("tap");
    try {
      await navigator.clipboard.writeText(
        `Table Service\nSign in: ${new URL("/sign-in", window.location.origin).href}\nUsername: ${username}\nPassword: ${password}`,
      );
      setNotice("Sign-in details copied.");
      setError(false);
      feedback("success");
    } catch {
      setNotice("Couldn’t copy. Select and copy the details above.");
      setError(true);
      feedback("error");
    }
  }
  return (
    <div className="grid min-w-0 gap-4 rounded-2xl bg-secondary-container p-5 text-on-secondary-container">
      <dl className="grid min-w-0 gap-4">
        {[
          ["Username", username],
          ["Password", password],
        ].map(([label, value]) => (
          <div key={label} className="min-w-0">
            <Typography as="dt" variant="Caption">
              {label}
            </Typography>
            <Typography
              as="dd"
              variant="Code"
              className="mt-1 wrap-anywhere select-all"
              data-credential={label?.toLowerCase()}
            >
              {value}
            </Typography>
          </div>
        ))}
      </dl>
      <Typography variant="B2">
        {ownerView
          ? "Current password. Updates here when this person changes it."
          : "Save these sign-in details. Your restaurant owner can also view the current password."}
      </Typography>
      <div>
        <Button type="button" variant="tonal" onClick={() => void copy()}>
          <Icon name="content_copy" aria-hidden="true" />
          Copy sign-in details
        </Button>
      </div>
      {notice && (
        <Typography
          variant="B2"
          tone={error ? "error" : "default"}
          role={error ? "alert" : "status"}
        >
          {notice}
        </Typography>
      )}
    </div>
  );
}

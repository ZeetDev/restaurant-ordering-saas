"use client";

import Image from "next/image";

import { useHaptics } from "@workspace/ui/behavior/haptics";
import { Button } from "@workspace/ui/components/m3e/button";
import { Typography } from "@workspace/ui/components/m3e/typography";

import { authSnackbar } from "./auth-snackbar";

/** Preview deployments must never start a real provider session. */
export function GooglePreviewButton() {
  const { feedback } = useHaptics();
  return (
    <div className="grid gap-3">
      <Button
        size="md"
        type="button"
        variant="outline"
        onClick={() => {
          feedback("error");
          authSnackbar("Google unavailable. Continue with email.", "warning");
        }}
      >
        <Image src="/images/auth/google-g.png" width={20} height={20} alt="" className="size-5" />
        Continue with Google
      </Button>
      <div className="my-1 flex items-center gap-4">
        <span aria-hidden="true" className="h-px flex-1 bg-outline-variant" />
        <Typography as="span" variant="Caption" tone="muted">
          or use email
        </Typography>
        <span aria-hidden="true" className="h-px flex-1 bg-outline-variant" />
      </div>
    </div>
  );
}

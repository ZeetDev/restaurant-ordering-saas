"use client";

import { useState } from "react";
import Image from "next/image";

import { useHaptics } from "@workspace/ui/behavior/haptics";
import { Button } from "@workspace/ui/components/m3e/button";

/** Preview deployments must never start a real provider session. */
export function GooglePreviewButton() {
  const [opened, setOpened] = useState(false);
  const { feedback } = useHaptics();
  return (
    <div className="grid gap-3">
      <Button
        size="md"
        type="button"
        variant="outline"
        onClick={() => {
          feedback("tap");
          setOpened(true);
        }}
      >
        <Image src="/images/auth/google-g.png" width={20} height={20} alt="" className="size-5" />
        Continue with Google
      </Button>
      {opened && (
        <p role="status" className="text-body-small text-on-surface-variant">
          Google sign-in is unavailable. Continue with email.
        </p>
      )}
      <div className="my-1 flex items-center gap-4 text-body-small text-on-surface-variant">
        <span aria-hidden="true" className="h-px flex-1 bg-outline-variant" />
        <span>or use email</span>
        <span aria-hidden="true" className="h-px flex-1 bg-outline-variant" />
      </div>
    </div>
  );
}

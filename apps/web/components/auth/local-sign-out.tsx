"use client";

import { useState } from "react";

import { hapticFeedback } from "@workspace/ui/behavior/haptics";
import { Button } from "@workspace/ui/components/m3e/button";
import { toast } from "@workspace/ui/components/m3e/sonner";

import { signOutAction } from "@/lib/auth/actions";
import { flushLocalWorkspace } from "@/lib/local-workspace-client";

export function LocalSignOut({ fullWidth = false }: { fullWidth?: boolean }) {
  const [pending, setPending] = useState(false);
  async function signOut() {
    hapticFeedback("tap");
    setPending(true);
    try {
      if (!(await flushLocalWorkspace())) {
        toast.error("Save your latest changes before signing out. Try again in a moment.");
        return;
      }
      const result = await signOutAction();
      if (result.success) {
        hapticFeedback("success");
        window.location.replace("/sign-in");
      } else {
        toast.error(result.message);
      }
    } catch {
      toast.error("Couldn’t sign out. Try again.");
    } finally {
      setPending(false);
    }
  }
  return (
    <Button
      variant={fullWidth ? "filled" : "text"}
      size={fullWidth ? "md" : "default"}
      className={fullWidth ? "w-full" : undefined}
      onClick={signOut}
      disabled={pending}
      aria-busy={pending}
    >
      {pending ? "Signing out" : "Sign out"}
    </Button>
  );
}

"use client";

import { Toaster } from "@workspace/ui/components/m3e/sonner";

export function SnackbarHost() {
  return <Toaster position="top-center" closeButton label="Notifications" />;
}

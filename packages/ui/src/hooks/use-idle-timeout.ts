"use client";

import { useEffect, useEffectEvent } from "react";

import { subscribeToIdleTimeout } from "@workspace/ui/lib/idle-timeout";

export function useIdleTimeout(enabled: boolean, timeoutMs: number, onTimeout: () => void) {
  const handleTimeout = useEffectEvent(onTimeout);
  useEffect(() => {
    if (!enabled) return;
    return subscribeToIdleTimeout(window, timeoutMs, handleTimeout);
  }, [enabled, timeoutMs]);
}

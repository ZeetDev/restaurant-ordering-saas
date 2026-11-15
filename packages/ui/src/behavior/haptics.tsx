"use client";

import { useSyncExternalStore } from "react";

const preferenceKey = "restaurant-haptics-enabled";
const preferenceEvent = "restaurant-haptics-change";
let sessionEnabled = true;
let sessionOverride: boolean | undefined;
let lastFeedback = -Infinity;

function getEnabled() {
  if (typeof window === "undefined") return true;
  if (sessionOverride !== undefined) return sessionOverride;
  try {
    const saved = window.localStorage.getItem(preferenceKey);
    return saved === null ? sessionEnabled : saved !== "false";
  } catch {
    return sessionEnabled;
  }
}

function subscribe(listener: () => void) {
  function onStorage(event: StorageEvent) {
    if (event.key === preferenceKey || event.key === null) listener();
  }
  window.addEventListener("storage", onStorage);
  window.addEventListener(preferenceEvent, listener);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(preferenceEvent, listener);
  };
}

function setEnabled(enabled: boolean) {
  sessionEnabled = enabled;
  try {
    window.localStorage.setItem(preferenceKey, String(enabled));
    sessionOverride = undefined;
  } catch {
    // A blocked or full store still allows an in-memory preference.
    sessionOverride = enabled;
  }
  if (!enabled) {
    try {
      navigator.vibrate?.(0);
    } catch {
      // Unsupported devices must never interrupt an action.
    }
  }
  window.dispatchEvent(new Event(preferenceEvent));
}

/** Native feedback only. Safari silently continues without a switch-overlay workaround. */
export function hapticFeedback(kind: "selection" | "tap" | "success" | "error") {
  try {
    if (
      typeof window === "undefined" ||
      !getEnabled() ||
      document.visibilityState === "hidden" ||
      typeof navigator.vibrate !== "function" ||
      !window.matchMedia("(pointer: coarse)").matches ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const now = performance.now();
    if (now - lastFeedback < 80) return;
    lastFeedback = now;
    const patterns = { selection: 8, tap: 12, success: [12, 45, 18], error: [18, 60, 18] };
    navigator.vibrate(patterns[kind]);
  } catch {
    // Device restrictions, missing APIs and hardware failures are silent.
  }
}

export function useHaptics() {
  const enabled = useSyncExternalStore(subscribe, getEnabled, () => true);
  return { enabled, setEnabled, feedback: hapticFeedback };
}

"use client";

import { useEffect, useSyncExternalStore } from "react";

import { useHaptics as usePackageHaptics } from "@haptics/react";

const preferenceKey = "restaurant-haptics-enabled";
const preferenceEvent = "restaurant-haptics-change";
let sessionEnabled = true;
let sessionOverride: boolean | undefined;
let lastFeedback = -Infinity;
type FeedbackKind = "selection" | "tap" | "success" | "error";
let engine: ReturnType<typeof usePackageHaptics> | undefined;

/** One engine for every route. Imperative use preserves native control semantics:
 * no switch overlays, synthetic host clicks, repeating patterns or audio fallback. */
export function HapticsRuntime() {
  const { trigger, cancel, isSupported, isIOSSupported } = usePackageHaptics();
  useEffect(() => {
    const current = { trigger, cancel, isSupported, isIOSSupported };
    engine = current;
    return () => {
      if (engine === current) engine = undefined;
      try {
        cancel();
      } catch {
        // Device APIs may disappear or reject calls during cleanup.
      }
    };
  }, [trigger, cancel, isSupported, isIOSSupported]);
  return null;
}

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
      if (engine) engine.cancel();
      else navigator.vibrate?.(0);
    } catch {
      // Unsupported devices must never interrupt an action.
    }
  }
  window.dispatchEvent(new Event(preferenceEvent));
}

/** Safari gets at most a best-effort direct-gesture tick, never async patterns. */
export function hapticFeedback(kind: FeedbackKind) {
  try {
    if (
      typeof window === "undefined" ||
      !getEnabled() ||
      document.visibilityState === "hidden" ||
      !window.matchMedia("(pointer: coarse)").matches ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const native = typeof navigator.vibrate === "function";
    const directTick =
      engine?.isIOSSupported &&
      navigator.userActivation?.isActive &&
      (kind === "tap" || kind === "selection");
    if (!native && !directTick) return;
    const now = performance.now();
    if (now - lastFeedback < 80) return;
    lastFeedback = now;
    if (engine) {
      const presets = {
        selection: "selection",
        tap: "impact-light",
        success: "success",
        error: "error",
      };
      engine.trigger(native ? presets[kind] : "selection");
    } else {
      // Preserve early interactions before the root runtime has committed.
      const patterns = { selection: 8, tap: 12, success: [12, 45, 18], error: [18, 60, 18] };
      navigator.vibrate(patterns[kind]);
    }
  } catch {
    // Device restrictions, missing APIs and hardware failures are silent.
  }
}

export function useHaptics() {
  const enabled = useSyncExternalStore(subscribe, getEnabled, () => true);
  return { enabled, setEnabled, feedback: hapticFeedback };
}

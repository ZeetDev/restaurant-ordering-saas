"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

import { Button } from "@workspace/ui/components/button";
import { Notice } from "@workspace/ui/components/notice";

import {
  createRestaurantAlertTracker,
  type RestaurantAlert,
  type RestaurantAlertRole,
  restaurantRoleAlerts,
  restaurantSoundAllowed,
} from "@/lib/restaurant-alerts";
import { useRestaurantPreview, useRestaurantPreviewReady } from "@/lib/use-restaurant-preview";

/** Optional station feedback. Durable queues and shared New markers remain independent. */
export function RestaurantRoleAlerts({
  role,
  active = true,
  soundEnabled = true,
  bannersEnabled = true,
  attentionMinutes = 12,
}: {
  role: RestaurantAlertRole;
  active?: boolean;
  soundEnabled?: boolean;
  bannersEnabled?: boolean;
  attentionMinutes?: number;
}) {
  const state = useRestaurantPreview();
  const ready = useRestaurantPreviewReady();
  const tracker = useRef(createRestaurantAlertTracker());
  const alertScope = useRef("");
  const audio = useRef<AudioContext | null>(null);
  const browserEnabled = useRef(false);
  const [enabled, setEnabled] = useState(false);
  const [message, setMessage] = useState("");
  const [alerts, setAlerts] = useState<RestaurantAlert[]>([]);
  const settings = state.adminSetupDrafts.notifications.value;
  const candidates = restaurantRoleAlerts(state, role, attentionMinutes);
  useEffect(() => {
    if (!ready) return;
    const scope = `${state.epoch}:${role}`;
    if (alertScope.current !== scope) {
      alertScope.current = scope;
      setAlerts([]);
    }
    const incoming = tracker.current.advance(
      `${state.epoch}:${role}`,
      restaurantRoleAlerts(state, role, attentionMinutes),
      settings,
    );
    if (!active || !incoming.length) return;
    setAlerts((previous) => [...incoming.reverse(), ...previous].slice(0, 3));
    if (
      restaurantSoundAllowed(settings, incoming, soundEnabled) &&
      audio.current?.state === "running"
    )
      try {
        const oscillator = audio.current.createOscillator();
        const gain = audio.current.createGain();
        gain.gain.value = (Number(settings.volume) / 100) * 0.15;
        oscillator.connect(gain);
        gain.connect(audio.current.destination);
        oscillator.start();
        oscillator.stop(audio.current.currentTime + 0.18);
      } catch {
        setMessage("Sound could not play. The queue and in-app alerts remain available.");
      }
    if (
      bannersEnabled &&
      browserEnabled.current &&
      typeof Notification !== "undefined" &&
      Notification.permission === "granted"
    ) {
      for (const event of incoming)
        try {
          const notification = new Notification(event.title, {
            body: event.description,
            tag: `${role}:${event.id}:${event.revision}`,
          });
          notification.onclick = () => {
            window.focus();
            window.location.assign(event.href);
            notification.close();
          };
          setTimeout(() => notification.close(), 10000);
        } catch {
          /* The in-app alert remains available on unsupported browsers. */
        }
    }
  }, [state, ready, role, settings, active, soundEnabled, bannersEnabled, attentionMinutes]);
  useEffect(
    () => () => {
      void audio.current?.close();
    },
    [],
  );
  if (!active) return null;
  return (
    <div className="mb-3 grid gap-3 sm:mb-5" aria-label="Station alerts">
      <details>
        <summary className="min-h-11 cursor-pointer content-center rounded-control px-3 text-caption text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
          Station alerts ·{" "}
          {settings.sound && soundEnabled
            ? enabled
              ? "Sound enabled on this browser"
              : "Sound needs a browser click"
            : "Sound off in Admin settings"}
        </summary>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={async () => {
              try {
                if (settings.sound && soundEnabled) {
                  if (!audio.current || audio.current.state === "closed")
                    audio.current = new AudioContext();
                  await audio.current.resume();
                }
                if (typeof Notification !== "undefined") {
                  browserEnabled.current = (await Notification.requestPermission()) === "granted";
                }
                setEnabled(audio.current?.state === "running");
                setMessage(
                  browserEnabled.current
                    ? "Browser alerts enabled for future preview changes."
                    : "In-app alerts remain available. Browser notification permission was not granted.",
                );
              } catch {
                setMessage(
                  "Use in-app alerts. Browser sound or notifications are unavailable; your work is preserved.",
                );
              }
            }}
          >
            Enable browser alerts
          </Button>
          <Button
            variant="ghost"
            size="sm"
            nativeButton={false}
            render={<Link href="/admin/settings/notifications" />}
          >
            Alert settings
          </Button>
        </div>
      </details>
      {message && (
        <p role="status" className="text-caption text-muted-foreground">
          {message}
        </p>
      )}
      {bannersEnabled &&
        alerts
          .filter(
            (event) =>
              settings[event.kind] &&
              candidates.some(
                (candidate) => candidate.id === event.id && candidate.revision === event.revision,
              ),
          )
          .map((event) => (
            <Notice
              key={`${event.id}:${event.revision}`}
              tone="info"
              title={event.title}
              role="status"
            >
              <p className="text-body wrap-anywhere">{event.description}</p>
              <div className="mt-3 flex flex-wrap gap-3">
                <Button
                  size="sm"
                  variant="outline"
                  nativeButton={false}
                  render={<Link href={event.href} />}
                >
                  Open queue
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setAlerts((current) => current.filter((item) => item !== event))}
                >
                  Dismiss alert
                </Button>
              </div>
            </Notice>
          ))}
    </div>
  );
}

"use client";

import { useState } from "react";

import { useActivityOpened } from "@workspace/ui/behavior/activity";
import {
  Alert as NativeM3Alert,
  AlertDescription as NativeM3AlertDescription,
} from "@workspace/ui/components/m3e/alert";
import { Button } from "@workspace/ui/components/m3e/button";
import {
  Card as NativeM3Card,
  CardContent as NativeM3CardContent,
} from "@workspace/ui/components/m3e/card";
import { Input } from "@workspace/ui/components/m3e/input";

import { adminDeviceObservation } from "@/lib/admin-devices";
import { restaurantPreview } from "@/lib/restaurant-preview";
import { useRestaurantPreview } from "@/lib/use-restaurant-preview";

import { AdminActivityBadge } from "./admin-activity";
import { AdminConfirm } from "./admin-confirm";
import { AdminPanelHeading, AdminSelect } from "./admin-ui";

export function AdminDevices() {
  const state = useRestaurantPreview();
  const [role, setRole] = useState<"kitchen" | "floor" | "cashier">("floor");
  const [label, setLabel] = useState("Floor tablet");
  const [message, setMessage] = useState("");
  const [played, setPlayed] = useState(false);
  const [remove, setRemove] = useState<string | null>(null);
  const [deviceId, setDeviceId] = useState("");
  const device = state.devices[deviceId];
  useActivityOpened(
    Object.keys(state.devices).map((id) => `device:${id}`),
    "admin-devices:opened",
  );
  function permission() {
    return typeof Notification === "undefined" ? "unsupported" : Notification.permission;
  }
  function save(
    patch: Partial<Pick<NonNullable<typeof device>, "soundConfirmed" | "reconnectAt">> = {},
  ) {
    try {
      if (!label.trim() || label.length > 60)
        throw new Error("Enter a device label of 1–60 characters.");
      let localId: string;
      try {
        localId = localStorage.getItem("preview:spice-garden:device-id") || crypto.randomUUID();
        localStorage.setItem("preview:spice-garden:device-id", localId);
      } catch {
        localId = deviceId.split(":")[0] || crypto.randomUUID();
      }
      const id = `${localId}:${role}`;
      const saved = restaurantPreview.getSnapshot().devices[id];
      const next = adminDeviceObservation(
        saved,
        {
          id,
          label: label.trim(),
          role,
          browser: navigator.userAgent.slice(0, 180),
          permission: permission(),
          checkedAt: new Date().toISOString(),
        },
        patch,
      );
      restaurantPreview.dispatch({
        type: "adminDevice",
        device: { ...next, revision: saved?.revision ?? 0, label: label.trim() },
        expectedRevision: saved?.revision ?? 0,
      });
      setDeviceId(id);
      setMessage("Device and browser checks saved to this preview.");
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : "Could not save this device. Try again.");
    }
  }
  return (
    <NativeM3Card variant={"outlined"}>
      <NativeM3CardContent>
        <AdminPanelHeading
          title="Registered preview devices"
          description="Checks describe this browser at the recorded time. A live station connection needs the deployed service."
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-2 text-label-large font-semibold">
            Device label
            <Input
              value={label}
              maxLength={60}
              onChange={(event) => setLabel(event.target.value)}
            ></Input>
          </label>
          <AdminSelect
            label="Station role"
            value={role}
            options={[
              { value: "kitchen", label: "Kitchen" },
              { value: "floor", label: "Floor Staff" },
              { value: "cashier", label: "Cashier" },
            ]}
            onChange={(next) => {
              setRole(next as typeof role);
              setDeviceId("");
              setPlayed(false);
              setMessage("");
            }}
          />
        </div>
        <div className="mt-4 flex flex-wrap gap-3">
          <Button onClick={() => save()}>Register this browser</Button>
          <Button
            disabled={!device}
            onClick={async () => {
              try {
                if (typeof Notification === "undefined")
                  throw new Error(
                    "Browser notifications are not supported here. Use the in-app New markers.",
                  );
                await Notification.requestPermission();
                save();
              } catch (cause) {
                setMessage(cause instanceof Error ? cause.message : "Permission check failed.");
              }
            }}
            variant={"outline"}
          >
            Check notification permission
          </Button>
          <Button
            disabled={!device}
            onClick={() => {
              try {
                if (typeof Notification === "undefined" || Notification.permission !== "granted")
                  throw new Error("Grant browser notifications before testing an alert.");
                const notification = new Notification("Restaurant station test", {
                  body: `${label} · ${role} alert test. No order or payment was created.`,
                });
                setTimeout(() => notification.close(), 8000);
                setMessage(
                  "A test notification was requested on this browser. Verify it appeared.",
                );
              } catch (cause) {
                setMessage(
                  cause instanceof Error
                    ? cause.message
                    : "Browser notifications are unavailable here.",
                );
              }
            }}
            variant={"outline"}
          >
            Test browser alert
          </Button>
          <Button
            disabled={!device}
            onClick={async () => {
              try {
                const context = new AudioContext();
                await context.resume();
                const sound = context.createOscillator();
                const gain = context.createGain();
                gain.gain.value =
                  (Number(state.adminSetupDrafts.notifications.value.volume) / 100) * 0.15;
                sound.connect(gain);
                gain.connect(context.destination);
                sound.start();
                sound.stop(context.currentTime + 0.2);
                sound.onended = () => {
                  void context.close();
                };
                setPlayed(true);
                setMessage("Sound played on this browser. Confirm below only if you heard it.");
              } catch {
                setMessage("Audio is unavailable. Check browser sound settings and retry.");
              }
            }}
            variant={"outline"}
          >
            Play device sound
          </Button>
          {played && (
            <Button
              onClick={() => {
                save({ soundConfirmed: true });
                setPlayed(false);
              }}
              variant={"outline"}
            >
              I heard the sound
            </Button>
          )}
          <Button
            disabled={!device}
            onClick={() => {
              try {
                if (!navigator.onLine)
                  throw new Error("This browser is offline. Reconnect and retry.");
                const key = `preview:device-test:${crypto.randomUUID()}`;
                const value = crypto.randomUUID();
                localStorage.setItem(key, value);
                const matches = localStorage.getItem(key) === value;
                localStorage.removeItem(key);
                if (!matches) throw new Error("Browser storage could not be verified.");
                restaurantPreview.refresh();
                save({ reconnectAt: new Date().toISOString() });
                setMessage(
                  "Local journal reload and storage round-trip passed. Server reconnect remains untested.",
                );
              } catch (cause) {
                setMessage(
                  cause instanceof Error
                    ? cause.message
                    : "Local synchronization test failed. Retry after reconnecting.",
                );
              }
            }}
            variant={"outline"}
          >
            Test local reconnect
          </Button>
        </div>
        {message && (
          <NativeM3Alert variant={"default"} role={"status"}>
            <NativeM3AlertDescription>{message}</NativeM3AlertDescription>
          </NativeM3Alert>
        )}
        <ul className="mt-6 divide-y divide-border">
          {Object.values(state.devices).map((row) => (
            <li key={row.id} className="grid gap-3 py-5 sm:grid-cols-[minmax(0,1fr)_auto]">
              <div className="min-w-0">
                <p className="text-title-large font-bold wrap-anywhere">
                  {row.label} · {row.role}
                </p>
                <p className="mt-2 text-body-medium">
                  Notifications: {row.permission} · Sound:{" "}
                  {row.soundConfirmed ? "Confirmed heard" : "Not confirmed"} · Local reconnect:{" "}
                  {row.reconnectAt ? "Passed" : "Not tested"}
                </p>
                <p className="mt-2 text-body-small break-all text-muted-foreground">
                  {row.browser}
                </p>
                <p className="mt-2 text-body-small text-muted-foreground">
                  Last checked: {new Date(row.checkedAt).toLocaleString("en-IN")} · Live connection
                  unverified
                </p>
              </div>
              <div className="flex flex-wrap items-start gap-3">
                <AdminActivityBadge ids={[`device:${row.id}`]} interactive />
                <Button onClick={() => setRemove(row.id)} variant={"outline"}>
                  Remove device
                </Button>
              </div>
            </li>
          ))}
        </ul>
        {!Object.keys(state.devices).length && (
          <p className="mt-5 text-body-medium text-muted-foreground">
            No devices registered. Open this page on each station browser to run its checks.
          </p>
        )}
        <AdminConfirm
          open={!!remove}
          onOpenChange={(open) => {
            if (!open) setRemove(null);
          }}
          title="Remove this device?"
          description="Remove its saved preview registration and test evidence."
          action="Remove device"
          destructive
          onConfirm={() => {
            if (!remove) return;
            try {
              restaurantPreview.dispatch({
                type: "adminDeviceRemove",
                id: remove,
                expectedRevision: state.devices[remove]?.revision ?? 0,
              });
              if (deviceId === remove) setDeviceId("");
            } catch (cause) {
              setMessage(cause instanceof Error ? cause.message : "Could not remove the device.");
            }
            setRemove(null);
          }}
        />
      </NativeM3CardContent>
    </NativeM3Card>
  );
}

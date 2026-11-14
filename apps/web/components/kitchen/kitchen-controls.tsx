"use client";

import { type ReactNode, useEffect, useId, useRef, useState } from "react";

import { IconVolume } from "@tabler/icons-react";
import { Button } from "@workspace/ui/components/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/m3e/select";
import { Switch } from "@workspace/ui/components/m3e/switch";

import styles from "./kitchen-workspace.module.css";

export function KitchenPreferenceSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: readonly { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  const id = useId();
  return (
    <div className="grid min-w-0 gap-2">
      <label id={id} className="text-caption font-semibold text-muted-foreground">
        {label}
      </label>
      <Select
        items={options}
        value={value}
        onValueChange={(next) => {
          if (next !== null) onChange(next);
        }}
      >
        <SelectTrigger aria-labelledby={id} className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export function KitchenPreferenceSwitch({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: ReactNode;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  const id = useId();
  return (
    <label htmlFor={id} className={styles.preferenceRow}>
      <span className="min-w-0">
        <span className="block text-sm font-semibold">{label}</span>
        <span id={`${id}-description`} className="mt-1 block text-sm/6 text-muted-foreground">
          {description}
        </span>
      </span>
      <span className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center">
        <Switch
          id={id}
          checked={checked}
          onCheckedChange={onChange}
          aria-describedby={`${id}-description`}
          className={styles.availabilitySwitch}
        />
      </span>
    </label>
  );
}

/** A user-triggered device check only; never synthesizes incoming-order alerts. */
export function KitchenSoundTest() {
  const audio = useRef<AudioContext | null>(null);
  const [status, setStatus] = useState<"idle" | "playing" | "played" | "failed">("idle");
  useEffect(
    () => () => {
      const context = audio.current;
      audio.current = null;
      if (context && context.state !== "closed") void context.close().catch(() => {});
    },
    [],
  );

  async function play() {
    if (audio.current) return;
    setStatus("playing");
    let context: AudioContext | null = null;
    try {
      context = new AudioContext();
      audio.current = context;
      if (context.state === "suspended") await context.resume();
      if (audio.current !== context) return;
      if (context.state !== "running") throw new Error("Audio is not running");
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const start = context.currentTime;
      oscillator.frequency.setValueAtTime(660, start);
      oscillator.frequency.setValueAtTime(880, start + 0.12);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.06, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.28);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.onended = () => {
        if (audio.current === context) {
          audio.current = null;
          setStatus("played");
        }
        if (context && context.state !== "closed") void context.close().catch(() => {});
      };
      oscillator.start(start);
      oscillator.stop(start + 0.3);
    } catch {
      if (audio.current === context) {
        audio.current = null;
        setStatus("failed");
      }
      if (context && context.state !== "closed") void context.close().catch(() => {});
    }
  }

  return (
    <div className="grid justify-items-start gap-2">
      <Button
        variant="outline"
        size="sm"
        disabled={status === "playing"}
        onClick={() => void play()}
      >
        <IconVolume aria-hidden="true" className="size-4" />
        {status === "playing" ? "Playing test sound…" : "Play test sound"}
      </Button>
      <p
        role="status"
        className={`text-caption ${status === "failed" ? "text-restaurant-error-ink" : "text-muted-foreground"}`}
      >
        {status === "failed"
          ? "Sound could not play. Check browser/device audio and try again."
          : status === "played"
            ? "Test sound played. Check that you could hear it."
            : "Plays a short tone on this device only."}
      </p>
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";

import { useHaptics } from "@workspace/ui/behavior/haptics";
import { Button } from "@workspace/ui/components/m3e/button";
import { ButtonGroup } from "@workspace/ui/components/m3e/button-group";
import { Card, CardContent } from "@workspace/ui/components/m3e/card";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { LoadingIndicator } from "@workspace/ui/components/m3e/loading-indicator";
import { toast } from "@workspace/ui/components/m3e/sonner";
import { Spinner } from "@workspace/ui/components/m3e/spinner";
import { Switch } from "@workspace/ui/components/m3e/switch";
import { useTheme } from "next-themes";

import { SnackbarIcon as StatusIcon } from "@/components/feedback/snackbar-icon";

import { type SnackbarExample, snackbarGroups } from "@/data/static/snackbar-examples";

function ExampleIcon({
  example,
  animated = false,
}: {
  example: SnackbarExample;
  animated?: boolean;
}) {
  if (animated && example.progress === "expressive") {
    return (
      <LoadingIndicator
        size={24}
        className="text-inverse-primary"
        aria-hidden
        role="presentation"
      />
    );
  }
  if (animated && example.progress === "spinner") {
    return <Spinner className="text-inverse-primary" aria-hidden role="presentation" />;
  }
  return <StatusIcon name={example.icon} />;
}

export function SnackbarShowcase() {
  const haptics = useHaptics();
  const { theme, setTheme } = useTheme();
  const [pending, setPending] = useState<string | null>(null);
  const sequence = useRef(0);
  const progressId = useRef<string | number | null>(null);
  const showButtons = useRef(new Map<string, HTMLButtonElement>());

  useEffect(() => () => toast.dismiss(), []);

  function clear() {
    haptics.feedback("tap");
    setPending(null);
    toast.dismiss();
  }

  function show(example: SnackbarExample) {
    haptics.feedback("tap");
    toast.dismiss();
    const id = `snackbar-preview-${++sequence.current}`;
    setPending(example.progress ? example.id : null);
    toast[example.type === "default" ? "message" : example.type](example.message, {
      id,
      description: example.description,
      icon: <ExampleIcon example={example} animated />,
      closeButton: true,
      duration: example.progress || example.persistent ? Infinity : undefined,
      actionOnNewLine: example.actionOnNewLine,
      action: example.action
        ? {
            label: example.action.label,
            onClick: () => {
              haptics.feedback("tap");
              toast.info(example.action!.result, {
                icon: <StatusIcon name="chat-bubbles-question-24" />,
                closeButton: true,
              });
            },
          }
        : undefined,
      onDismiss: () => setPending((current) => (current === example.id ? null : current)),
    });
    return id;
  }

  function finish(outcome: "success" | "error" | "canceled") {
    if (progressId.current === null || pending === null) return;
    haptics.feedback("tap");
    const id = progressId.current;
    showButtons.current.get(pending)?.focus();
    setPending(null);
    progressId.current = null;
    const messages = {
      success: {
        message: "Sample task completed",
        description: "The pending snackbar was updated in place.",
        icon: "checkmark-circle-24",
      },
      error: {
        message: "Sample task could not finish",
        description: "Your work is safe. You can start the preview again.",
        icon: "dismiss-circle-24",
      },
      canceled: {
        message: "Sample task canceled",
        description: "No changes were made.",
        icon: "calendar-cancel-24",
      },
    };
    const result = messages[outcome];
    toast[outcome === "canceled" ? "info" : outcome](result.message, {
      id,
      description: result.description,
      icon: <StatusIcon name={result.icon} />,
      closeButton: true,
    });
  }

  function playQueue() {
    clear();
    for (const example of snackbarGroups[0]!.examples.filter((item) =>
      ["success", "info", "neutral"].includes(item.id),
    )) {
      toast.message(example.message, {
        description: example.description,
        icon: <StatusIcon name={example.icon} />,
        duration: 2500,
        closeButton: true,
      });
    }
  }

  return (
    <>
      <Card variant="filled" size="lg">
        <CardContent>
          <div className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-center">
            <div className="space-y-4">
              <div className="space-y-2">
                <h2 className="text-headline-small">A little feedback. A clear next step.</h2>
                <p className="max-w-prose text-body-medium text-on-surface-variant">
                  Try a status below. One snackbar appears at a time, with Fluent Color icons, a
                  useful message, and an action when it helps.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Button onClick={() => show(snackbarGroups[0]!.examples[0]!)}>
                  <Icon name="play_arrow" data-icon="inline-start" />
                  Try success
                </Button>
                <Button variant="outlined" onClick={playQueue}>
                  Try a queue
                </Button>
                <Button variant="text" onClick={clear}>
                  Dismiss all
                </Button>
              </div>
            </div>
            <div className="space-y-5">
              <ButtonGroup aria-label="Preview appearance">
                {(["light", "dark", "system"] as const).map((mode) => (
                  <Button
                    key={mode}
                    variant={theme === mode ? "filled" : "outlined"}
                    aria-pressed={theme === mode}
                    onClick={() => {
                      haptics.feedback("selection");
                      setTheme(mode);
                    }}
                  >
                    {mode === "system" ? "Device" : mode === "light" ? "Light" : "Dark"}
                  </Button>
                ))}
              </ButtonGroup>
              <label className="flex w-fit cursor-pointer items-center gap-4 text-body-medium">
                <Switch checked={haptics.enabled} onCheckedChange={haptics.setEnabled} icons />
                Haptic feedback
              </label>
              <p className="max-w-64 text-body-small text-on-surface-variant">
                Tap feedback on supported phones. Your preference is saved.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <nav aria-label="Snackbar categories" className="my-8 flex flex-wrap gap-2">
        {snackbarGroups.map((group) => (
          <Button
            key={group.id}
            variant="text"
            render={<a href={`#${group.id}`} />}
            nativeButton={false}
          >
            {group.title}
          </Button>
        ))}
      </nav>

      <div className="grid gap-x-14 gap-y-12 lg:grid-cols-2">
        {snackbarGroups.map((group) => (
          <section
            key={group.id}
            id={group.id}
            aria-labelledby={`${group.id}-heading`}
            className="min-w-0 scroll-mt-6"
          >
            <h2 id={`${group.id}-heading`} className="text-headline-small">
              {group.title}
            </h2>
            <p className="mt-3 text-body-medium text-on-surface-variant">{group.description}</p>
            <ul className="mt-5 divide-y divide-outline-variant">
              {group.examples.map((example) => (
                <li key={example.id} className="py-5">
                  <div className="flex items-start gap-3">
                    <span
                      className={example.type === "error" ? "mt-1 text-error" : "mt-1 text-primary"}
                    >
                      <ExampleIcon example={example} />
                    </span>
                    <div className="min-w-0 flex-1 space-y-1">
                      <h3 className="text-title-medium">{example.label}</h3>
                      <p className="text-body-medium text-on-surface-variant">{example.message}</p>
                    </div>
                    <Button
                      ref={(element) => {
                        if (element) showButtons.current.set(example.id, element);
                        else showButtons.current.delete(example.id);
                      }}
                      variant="tonal"
                      aria-label={`Show ${example.label.toLowerCase()} snackbar`}
                      onClick={() => {
                        const id = show(example);
                        progressId.current = example.progress ? id : null;
                      }}
                    >
                      Show
                    </Button>
                  </div>
                  {pending === example.id && example.progress ? (
                    <div className="mt-4 space-y-3 pl-9">
                      <p role="status" className="text-body-small text-on-surface-variant">
                        Preview running. Choose its outcome:
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <Button variant="outlined" onClick={() => finish("success")}>
                          Complete
                        </Button>
                        <Button variant="outlined" onClick={() => finish("error")}>
                          Fail
                        </Button>
                        <Button variant="text" onClick={() => finish("canceled")}>
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <footer className="mt-12 space-y-3 border-t border-outline-variant pt-8 text-body-medium text-on-surface-variant">
        <p>
          Messages pause while hovered or focused. Actionable messages wait until you act or dismiss
          them.
        </p>
        <p>
          These are sample previews. No orders, payments, messages, or service requests are sent.
        </p>
      </footer>
    </>
  );
}

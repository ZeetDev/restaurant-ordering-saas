"use client";

import { type ComponentProps, useCallback, useEffect, useId, useRef } from "react";

import { FormValidationSummary } from "@workspace/ui/behavior/form-validation-summary";
import { hapticFeedback } from "@workspace/ui/behavior/haptics";
import { toast } from "@workspace/ui/components/m3e/sonner";

import { SnackbarIcon } from "@/components/feedback/snackbar-icon";

const icons = {
  error: "dismiss-circle-24",
  success: "checkmark-circle-24",
  warning: "warning-24",
  info: "chat-bubbles-question-24",
} as const;

export function authSnackbar(message: string, type: keyof typeof icons = "info") {
  return toast[type](message, {
    id: "auth-action-feedback",
    icon: <SnackbarIcon name={icons[type]} />,
    closeButton: true,
    duration: 8000,
    onDismiss: (_, reason) => {
      if (reason === "close" || reason === "action") hapticFeedback("selection");
    },
  });
}

/** Announces action results without moving focus away from the form. */
export function AuthNotice({
  message,
  type = "error",
  revision = 0,
}: {
  message: string;
  type?: keyof typeof icons;
  revision?: number;
}) {
  const id = useId();
  const emission = useRef(0);
  const lastResult = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (!message) return;
    if (revision > 0 && lastResult.current !== revision) {
      lastResult.current = revision;
      if (type === "success" || type === "error") hapticFeedback(type);
    }
    const notificationId = `${id}-${++emission.current}`;
    toast[type](message, {
      id: notificationId,
      icon: <SnackbarIcon name={icons[type]} />,
      closeButton: true,
      duration: 8000,
      onDismiss: (_, reason) => {
        if (reason === "close" || reason === "action") hapticFeedback("selection");
      },
    });
    return () => toast.dismiss(notificationId);
  }, [id, message, type, revision]);
  return null;
}

function validationFeedback(firstFieldId: string, id: string, onDismiss: () => void) {
  toast.warning("Check the highlighted fields", {
    id,
    onDismiss: (_, reason) => {
      if (reason === "close" || reason === "action") hapticFeedback("selection");
      onDismiss();
    },
    icon: <SnackbarIcon name="warning-24" />,
    closeButton: true,
    action: {
      label: "Review",
      onClick: () => document.getElementById(firstFieldId)?.focus(),
    },
  });
}

export function AuthValidationSummary(
  props: Omit<ComponentProps<typeof FormValidationSummary>, "onInvalid">,
) {
  const base = useId();
  const sequence = useRef(0);
  const active = useRef<string | null>(null);
  const publish = useCallback((first: string, id: string) => {
    validationFeedback(first, id, () => {
      if (active.current === id) active.current = null;
    });
  }, []);
  const onInvalid = useCallback(
    (_message: string, first: string) => {
      hapticFeedback("error");
      if (active.current) toast.dismiss(active.current);
      const id = `${base}-${++sequence.current}`;
      active.current = id;
      publish(first, id);
    },
    [base, publish],
  );
  const issues = Object.entries(props.errors).filter((entry) => entry[1]);
  const first = issues[0] ? `${props.prefix}-${issues[0][0]}` : undefined;
  useEffect(
    () => () => {
      if (active.current) toast.dismiss(active.current);
    },
    [],
  );
  useEffect(() => {
    if (!active.current) return;
    if (first) publish(first, active.current);
    else toast.dismiss(active.current);
  }, [first, publish]);
  return <FormValidationSummary {...props} onInvalid={onInvalid} />;
}

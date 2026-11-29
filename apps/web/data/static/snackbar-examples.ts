import type { SnackbarType } from "@workspace/ui/components/m3e/sonner";

export type SnackbarExample = {
  id: string;
  label: string;
  icon: string;
  type: SnackbarType;
  message: string;
  description: string;
  action?: { label: string; result: string };
  progress?: "expressive" | "spinner";
  persistent?: boolean;
  actionOnNewLine?: boolean;
};

export const snackbarGroups: {
  id: string;
  title: string;
  description: string;
  examples: SnackbarExample[];
}[] = [
  {
    id: "feedback",
    title: "Everyday feedback",
    description: "Clear outcomes, a little context, and a useful next step.",
    examples: [
      {
        id: "success",
        label: "Success",
        icon: "checkmark-circle-24",
        type: "success",
        message: "Changes saved",
        description: "Your sample menu is up to date.",
      },
      {
        id: "error",
        label: "Error",
        icon: "dismiss-circle-24",
        type: "error",
        message: "Changes could not be saved",
        description: "Your draft is safe. Try saving again.",
        action: { label: "Retry", result: "Sample changes saved on retry" },
      },
      {
        id: "warning",
        label: "Warning",
        icon: "warning-24",
        type: "warning",
        message: "Stock is running low",
        description: "Only two portions remain in this sample menu.",
        action: { label: "Review", result: "Sample stock warning reviewed" },
      },
      {
        id: "info",
        label: "Information",
        icon: "chat-bubbles-question-24",
        type: "info",
        message: "Your draft is private",
        description: "Guests see changes only after you publish.",
      },
      {
        id: "neutral",
        label: "Neutral message",
        icon: "chat-24",
        type: "default",
        message: "Nothing has changed",
        description: "Your sample settings already match this selection.",
      },
    ],
  },
  {
    id: "progress",
    title: "Work in progress",
    description: "Pending stays pending until you choose an outcome in the playground.",
    examples: [
      {
        id: "loading",
        label: "Expressive loading",
        icon: "arrow-sync-24",
        type: "loading",
        message: "Saving your changes…",
        description: "Choose success, error, or cancel to finish this preview.",
        progress: "expressive",
      },
      {
        id: "spinner",
        label: "Spinner",
        icon: "arrow-sync-24",
        type: "loading",
        message: "Preparing your export…",
        description: "A compact circular indicator for an ongoing task.",
        progress: "spinner",
      },
      {
        id: "syncing",
        label: "Syncing",
        icon: "arrow-sync-24",
        type: "loading",
        message: "Syncing the sample menu…",
        description: "Keep the current task visible while it is being updated.",
        progress: "spinner",
      },
      {
        id: "queued",
        label: "Queued",
        icon: "document-folder-24",
        type: "info",
        message: "Export added to the queue",
        description: "It will start after the current sample export.",
      },
      {
        id: "paused",
        label: "Paused",
        icon: "clock-24",
        type: "warning",
        message: "Sample upload paused",
        description: "You can resume when you are ready.",
        action: { label: "Resume", result: "Sample upload resumed" },
      },
    ],
  },
  {
    id: "notices",
    title: "Notifications & reminders",
    description: "Messages that bring a change, a task, or a useful detail to your attention.",
    examples: [
      {
        id: "notification",
        label: "Notification",
        icon: "alert-24",
        type: "info",
        message: "A new sample message arrived",
        description: "Table 08 has a question about the menu.",
        action: { label: "Read", result: "Sample message marked as read" },
      },
      {
        id: "reminder",
        label: "Reminder",
        icon: "clock-alarm-24",
        type: "info",
        message: "Review tomorrow’s menu",
        description: "Your sample reminder is due this afternoon.",
        action: { label: "Snooze", result: "Sample reminder snoozed" },
      },
      {
        id: "update",
        label: "Update available",
        icon: "arrow-square-down-24",
        type: "info",
        message: "A menu update is available",
        description: "Refresh this preview to view the sample changes.",
        action: { label: "Refresh", result: "Sample menu update loaded" },
      },
      {
        id: "announcement",
        label: "Announcement",
        icon: "megaphone-loud-24",
        type: "info",
        message: "New opening hours",
        description: "The sample restaurant opens at 10 am tomorrow.",
      },
      {
        id: "scheduled",
        label: "Scheduled",
        icon: "calendar-checkmark-24",
        type: "success",
        message: "Menu changes scheduled",
        description: "This sample update is set for tomorrow at 9 am.",
      },
    ],
  },
  {
    id: "recovery",
    title: "Recovery & next steps",
    description: "Keep the message specific and give people a way forward.",
    examples: [
      {
        id: "offline",
        label: "Offline",
        icon: "wifi-warning-24",
        type: "warning",
        message: "You’re offline",
        description: "Your sample draft is kept here. Reconnect to continue.",
        persistent: true,
        action: { label: "Reconnect", result: "Sample connection restored" },
      },
      {
        id: "reconnected",
        label: "Reconnected",
        icon: "wifi-24",
        type: "success",
        message: "You’re back online",
        description: "Your sample workspace is connected again.",
      },
      {
        id: "undo",
        label: "Undo an action",
        icon: "arrow-clockwise-dashes-24",
        type: "default",
        message: "Sample item removed",
        description: "You can restore it before leaving this preview.",
        action: { label: "Undo", result: "Sample item restored" },
      },
      {
        id: "canceled",
        label: "Canceled",
        icon: "calendar-cancel-24",
        type: "info",
        message: "Export canceled",
        description: "No sample file was created.",
      },
      {
        id: "expired",
        label: "Session expired",
        icon: "clock-alarm-24",
        type: "warning",
        message: "Your sample session has expired",
        description: "Sign in again to continue working.",
        action: {
          label: "Sign in",
          result: "Sign-in action previewed. Your real session is unchanged.",
        },
      },
      {
        id: "permission",
        label: "Permission required",
        icon: "shield-24",
        type: "error",
        message: "You don’t have access to this setting",
        description: "Ask an owner to update your sample permissions.",
        action: {
          label: "Request access",
          result: "Access-request action previewed. No request was sent.",
        },
        actionOnNewLine: true,
      },
      {
        id: "long",
        label: "Long message",
        icon: "chat-bubbles-question-24",
        type: "info",
        message: "Some sample items need your attention before publishing",
        description:
          "Review item names, prices, and availability. Your saved draft stays available while you make changes.",
        action: { label: "Review changes", result: "Sample changes reviewed" },
        actionOnNewLine: true,
      },
    ],
  },
];

import type { AdminSetupKind, AdminSetupValues } from "../data/static/admin-configuration";

// @ts-expect-error Native Node tests load TypeScript source directly.
import { isPreviewImage } from "./admin-image.ts";
// @ts-expect-error Native Node tests load TypeScript source directly.
import { restaurantPhoneError, restaurantPhoneNumber } from "./restaurant-phone.ts";
import type { RestaurantPreviewState } from "./restaurant-preview-model";

export function validateAdminConfiguration<K extends AdminSetupKind>(
  kind: K,
  value: AdminSetupValues[K],
  country = "IN",
): Record<string, string> {
  const errors: Record<string, string> = {};
  if (kind === "profile") {
    const draft = value as AdminSetupValues["profile"];
    if (draft.logo && !isPreviewImage(draft.logo)) errors.logo = "Upload a supported logo image.";
    if (typeof draft.welcome !== "string" || draft.welcome.length > 120)
      errors.welcome = "Keep the welcome message within 120 characters.";
    for (const key of ["name", "outlet"] as const)
      if (!draft[key].trim() || draft[key].trim().length > 80)
        errors[key] = "Enter 1–80 characters.";
    if (!/^[a-zA-Z0-9]{1,3}$/.test(draft.initials)) errors.initials = "Use 1–3 letters or numbers.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email) || draft.email.length > 120)
      errors.email = "Enter a valid contact email.";
    if (!restaurantPhoneNumber(draft.phone, country)) errors.phone = restaurantPhoneError(country);
    if (!draft.address.trim() || draft.address.length > 240)
      errors.address = "Enter an address of 1–240 characters.";
  } else if (kind === "rules") {
    const draft = value as AdminSetupValues["rules"];
    for (const key of [
      "customerOrdering",
      "requireAcceptance",
      "itemInstructions",
      "assistedOrders",
      "serviceRequests",
      "billRequests",
    ] as const)
      if (typeof draft[key] !== "boolean") errors[key] = "Choose an on/off value.";
    if (draft.visitStart !== "staff") errors.visitStart = "Visits must be activated by staff.";
    if (!["ask", "table-seats"].includes(draft.guestCount))
      errors.guestCount = "Choose a guest-count proposal.";
    if (draft.message.length > 140) errors.message = "Keep the service message to 140 characters.";
  } else if (kind === "notifications") {
    const draft = value as AdminSetupValues["notifications"];
    for (const key of [
      "newOrders",
      "readyOrders",
      "serviceRequests",
      "billHandoffs",
      "sound",
      "kitchenAttention",
      "counterTokens",
    ] as const)
      if (typeof draft[key] !== "boolean") errors[key] = "Choose an on/off value.";
    if (!/^\d+$/.test(draft.volume) || Number(draft.volume) > 100)
      errors.volume = "Choose volume from 0–100.";
    if (
      !/^\d+$/.test(draft.reminderMinutes) ||
      Number(draft.reminderMinutes) < 1 ||
      Number(draft.reminderMinutes) > 30
    )
      errors.reminderMinutes = "Choose a reminder from 1–30 minutes.";
    for (const key of ["kitchenLabel", "floorLabel", "cashierLabel"] as const)
      if (!draft[key].trim() || draft[key].length > 60)
        errors[key] = "Use a station label of 1–60 characters.";
  } else {
    const rows = value as AdminSetupValues["categories"];
    if (!Array.isArray(rows) || rows.length < 1 || rows.length > 30)
      return { categories: "Keep 1–30 proposed categories." };
    const ids = new Set<string>();
    const names = new Map<string, string>();
    for (const row of rows) {
      const name = row.name.trim().toLowerCase();
      if (!row.id || row.id.length > 100 || ids.has(row.id) || typeof row.visible !== "boolean")
        errors.categories = "Category identity or visibility is invalid. Reload the saved draft.";
      if (!name || row.name.trim().length > 60)
        errors[`category-${row.id}-name`] = "Enter a category name of 1–60 characters.";
      if (name && names.has(name)) {
        errors[`category-${names.get(name)}-name`] = "Use a unique category name.";
        errors[`category-${row.id}-name`] = "Use a unique category name.";
      }
      if (row.description.length > 140)
        errors[`category-${row.id}-description`] = "Keep the description to 140 characters.";
      ids.add(row.id);
      names.set(name, row.id);
    }
    if (!rows.some((row) => row.visible))
      errors.categories = "Keep at least one category visible in the layout draft.";
  }
  return errors;
}
// @ts-expect-error Native Node tests load TypeScript source directly.
import { validateBillingSettings } from "./admin-records.ts";
// @ts-expect-error Native Node tests load TypeScript source directly.
import { requiredOptionsIssue } from "./admin-setup.ts";

function signature(value: unknown) {
  let hash = 0xcbf29ce484222325n;
  for (const character of JSON.stringify(value))
    hash = BigInt.asUintN(64, (hash ^ BigInt(character.codePointAt(0)!)) * 0x100000001b3n);
  return hash.toString(16);
}
export type AdminReviewStep = {
  id: string;
  title: string;
  href: string;
  revision: string;
  available: boolean;
  description: string;
  reviewed: boolean;
  activityIds: string[];
};
export function adminReviewSteps(state: RestaurantPreviewState): AdminReviewStep[] {
  const configs = state.adminSetupDrafts;
  const visible = state.menu.items.filter((item) => item.detail?.visible !== false);
  const hasCustomerItems = visible.some((item) =>
    configs.categories.value.some((category) => category.id === item.category && category.visible),
  );
  const optionIssues = visible.flatMap((item) =>
    requiredOptionsIssue(state.optionGroups[item.id]) ? [item.name] : [],
  );
  const optionsValid = optionIssues.length === 0;
  const tableRevision = signature(
    state.tables
      .map((table) => [
        table.number,
        table.setupRevision ?? 0,
        table.enabled !== false,
        table.seats,
      ])
      .sort((a, b) => Number(a[0]) - Number(b[0])),
  );
  const definitions = [
    {
      id: "profile",
      title: "Restaurant profile",
      href: "/admin/setup/profile",
      revision: String(configs.profile.revision),
      available:
        configs.profile.revision > 0 &&
        !Object.keys(
          validateAdminConfiguration(
            "profile",
            configs.profile.value,
            state.localOnboarding?.details?.country || "IN",
          ),
        ).length,
      description: "Save valid restaurant identity, contact details and customer welcome text.",
    },
    {
      id: "menu",
      title: "Menu items & categories",
      href: "/admin/menu/categories",
      revision: signature([
        state.menu.items.map((item) => [item.id, item.revision]),
        configs.categories.revision,
      ]),
      available:
        hasCustomerItems &&
        configs.categories.revision > 0 &&
        visible.every(
          (item) =>
            item.price > 0 && configs.categories.value.some((row) => row.id === item.category),
        ),
      description:
        "Publish priced items and save the category names, visibility and display order.",
    },
    {
      id: "options",
      title: "Required options & add-ons",
      href: "/admin/menu/options",
      revision: signature([visible.map((item) => item.id), state.optionGroups]),
      available: optionsValid,
      description: optionsValid
        ? "Every published item’s option groups have valid minimums, maximums and prices. Review the guest selection flow."
        : `Complete required choices or option rules for: ${optionIssues.join(", ")}.`,
    },
    {
      id: "tables",
      title: "Tables & seating",
      href: "/admin/tables",
      revision: tableRevision,
      available:
        state.tables.some((table) => table.enabled !== false) &&
        state.tables.every((table) => table.seats > 0),
      description: "Review enabled tables, permanent identities and seating.",
    },
    {
      id: "qr",
      title: "QR downloads & printed check",
      href: "/admin/tables/print",
      revision: signature([tableRevision, state.qrEvidence]),
      available: state.tables
        .filter((table) => table.enabled !== false)
        .every((table) => {
          const evidence = state.qrEvidence[table.number];
          return (
            evidence?.setupRevision === (table.setupRevision ?? 0) &&
            (evidence.downloaded || evidence.printed) &&
            evidence.printed
          );
        }),
      description:
        "Generate each enabled table’s QR and confirm its printed preview was checked. Public-domain scanning remains a deployment check.",
    },
    {
      id: "staff",
      title: "Staff & roles",
      href: "/admin/staff",
      revision: signature(state.staff.map((member) => [member.id, member.revision]).sort()),
      available: ["owner", "kitchen", "floor", "cashier"].every((role) =>
        state.staff.some((member) => member.active && member.role === role),
      ),
      description: "Keep an active owner and an individual account for Kitchen, Floor and Cashier.",
    },
    {
      id: "billing",
      title: "Payment process & charges",
      href: "/admin/settings/payments",
      revision: String(state.billingDraft.revision),
      available:
        state.billingDraft.revision > 0 &&
        !Object.keys(validateBillingSettings(state.billingDraft.settings)).length,
      description:
        "Save valid payment choices and bill charges. Online UPI stays unavailable without a verified provider.",
    },
    {
      id: "notifications",
      title: "Device alerts & recovery",
      href: "/admin/settings/notifications",
      revision: signature([configs.notifications.revision, state.devices]),
      available:
        configs.notifications.revision > 0 &&
        configs.notifications.value.sound &&
        ["kitchen", "floor", "cashier"].every((role) =>
          Object.values(state.devices).some(
            (device) =>
              device.role === role &&
              device.permission === "granted" &&
              device.soundConfirmed &&
              !!device.reconnectAt,
          ),
        ),
      description:
        "Register each role’s browser, grant notifications, confirm sound and pass its local reconnect check.",
    },
    {
      id: "rules",
      title: "Ordering & visit rules",
      href: "/admin/setup/ordering",
      revision: String(configs.rules.revision),
      available:
        configs.rules.revision > 0 &&
        !Object.keys(validateAdminConfiguration("rules", configs.rules.value)).length,
      description:
        "Save ordering, staff acceptance, instructions and service-request rules; review settlement safeguards.",
    },
  ];
  return definitions.map((step) => ({
    ...step,
    activityIds:
      step.id === "menu"
        ? [
            "config:categories",
            ...state.menu.items.map((item) => `menu:${item.id}`),
            ...Object.keys(state.optionGroups).map((id) => `options:${id}`),
          ]
        : step.id === "qr"
          ? state.tables.map((table) => `qr:${table.number}`)
          : step.id === "tables"
            ? [...state.tables, ...Object.values(state.removedTables)].map(
                (table) => `table-setup:${table.number}`,
              )
            : step.id === "staff"
              ? state.staff.map((member) => `staff:${member.id}`)
              : step.id === "options"
                ? Object.keys(state.optionGroups).map((id) => `options:${id}`)
                : step.id === "notifications"
                  ? [
                      "config:notifications",
                      ...Object.keys(state.devices).map((id) => `device:${id}`),
                    ]
                  : [`config:${step.id}`],
    reviewed: step.available && state.adminSetupReviews[step.id] === step.revision,
  }));
}
export function adminReviewSignature(state: RestaurantPreviewState) {
  return signature(adminReviewSteps(state).map((step) => [step.id, step.revision, step.available]));
}

export function adminConfigurationStatus(state: RestaurantPreviewState, kind: string) {
  const mapping: Record<string, string[]> = {
    profile: ["profile"],
    categories: ["menu", "options"],
    tables: ["tables", "qr"],
    staff: ["staff"],
    billing: ["billing"],
    rules: ["rules"],
    notifications: ["notifications"],
  };
  const steps = adminReviewSteps(state).filter(
    (step) => kind === "checklist" || mapping[kind]?.includes(step.id),
  );
  const blocked = steps.filter((step) => !step.available);
  return {
    ready: steps.length > 0 && blocked.length === 0,
    label:
      blocked.length || !steps.length
        ? "Needs setup or testing"
        : steps.every((step) => step.reviewed)
          ? "Reviewed"
          : "Ready to review",
    description: blocked.map((step) => step.description).join(" "),
  };
}

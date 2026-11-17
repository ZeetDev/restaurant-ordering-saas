import type { AdminMenuDraft } from "../data/static/admin-menu";
// @ts-expect-error Native Node tests load TypeScript source directly.
import * as menuFixtures from "../data/static/admin-menu.ts";
import type { AdminOptionGroup, AdminOptionsRecord } from "../data/static/admin-setup";
// @ts-expect-error Native Node tests load TypeScript source directly.
import { adminImportHeaders } from "../data/static/admin-setup.ts";
import type { FloorTable } from "../data/static/floor-staff-dashboard";
import type { KitchenMenuItem } from "../data/static/kitchen-menu";

// @ts-expect-error Native Node tests load TypeScript source directly.
import { adminDraftForItem, validateAdminMenuDraft } from "./admin-menu.ts";

export function tableQrPath(number: number) {
  if (!Number.isInteger(number) || number < 1 || number > 999)
    throw new Error("Invalid table number.");
  return `/qr-preview/spice-garden/${number}`;
}

export function validateOptionGroups(groups: readonly AdminOptionGroup[]) {
  if (groups.length > 8) throw new Error("Use up to eight option groups per item.");
  const names = new Set<string>();
  const ids = new Set<string>();
  for (const group of groups) {
    const name = group.name.trim().toLocaleLowerCase();
    if (!group.id || ids.has(group.id) || !name || name.length > 60 || names.has(name))
      throw new Error("Give each group a unique name of 1–60 characters.");
    names.add(name);
    ids.add(group.id);
    if (
      group.instruction.length > 120 ||
      !Number.isInteger(group.min) ||
      !Number.isInteger(group.max) ||
      group.min < 0 ||
      group.max < 1 ||
      group.min > group.max ||
      group.max > group.options.length ||
      group.options.length > 12
    )
      throw new Error("Set valid minimum/maximum choices and keep 1–12 options per group.");
    const optionNames = new Set<string>();
    const optionIds = new Set<string>();
    for (const option of group.options) {
      const label = option.name.trim().toLocaleLowerCase();
      if (
        !option.id ||
        optionIds.has(option.id) ||
        !label ||
        label.length > 60 ||
        optionNames.has(label) ||
        !Number.isInteger(option.price) ||
        option.price < 0 ||
        option.price > 100000
      )
        throw new Error(
          "Options need unique names and a whole-rupee price difference of ₹0–₹1,00,000.",
        );
      optionNames.add(label);
      optionIds.add(option.id);
    }
    if (group.options.filter((option) => option.default).length > group.max)
      throw new Error("Default choices cannot exceed the group’s maximum.");
  }
}

export function requiredOptionsIssue(record: AdminOptionsRecord | undefined) {
  if (record?.requiresSelection && !record.groups.some((group) => group.min > 0))
    return "This item needs a required option group. Add one or explicitly change the item’s variant requirement.";
  try {
    validateOptionGroups(record?.groups ?? []);
  } catch (cause) {
    return cause instanceof Error ? cause.message : "Review the option setup.";
  }
  return "";
}

export function optionSelection(
  groups: readonly AdminOptionGroup[],
  selected: Record<string, string[]>,
) {
  let price = 0;
  const errors: string[] = [];
  for (const group of groups) {
    const ids = [...new Set(selected[group.id] ?? [])];
    if (
      !Number.isInteger(group.min) ||
      !Number.isInteger(group.max) ||
      group.min < 0 ||
      group.max < 1 ||
      group.min > group.max
    ) {
      errors.push(`${group.name || "Group"}: review the selection limits.`);
      continue;
    }
    if (
      ids.length < group.min ||
      ids.length > group.max ||
      ids.some((id) => !group.options.some((option) => option.id === id))
    )
      errors.push(`${group.name}: choose ${group.min}–${group.max} options.`);
    price += group.options
      .filter((option) => ids.includes(option.id))
      .reduce((total, option) => total + option.price, 0);
  }
  return { price, errors };
}

export type AdminImportRow = {
  key: string;
  draft: AdminMenuDraft;
  expectedRevision: number;
  expectedDraftRevision: number;
  include: boolean;
  issues: string[];
  update: boolean;
  imageFilename?: string;
};

/** RFC-style quoted CSV, bounded before parsing; no workbook macros or remote image loading. */
export function parseMenuCsv(
  text: string,
  items: readonly KitchenMenuItem[],
  draftRevisions: Record<string, { revision: number }> = {},
  categories = menuFixtures.adminMenuCategories,
): AdminImportRow[] {
  if (text.length > 5 * 1024 * 1024) throw new Error("Choose a CSV file smaller than 5 MB.");
  const records: string[][] = [];
  let record: string[] = [];
  let field = "";
  let quoted = false;
  let closed = false;
  const csv = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < csv.length; i++) {
    const char = csv[i]!;
    if (quoted) {
      if (char === '"') {
        if (csv[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          quoted = false;
          closed = true;
        }
      } else field += char;
    } else if (char === '"' && !field && !closed) quoted = true;
    else if (char === ",") {
      record.push(field);
      field = "";
      closed = false;
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && csv[i + 1] === "\n") i++;
      record.push(field);
      if (record.some((cell) => cell.trim())) records.push(record);
      record = [];
      field = "";
      closed = false;
    } else if (closed && char.trim())
      throw new Error("Invalid CSV quoting. Export the sheet as CSV and try again.");
    else if (char === '"') throw new Error("Put fields containing quotes inside double quotes.");
    else if (!closed) field += char;
    if (records.length > 201) throw new Error("Import up to 200 rows at a time.");
  }
  if (quoted) throw new Error("A CSV field has an unclosed quote.");
  record.push(field);
  if (record.some((cell) => cell.trim())) records.push(record);
  const header = records.shift()?.map((cell) => cell.trim().toLowerCase());
  if (
    !header ||
    adminImportHeaders.some((name) => !header.includes(name)) ||
    new Set(header).size !== header.length
  )
    throw new Error(
      "Use the CSV template with category, name, price, description, food_type, available and image columns.",
    );
  if (!records.length || records.length > 200) throw new Error("Include 1–200 menu item rows.");
  return records.map((cells, index) => {
    const value = (name: string) => (cells[header.indexOf(name)] ?? "").trim();
    const existing = items.find(
      (item) => item.name.toLocaleLowerCase() === value("name").toLocaleLowerCase(),
    );
    const base = existing ? adminDraftForItem(existing) : menuFixtures.emptyAdminMenuDraft;
    const image = menuFixtures.adminMenuImages.find(
      (entry) => entry.src === value("image") || entry.src.split("/").at(-1) === value("image"),
    );
    const category = categories.find(
      (entry) =>
        entry.id === value("category") ||
        entry.label.toLocaleLowerCase() === value("category").toLocaleLowerCase(),
    );
    const draft: AdminMenuDraft = {
      ...base,
      id: existing?.id ?? "",
      name: value("name"),
      category: category?.id ?? "",
      price: value("price"),
      shortDescription: value("description"),
      dietaryLabel: value("food_type") as AdminMenuDraft["dietaryLabel"],
      available: value("available").toLowerCase() === "true",
      image: image?.src ?? "",
    };
    const issues = Object.values(validateAdminMenuDraft(draft, categories)).filter(
      (issue): issue is string => !!issue,
    );
    if (!["Vegetarian", "Non-vegetarian"].includes(draft.dietaryLabel))
      issues.push("Choose Vegetarian or Non-vegetarian.");
    if (!["true", "false"].includes(value("available").toLowerCase()))
      issues.push("Availability must be true or false.");
    if (cells.length !== header.length)
      issues.push("The row has a different number of columns from the header.");
    return {
      key: `row-${index + 2}`,
      draft,
      include: true,
      expectedRevision: existing?.revision ?? 0,
      expectedDraftRevision: existing ? (draftRevisions[existing.id]?.revision ?? 0) : 0,
      update: !!existing,
      imageFilename: value("image"),
      issues,
    };
  });
}

export function validateTableSetup(
  tables: readonly FloorTable[],
  number: number,
  seats: number,
  area: string,
  expectedRevision: number,
) {
  if (
    !Number.isInteger(number) ||
    number < 1 ||
    number > 999 ||
    !Number.isInteger(seats) ||
    seats < 1 ||
    seats > 30 ||
    !area.trim() ||
    area.trim().length > 40
  )
    throw new Error("Use a table number from 1–999, 1–30 seats and an area of 1–40 characters.");
  const table = tables.find((entry) => entry.number === number);
  if ((table?.setupRevision ?? 0) !== expectedRevision)
    throw new Error("This table changed. Load its latest details before saving.");
  if (table && seats < table.guests)
    throw new Error("Seats cannot be fewer than the guests in the active visit.");
  if (!table && tables.length >= 100) throw new Error("This preview supports up to 100 tables.");
  return table;
}

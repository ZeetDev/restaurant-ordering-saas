import type { AdminOptionGroup } from "../data/static/admin-setup";
import type { CustomerMenuData, MenuItem } from "../data/static/customer-menu";

/** Repair obsolete choices without changing the rest of a guest's cart draft. */
export function normalizeMenuSelections(
  groups: readonly AdminOptionGroup[],
  selections: Record<string, string[]>,
): Record<string, string[]> {
  return Object.fromEntries(
    groups.map((group) => [
      group.id,
      [
        ...new Set(
          selections[group.id] ??
            group.options.filter((option) => option.default).map((option) => option.id),
        ),
      ]
        .filter((id) => group.options.some((option) => option.id === id))
        .slice(0, group.max),
    ]),
  );
}

/** The cart key includes choices so two configurations remain separate lines. */
export function configuredItemId(itemId: string, selections: Record<string, string[]>) {
  const choices = Object.entries(selections)
    .filter(([, ids]) => ids.length)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([group, ids]) => [group, [...ids].sort()]);
  return choices.length || Object.keys(selections).length
    ? `${itemId}~${encodeURIComponent(JSON.stringify(choices))}`
    : itemId;
}

export function itemConfiguration(id: string): {
  itemId: string;
  selections: Record<string, string[]>;
} {
  const [itemId = "", encoded] = id.split("~");
  try {
    const entries = encoded ? JSON.parse(decodeURIComponent(encoded)) : [];
    if (
      !Array.isArray(entries) ||
      entries.some(
        (row) =>
          !Array.isArray(row) ||
          typeof row[0] !== "string" ||
          !Array.isArray(row[1]) ||
          row[1].some((v: unknown) => typeof v !== "string"),
      )
    )
      throw new Error();
    return { itemId, selections: Object.fromEntries(entries) };
  } catch {
    return { itemId, selections: { __invalid: ["invalid"] } };
  }
}

export function resolveMenuItem(
  data: Pick<CustomerMenuData, "items">,
  id: string,
): MenuItem | undefined {
  const configuration = itemConfiguration(id);
  const { itemId } = configuration;
  const item = data.items.find((entry) => entry.id === itemId);
  if (!item) return undefined;
  const groups = item.optionGroups ?? [];
  const selections = id.includes("~")
    ? configuration.selections
    : Object.fromEntries(
        groups.map((group) => [
          group.id,
          group.options.filter((option) => option.default).map((option) => option.id),
        ]),
      );
  const selected = groups.flatMap((group) =>
    group.options
      .filter((option) => selections[group.id]?.includes(option.id))
      .map((option) => ({ group: group.name, name: option.name, price: option.price })),
  );
  const invalid =
    Object.keys(selections).some((key) => !groups.some((group) => group.id === key)) ||
    groups.some((group) => {
      const ids = selections[group.id] ?? [];
      return (
        ids.length < group.min ||
        ids.length > group.max ||
        new Set(ids).size !== ids.length ||
        ids.some((key) => !group.options.some((option) => option.id === key))
      );
    });
  return {
    ...item,
    id,
    baseItemId: itemId,
    selectedOptions: selected,
    optionSelections: selections,
    basePrice: item.basePrice ?? item.price,
    price: (item.basePrice ?? item.price) + selected.reduce((sum, option) => sum + option.price, 0),
    available: item.available && !invalid,
    configurationInvalid: invalid,
    categoryIds: id === itemId ? item.categoryIds : [],
  };
}

import {
  type BusinessTableDraft,
  parseBusinessTableCapacity,
  parseBusinessTableNumber,
  validateBusinessTables,
} from "./business-setup";

export type TableListEntry = { row: BusinessTableDraft; index: number };
export type TableListGroup = { label?: string; entries: TableListEntry[] };

export const tableSortOptions = [
  { value: "added", label: "Order added" },
  { value: "number-asc", label: "Table number ↑" },
  { value: "number-desc", label: "Table number ↓" },
  { value: "capacity-asc", label: "Capacity ↑" },
  { value: "capacity-desc", label: "Capacity ↓" },
] as const;

export type TableSort = (typeof tableSortOptions)[number]["value"];

export function tableCapacityLabel(capacity: number | null) {
  return capacity === null
    ? "Invalid capacity"
    : `${capacity} ${capacity === 1 ? "seat" : "seats"}`;
}

function compareNumbers(first: number | null, second: number | null, descending: boolean) {
  if (first === null) return second === null ? 0 : 1;
  if (second === null) return -1;
  return descending ? second - first : first - second;
}

export function tableListResults(
  rows: BusinessTableDraft[],
  {
    query,
    capacity,
    needsAttention,
    sort,
  }: {
    query: string;
    capacity: number | null;
    needsAttention: boolean;
    sort: TableSort;
  },
) {
  const search = query.trim().toLowerCase();
  const errors = needsAttention ? validateBusinessTables(rows) : {};
  const entries = rows.flatMap((row, index) => {
    if (search && !row.number.toLowerCase().includes(search)) return [];
    if (capacity !== null && parseBusinessTableCapacity(row.seats) !== capacity) return [];
    if (needsAttention && !errors[`table-${index}-number`] && !errors[`table-${index}-seats`])
      return [];
    return [{ row, index }];
  });

  if (sort === "added") return entries;
  const property = sort.startsWith("number-")
    ? ({ row }: TableListEntry) => parseBusinessTableNumber(row.number)
    : ({ row }: TableListEntry) => parseBusinessTableCapacity(row.seats);
  return entries.sort((a, b) => compareNumbers(property(a), property(b), sort.endsWith("-desc")));
}

export function tableListGroups(entries: TableListEntry[], descending: boolean): TableListGroup[] {
  const groups = new Map<number | null, TableListEntry[]>();
  for (const entry of entries) {
    const capacity = parseBusinessTableCapacity(entry.row.seats);
    const group = groups.get(capacity);
    if (group) group.push(entry);
    else groups.set(capacity, [entry]);
  }
  return [...groups]
    .sort(([a], [b]) => compareNumbers(a, b, descending))
    .map(([capacity, entries]) => ({ label: tableCapacityLabel(capacity), entries }));
}

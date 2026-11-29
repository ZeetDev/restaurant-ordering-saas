export type MultiSelectOption = { label: string; create?: boolean };

export const tagKey = (label: string) => label.trim().toLowerCase();

export function renameTag(
  labels: readonly string[],
  oldLabel: string,
  newLabel: string,
  maxLength = 30,
): { labels: string[]; error?: string } {
  const next = newLabel.trim();
  if (!next || next.length > maxLength)
    return { labels: [...labels], error: `Use 1–${maxLength} characters.` };
  if (labels.some((label) => tagKey(label) !== tagKey(oldLabel) && tagKey(label) === tagKey(next)))
    return { labels: [...labels], error: "A tag with this name already exists." };
  return { labels: labels.map((label) => (tagKey(label) === tagKey(oldLabel) ? next : label)) };
}

/** Reorder only a complete, unfiltered catalogue. A canceled/outside drop never calls this. */
export function reorderTags(labels: readonly string[], from: number, to: number): string[] {
  if (from < 0 || to < 0 || from >= labels.length || to >= labels.length) return [...labels];
  const next = [...labels];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item!);
  return next;
}

/** Preserve the first spelling while deduplicating whitespace and case variants. */
export function uniqueTags(labels: readonly string[]): string[] {
  const seen = new Set<string>();
  return labels.flatMap((label) => {
    const trimmed = label.trim();
    const key = tagKey(trimmed);
    if (!key || seen.has(key)) return [];
    seen.add(key);
    return [trimmed];
  });
}

export function multiSelectOptions(
  labels: readonly string[],
  query: string,
  canCreate: boolean,
  maxLength: number,
): MultiSelectOption[] {
  const options = uniqueTags(labels);
  const trimmed = query.trim();
  const key = tagKey(trimmed);
  const matches: MultiSelectOption[] = options
    .filter((label) => tagKey(label).includes(key))
    .map((label) => ({ label }));
  if (
    canCreate &&
    trimmed &&
    trimmed.length <= maxLength &&
    !options.some((label) => tagKey(label) === key)
  ) {
    matches.push({ label: trimmed, create: true });
  }
  return matches;
}

// @ts-expect-error Native Node tests load TypeScript source directly.
import { previewRestaurant } from "../data/static/restaurant-preview.ts";

/** Table identity stays in every demo URL, including reloads and copied links.
 * This namespace is preview-only; it is never a live table authorization token. */
export function customerPreviewTableNumber(slug: string) {
  if (!slug.startsWith("table-preview-")) return previewRestaurant.table;
  const match = /^table-preview-([1-9]\d{0,2})$/.exec(slug);
  if (!match) throw new Error("Invalid table preview code.");
  return Number(match[1]);
}

export function customerTablePreviewSlug(number: number) {
  if (!Number.isInteger(number) || number < 1 || number > 999)
    throw new Error("Invalid table preview code.");
  return `table-preview-${number}`;
}

import type { Metadata } from "next";

import { publicProduct } from "@/data/static/public-site";
import { previewRestaurant } from "@/data/static/restaurant-preview";

/** Server-rendered page identity for the current single-restaurant preview. */
export function pageMetadata(title: string, role?: string): Metadata {
  return { title: { absolute: [title, role, previewRestaurant.name].filter(Boolean).join(" · ") } };
}

export function publicPageMetadata(title: string): Metadata {
  return { title: { absolute: `${title} · ${publicProduct.name}` } };
}

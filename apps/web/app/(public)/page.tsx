import type { Metadata } from "next";

import { PublicHome } from "@/components/public/public-home";

import { publicProduct } from "@/data/static/public-site";

export const metadata: Metadata = {
  title: { absolute: `${publicProduct.name} · Restaurant ordering and service` },
  description: publicProduct.description,
};

export default function HomePage() {
  return <PublicHome />;
}

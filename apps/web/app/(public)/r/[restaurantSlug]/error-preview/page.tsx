import { notFound } from "next/navigation";

import { pageMetadata } from "@/lib/page-metadata";

export const metadata = pageMetadata("Error preview", "Customer ordering");

export default function CustomerErrorPreviewPage() {
  if (process.env.NODE_ENV === "production") notFound();
  throw new Error("Customer ordering error preview");
}

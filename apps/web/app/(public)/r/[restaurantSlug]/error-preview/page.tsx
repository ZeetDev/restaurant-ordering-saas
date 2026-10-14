import { notFound } from "next/navigation";

export default function CustomerErrorPreviewPage() {
  if (process.env.NODE_ENV === "production") notFound();
  throw new Error("Customer ordering error preview");
}

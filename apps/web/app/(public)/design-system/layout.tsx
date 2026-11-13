import { notFound } from "next/navigation";

import { previewMode } from "@/lib/deployment-mode";

export default function DesignSystemLayout({ children }: { children: React.ReactNode }) {
  if (!previewMode) notFound();
  return children;
}

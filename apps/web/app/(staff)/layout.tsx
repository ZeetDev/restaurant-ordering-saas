import { redirect } from "next/navigation";

import { previewMode } from "@/lib/deployment-mode";
import { requireVerifiedUser } from "@/lib/supabase/server";

export default async function StaffLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  if (!previewMode) {
    await requireVerifiedUser();
    redirect("/workspace");
  }
  return children;
}

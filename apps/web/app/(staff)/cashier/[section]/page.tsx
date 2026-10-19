import { notFound } from "next/navigation";

import { cashierNavigation } from "@/data/static/cashier";

export default async function CashierSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  const page = cashierNavigation.find((item) => item.segment === section);
  if (!page) notFound();
  return (
    <div className="p-5 sm:p-6 lg:p-8">
      <p className="max-w-prose text-body text-muted-foreground">
        {page.label} content will be added in the next design phase. This preview currently covers
        navigation and the workspace shell.
      </p>
    </div>
  );
}

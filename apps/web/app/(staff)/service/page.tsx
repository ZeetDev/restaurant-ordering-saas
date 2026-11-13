import { pageMetadata } from "@/lib/page-metadata";

import { ServiceWorkspace } from "@/components/service/service-workspace";

export const metadata = pageMetadata("Service", "Combined workspace");

export default async function ServicePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const values = Object.fromEntries(
    Object.entries(params).filter(
      (entry): entry is [string, string] => typeof entry[1] === "string",
    ),
  );
  // An ambiguous persona must never silently select the default Owner preview.
  if (params.staff !== undefined && typeof params.staff !== "string") values.staff = "";
  return <ServiceWorkspace params={values} />;
}

import { notFound } from "next/navigation";

import { pageMetadata } from "@/lib/page-metadata";

import { floorStaffNavigation } from "@/data/static/floor-staff";

export async function generateMetadata({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  return pageMetadata(section.replaceAll("-", " "), "Floor Service");
}

export default async function FloorSectionPreview({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  const screen = floorStaffNavigation.find((item) => item.segment === section);
  if (!screen) notFound();

  return (
    <section aria-label={`${screen.label} design status`} className="max-w-xl p-5 sm:p-6 lg:p-8">
      <h2 className={"text-title-large"}>This screen is coming next</h2>
      <p className={"text-body-medium"}>
        The {screen.label.toLowerCase()} screen is still being designed. Use the navigation to
        explore the floor service layout.
      </p>
    </section>
  );
}

import { notFound } from "next/navigation";

import { Description, Text } from "@workspace/ui/components/typography";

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
      <Text as="h2" variant="heading">
        This screen is coming next
      </Text>
      <Description className="mt-2">
        The {screen.label.toLowerCase()} screen is still being designed. Use the navigation to
        explore the floor service layout.
      </Description>
    </section>
  );
}

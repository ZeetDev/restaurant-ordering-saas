import { pageMetadata } from "@/lib/page-metadata";

import { KitchenOrderDetail } from "@/components/kitchen/kitchen-order-detail";

export async function generateMetadata({ params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await params;
  return pageMetadata(`Order ${orderId}`, "Kitchen");
}

export default async function KitchenOrderDetailPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const { orderId } = await params;
  return <KitchenOrderDetail key={orderId} orderId={orderId} />;
}

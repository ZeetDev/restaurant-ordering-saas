"use client";

import { useEffect } from "react";

import { KitchenErrorScreen } from "@/components/kitchen/kitchen-feedback";

export default function KitchenError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error("Kitchen screen failed", error);
  }, [error]);
  return <KitchenErrorScreen retry={retry} />;
}

"use client";

import { useEffect } from "react";

import { IconAlertTriangle, IconRefresh } from "@tabler/icons-react";
import { Button } from "@workspace/ui/components/button";
import { Notice } from "@workspace/ui/components/notice";

export default function FloorStaffError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error("Floor service render failed", error);
  }, [error]);
  return (
    <section className="max-w-2xl space-y-5 p-5 sm:p-6 lg:p-8">
      <Notice
        tone="error"
        icon={<IconAlertTriangle className="size-4" />}
        title="Couldn’t load this floor screen"
      >
        Try again to return to your tables. Your preview visit state is retained while this page
        recovers.
      </Notice>
      <Button onClick={retry}>
        <IconRefresh aria-hidden="true" />
        Try again
      </Button>
    </section>
  );
}

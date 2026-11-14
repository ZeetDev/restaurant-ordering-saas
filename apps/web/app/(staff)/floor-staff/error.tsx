"use client";

import { useEffect } from "react";

import { IconAlertTriangle, IconRefresh } from "@tabler/icons-react";
import {
  Alert as NativeM3Alert,
  AlertDescription as NativeM3AlertDescription,
  AlertTitle as NativeM3AlertTitle,
} from "@workspace/ui/components/m3e/alert";
import { Button } from "@workspace/ui/components/m3e/button";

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
      <NativeM3Alert variant={"destructive"} role={"status"}>
        {<IconAlertTriangle className="size-4" />}
        <NativeM3AlertTitle>{"Couldn’t load this floor screen"}</NativeM3AlertTitle>
        <NativeM3AlertDescription>
          Try again to return to your tables. Your preview visit state is retained while this page
          recovers.
        </NativeM3AlertDescription>
      </NativeM3Alert>
      <Button onClick={retry}>
        <IconRefresh aria-hidden="true" />
        Try again
      </Button>
    </section>
  );
}

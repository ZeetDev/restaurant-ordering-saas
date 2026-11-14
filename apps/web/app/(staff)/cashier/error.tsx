"use client";

import { IconAlertCircle } from "@tabler/icons-react";
import {
  Alert as NativeM3Alert,
  AlertDescription as NativeM3AlertDescription,
  AlertTitle as NativeM3AlertTitle,
} from "@workspace/ui/components/m3e/alert";
import { Button } from "@workspace/ui/components/m3e/button";

export default function CashierError({ retry }: { retry: () => void }) {
  return (
    <div className="space-y-4 p-5 sm:p-6 lg:p-8">
      <NativeM3Alert variant={"destructive"} role={"status"}>
        {<IconAlertCircle className="size-4" />}
        <NativeM3AlertTitle>{"Couldn’t load the cashier workspace"}</NativeM3AlertTitle>
        <NativeM3AlertDescription>
          Try loading the page again. No payment has been recorded from this preview.
        </NativeM3AlertDescription>
      </NativeM3Alert>
      <Button onClick={retry}>Try again</Button>
    </div>
  );
}

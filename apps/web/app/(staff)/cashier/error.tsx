"use client";

import { IconAlertCircle } from "@tabler/icons-react";
import { Button } from "@workspace/ui/components/button";
import { Notice } from "@workspace/ui/components/notice";

export default function CashierError({ retry }: { retry: () => void }) {
  return (
    <div className="space-y-4 p-5 sm:p-6 lg:p-8">
      <Notice
        tone="error"
        icon={<IconAlertCircle className="size-4" />}
        title="Couldn’t load the cashier workspace"
      >
        Try loading the page again. No payment has been recorded from this preview.
      </Notice>
      <Button onClick={retry}>Try again</Button>
    </div>
  );
}

"use client";

import type { BusinessSetupSnapshot } from "@/lib/business-setup";
import {
  reloadBusinessSetupAction,
  runBusinessSetupAction,
} from "@/lib/live/business-setup-actions";

import { BusinessSetupWizard } from "@/components/owner/business-setup-wizard";

export function LiveBusinessOnboarding({
  initial,
  requestedStep,
}: {
  initial: BusinessSetupSnapshot;
  requestedStep: string;
}) {
  return (
    <BusinessSetupWizard
      initial={initial}
      requestedStep={requestedStep}
      preview={false}
      run={async (command, version) => {
        const result = await runBusinessSetupAction({ command, version });
        if (!result.ok)
          throw Object.assign(new Error(result.error), { fieldErrors: result.fieldErrors });
        return result.snapshot;
      }}
      reload={async () => {
        const result = await reloadBusinessSetupAction();
        if (!result.ok) throw new Error(result.error);
        return result.snapshot;
      }}
    />
  );
}

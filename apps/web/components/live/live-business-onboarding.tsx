"use client";

import type { BusinessSetupSnapshot } from "@/lib/business-setup";
import {
  reloadBusinessSetupAction,
  runBusinessSetupAction,
} from "@/lib/live/business-setup-actions";
import { reloadNestSetupAction, runNestSetupAction } from "@/lib/live/nest-setup-actions";

import { BusinessSetupWizard } from "@/components/owner/business-setup-wizard";

export function LiveBusinessOnboarding({
  initial,
  requestedStep,
  api = false,
}: {
  initial: BusinessSetupSnapshot;
  requestedStep: string;
  api?: boolean;
}) {
  return (
    <BusinessSetupWizard
      initial={initial}
      requestedStep={requestedStep}
      preview={false}
      readOnlyMenu={api}
      run={async (command, version) => {
        const result = await (api ? runNestSetupAction : runBusinessSetupAction)({
          command,
          version,
        });
        if (!result.ok)
          throw Object.assign(new Error(result.error), { fieldErrors: result.fieldErrors });
        return result.snapshot;
      }}
      reload={async () => {
        const result = await (api ? reloadNestSetupAction : reloadBusinessSetupAction)();
        if (!result.ok) throw new Error(result.error);
        return result.snapshot;
      }}
    />
  );
}

import type { ActivityEvent } from "@workspace/ui/lib/activity-store";

import type { OwnerSetupState } from "./owner-onboarding";

/** Only saved team/account revisions create activity; drafts and expiry clocks do not. */
export function ownerActivity(state: OwnerSetupState): ActivityEvent[] {
  return state.staff
    .filter((member) => member.id !== state.id)
    .map((member) => ({
      id: `owner-staff:${member.id}`,
      revision: String(member.revision),
      groups: ["team"],
    }));
}

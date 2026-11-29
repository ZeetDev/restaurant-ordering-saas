import type { BusinessSetupSnapshot } from "../business-setup";
// @ts-expect-error Native Node tests load TypeScript source directly.
import { businessSetupDraftSchema } from "../business-setup.ts";

import type { LiveWorkspace } from "./workspace-model";

export function liveBusinessSnapshot(workspace: LiveWorkspace): BusinessSetupSnapshot {
  const saved = workspace.restaurant;
  const parsed = businessSetupDraftSchema.safeParse(saved.setupDraft);
  return {
    id: saved.id,
    version: saved.version,
    menuCategoryOrder: saved.menuCategoryOrder,
    profile: {
      country: saved.country,
      currency: saved.currency,
      businessType: saved.businessType,
      name: saved.name,
      outlet: saved.outlet,
      ownerName: saved.ownerName || workspace.member.name,
      email: saved.email || workspace.member.email,
      phone: saved.phone,
      address: saved.address,
    },
    menu: workspace.menu.map(({ id, name, category, price, details }) => ({
      id,
      name,
      category,
      price,
      details,
    })),
    tables: workspace.tables,
    step: saved.onboardingStep,
    completed: !!saved.setupCompletedAt,
    draft: parsed.success ? parsed.data : {},
  };
}

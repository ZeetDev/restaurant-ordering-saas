import type { BusinessSetupCommand, BusinessSetupSnapshot } from "./business-setup";
// @ts-expect-error Native Node tests load TypeScript source directly.
import { validateBusinessProfile } from "./business-setup.ts";
import type { OwnerSetupCommand, OwnerSetupState } from "./owner-onboarding";
import type { createOwnerSetupStore } from "./owner-setup-store";

export function ownerBusinessSnapshot(state: OwnerSetupState): BusinessSetupSnapshot {
  return {
    id: state.id,
    version: state.revision,
    profile: state.profile,
    menu: state.menu,
    menuCategoryOrder: state.menuCategoryOrder,
    tables: state.tables,
    step: state.step === "team" ? "review" : state.step,
    completed: state.completed,
    draft: {
      profile: state.profile,
      menuDraft: state.menuDraft,
      menuEditingId: state.menuEditingId,
      tableRows: state.tableRowsDraft,
    },
  };
}

export function applyOwnerBusinessCommand(
  store: ReturnType<typeof createOwnerSetupStore>,
  command: BusinessSetupCommand,
  version: number,
) {
  const current = store.getSnapshot();
  if (!current || current.revision !== version)
    throw new Error(
      "Your setup changed in another tab. Load the latest saved setup before trying again. Your edits are still here.",
    );
  const commands: OwnerSetupCommand[] = [];
  const dispatch = (command: OwnerSetupCommand) => commands.push(command);
  if (command.type === "profile") {
    const issue = Object.values(validateBusinessProfile(command.profile))[0];
    if (issue) throw new Error(issue);
    dispatch({ type: "profileDraft", patch: command.profile });
    dispatch({ type: "continue", from: "restaurant" });
  } else if (command.type === "menuSave") dispatch(command);
  else if (command.type === "menuRemove") dispatch(command);
  else if (command.type === "menuCategories") dispatch(command);
  else if (command.type === "tables") {
    dispatch({ type: "tableRowsSave", rows: command.rows });
    dispatch({ type: "setupProgress", step: "review" });
  } else if (command.type === "complete") dispatch(command);
  else {
    if (command.step !== "restaurant") {
      const issue = Object.values(
        validateBusinessProfile(command.draft.profile ?? current.profile),
      )[0];
      if (issue) throw new Error(issue);
    }
    if (command.draft.profile) dispatch({ type: "profileDraft", patch: command.draft.profile });
    if (command.draft.menuDraft) dispatch({ type: "menuDraft", patch: command.draft.menuDraft });
    if (command.draft.menuEditingId !== undefined)
      dispatch({ type: "menuEditing", id: command.draft.menuEditingId });
    if (command.draft.tableRows)
      dispatch({ type: "tableRowsDraft", rows: command.draft.tableRows });
    dispatch({ type: "setupProgress", step: command.step });
  }
  store.dispatchBatch(commands, version);
  return ownerBusinessSnapshot(store.getSnapshot()!);
}

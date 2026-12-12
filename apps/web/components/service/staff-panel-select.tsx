"use client";

import { useHaptics } from "@workspace/ui/behavior/haptics";
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
  useComboboxAnchor,
} from "@workspace/ui/components/m3e/combobox";
import { Icon } from "@workspace/ui/components/m3e/icon";

import { AuthField, fieldDescription } from "@/components/auth/auth-field";

import { adminStaffRoles, type StaffPanel, staffPanels } from "@/data/static/admin-staff";

const panelLabel = (panel: StaffPanel) =>
  adminStaffRoles.find((role) => role.value === panel)!.label;

export function StaffPanelSelect({
  id,
  value,
  onChange,
  error,
}: {
  id: string;
  value: readonly StaffPanel[];
  onChange: (value: StaffPanel[]) => void;
  error?: string;
}) {
  const anchor = useComboboxAnchor();
  const { feedback } = useHaptics();
  return (
    <AuthField id={id} label="Panel access" error={error}>
      <Combobox
        multiple
        items={staffPanels}
        itemToStringLabel={panelLabel}
        value={[...value]}
        onValueChange={(panels: StaffPanel[]) => {
          onChange(panels);
          feedback("selection");
        }}
      >
        <ComboboxChips ref={anchor}>
          <span data-slot="combobox-leading-icon" className="inline-flex text-on-surface-variant">
            <Icon name="group" aria-hidden="true" />
          </span>
          {value.map((panel) => (
            <ComboboxChip key={panel}>{panelLabel(panel)}</ComboboxChip>
          ))}
          <ComboboxChipsInput
            id={id}
            placeholder={value.length ? "Add panels" : "Choose panels"}
            aria-invalid={!!error}
            aria-describedby={fieldDescription(id, error)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.nativeEvent.isComposing) event.preventDefault();
            }}
          />
          <ComboboxTrigger aria-label="Show panels" />
        </ComboboxChips>
        <ComboboxContent anchor={anchor}>
          <ComboboxEmpty>No matching panels.</ComboboxEmpty>
          <ComboboxList>
            {(panel: StaffPanel) => (
              <ComboboxItem key={panel} value={panel}>
                {panelLabel(panel)}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </AuthField>
  );
}

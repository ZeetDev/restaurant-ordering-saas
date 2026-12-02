"use client";

import { useHaptics } from "@workspace/ui/behavior/haptics";
import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/m3e/select";
import { Typography } from "@workspace/ui/components/m3e/typography";

import type { BusinessChoiceChange, BusinessOptionGroup } from "@/lib/business-menu-options";

import { AuthField, fieldDescription } from "@/components/auth/auth-field";

import { OwnerField } from "./owner-setup-fields";

const availability = { keep: "No change", show: "Show choice", hide: "Hide choice" };

export function BusinessMenuActionChanges({
  group,
  changes,
  field,
  currency,
  errors,
  onChange,
}: {
  group: BusinessOptionGroup;
  changes: BusinessChoiceChange[];
  field: string;
  currency: string;
  errors: Record<string, string>;
  onChange: (changes: BusinessChoiceChange[]) => void;
}) {
  const { feedback } = useHaptics();
  const choiceOptions = group.choices
    .filter((choice) => !changes.some((change) => change.choiceId === choice.id))
    .map((choice) => ({ value: choice.id, label: choice.label.trim() || "Unnamed choice" }));

  return (
    <div className="grid min-w-0 gap-3">
      <div className="grid gap-1">
        <Typography as="h5" variant="S3" className="text-on-surface">
          Choices to change
        </Typography>
        <Typography variant="Caption" tone="muted">
          Show or hide a choice, change its extra charge, or do both.
        </Typography>
      </div>
      {changes.length > 0 && (
        <ul className="grid min-w-0 gap-4">
          {changes.map((change, index) => {
            const choice = group.choices.find((choice) => choice.id === change.choiceId);
            const label = choice?.label.trim() || "Unnamed choice";
            const changeField = `${field}-change-${index}`;
            const id = `setup-${changeField}-visibility`;
            const error = errors[`${changeField}-visibility`];
            const showPrice = change.visible !== false || change.price !== undefined;
            const update = (patch: Partial<typeof change>) =>
              onChange(changes.map((entry, at) => (at === index ? { ...entry, ...patch } : entry)));

            return (
              <li
                key={change.choiceId}
                className="grid min-w-0 gap-3 rounded-lg bg-surface-container-low p-3"
              >
                <div className="flex min-w-0 items-center justify-between gap-2">
                  <Typography as="span" variant="S3" className="wrap-anywhere text-on-surface">
                    {label}
                  </Typography>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Remove change for ${label}`}
                    onClick={() => onChange(changes.filter((entry) => entry !== change))}
                  >
                    <Icon name="close" aria-hidden="true" />
                  </Button>
                </div>
                <div className={showPrice ? "grid min-w-0 gap-3 @xl:grid-cols-2" : "grid min-w-0"}>
                  <AuthField id={id} label="Show or hide" error={error}>
                    <Select
                      items={availability}
                      value={
                        change.visible === undefined ? "keep" : change.visible ? "show" : "hide"
                      }
                      onValueChange={(next) => {
                        if (next !== "keep" && next !== "show" && next !== "hide") return;
                        update({ visible: next === "keep" ? undefined : next === "show" });
                        feedback("selection");
                      }}
                    >
                      <SelectTrigger
                        id={id}
                        leadingIcon={<Icon name="visibility" fill={false} />}
                        className="w-full"
                        aria-invalid={!!error}
                        aria-describedby={fieldDescription(id, error)}
                      >
                        <SelectValue placeholder="Choose a visibility action" />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(availability).map(([value, label]) => (
                          <SelectItem key={value} value={value}>
                            {label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </AuthField>
                  {showPrice && (
                    <OwnerField
                      id={`setup-${changeField}-price`}
                      label={`Extra charge (${currency})`}
                      variant="price"
                      priceDisplay="decimal"
                      value={change.price ?? ""}
                      placeholder={choice?.price || "0"}
                      hint={
                        change.visible === false
                          ? "Applies if a later rule shows this choice."
                          : "Leave blank to keep the current charge."
                      }
                      error={errors[`${changeField}-price`]}
                      maxLength={16}
                      onChange={(event) => update({ price: event.target.value || undefined })}
                      onPriceCommit={({ amount }) => {
                        if (amount !== change.price) update({ price: amount });
                      }}
                    />
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {choiceOptions.length > 0 && (
        <Select
          items={choiceOptions}
          value={null as string | null}
          onValueChange={(choiceId) => {
            if (!choiceId) return;
            onChange([...changes, { choiceId }]);
            feedback("selection");
          }}
        >
          <SelectTrigger
            className="w-full"
            aria-label="Choose a choice to change"
            leadingIcon={<Icon name="edit" fill={false} />}
          >
            <SelectValue placeholder="Add a choice to change" />
          </SelectTrigger>
          <SelectContent>
            {choiceOptions.map(({ value, label }) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </div>
  );
}

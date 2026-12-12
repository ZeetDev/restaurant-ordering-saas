"use client";

import { hapticFeedback } from "@workspace/ui/behavior/haptics";
import { Button } from "@workspace/ui/components/m3e/button";
import { FilterChip } from "@workspace/ui/components/m3e/chip";
import { DatePickerModal } from "@workspace/ui/components/m3e/date-picker";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Typography } from "@workspace/ui/components/m3e/typography";
import { isSameDay } from "date-fns";

export type DateFilterRange = { from: Date; to: Date };

type DateRangeFilterProps = {
  label: string;
  value: DateFilterRange | null;
  onValueChange: (value: DateFilterRange | null) => void;
  presets?: readonly { label: string; value: DateFilterRange | null }[];
  locale?: string;
  disabled?: boolean;
};

function isSameRange(first: DateFilterRange | null, second: DateFilterRange | null) {
  if (!first || !second) return first === second;
  return isSameDay(first.from, second.from) && isSameDay(first.to, second.to);
}

export function DateRangeFilter({
  label,
  value,
  onValueChange,
  presets = [],
  locale,
  disabled,
}: DateRangeFilterProps) {
  function changeRange(next: DateFilterRange | null) {
    if (disabled || isSameRange(next, value)) return;
    hapticFeedback("selection");
    onValueChange(next);
  }

  return (
    <fieldset className="min-w-0" disabled={disabled}>
      <Typography as="legend" variant="S3">
        {label}
      </Typography>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {presets.map((preset) => (
          <FilterChip
            key={preset.label}
            disabled={disabled}
            pressed={isSameRange(preset.value, value)}
            onPressedChange={() => changeRange(preset.value)}
          >
            {preset.label}
          </FilterChip>
        ))}
        <DatePickerModal
          mode="range"
          title={label}
          locale={locale}
          value={value ?? undefined}
          onConfirm={changeRange}
          trigger={
            <Button variant="outline" disabled={disabled}>
              <Icon name="calendar_today" />
              Custom dates
            </Button>
          }
        />
        {value && !presets.some((preset) => preset.value === null) && (
          <Button variant="text" onClick={() => changeRange(null)}>
            Clear dates
          </Button>
        )}
      </div>
      {value && (
        <Typography className="mt-2" variant="B2" tone="muted" role="status">
          {new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).formatRange(
            value.from,
            value.to,
          )}
        </Typography>
      )}
    </fieldset>
  );
}

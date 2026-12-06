"use client";

import { type ReactNode, useId, useState } from "react";

import { DragDropProvider } from "@dnd-kit/react";
import { isSortable } from "@dnd-kit/react/sortable";

import { useHaptics } from "../../behavior/haptics";
import { type ControlSize } from "../../lib/m3e/control-sizes";
import {
  type MultiSelectOption,
  multiSelectOptions,
  renameTag,
  reorderTags,
  tagKey,
  uniqueTags,
} from "../../lib/multi-select";
import { type TagColor, type TagColors } from "../../lib/multi-select-colors";

import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxList,
  ComboboxValue,
  useComboboxAnchor,
} from "./combobox";
import { FieldLabel } from "./field";
import { MultiSelectOptionRow, tagColorProps } from "./multi-select-option";

export type MultiSelectProps = {
  size?: ControlSize;
  /** Available options. Created options are retained locally until unmount. */
  options: readonly string[];
  value: readonly string[];
  onValueChange: (value: string[]) => void;
  /** Persist created options in the calling application if needed. Synchronous. */
  onCreateOption?: (label: string) => void;
  /** Persist catalogue order, renames and deletions; otherwise kept locally until unmount. */
  onOptionsChange?: (options: string[]) => void;
  /** Color keys are normalized with tagKey (trimmed, lowercase). */
  colors?: TagColors;
  onColorsChange?: (colors: TagColors) => void;
  label: string;
  id?: string;
  name?: string;
  placeholder?: string;
  leadingIcon?: ReactNode;
  description?: string;
  error?: string;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  creatable?: boolean;
  maxSelected?: number;
  maxTagLength?: number;
};

/** Creatable tag selection composed entirely from native M3E combobox parts.
 * The parent owns selection; option creation never writes application data itself. */
export function MultiSelect({
  size = "default",
  options,
  value,
  onValueChange,
  onCreateOption,
  onOptionsChange,
  colors,
  onColorsChange,
  label,
  id,
  name,
  placeholder = "Select or create tags",
  leadingIcon,
  description,
  error,
  disabled = false,
  readOnly = false,
  required = false,
  creatable = true,
  maxSelected = Infinity,
  maxTagLength = 30,
}: MultiSelectProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const anchor = useComboboxAnchor();
  const [query, setQuery] = useState("");
  const [created, setCreated] = useState<string[]>([]);
  const [catalogue, setCatalogue] = useState<{ source: string; labels: string[] } | null>(null);
  const [localColors, setLocalColors] = useState<TagColors>({});
  const [dragging, setDragging] = useState(false);
  const [menuOpen, setMenuOpen] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const { feedback } = useHaptics();
  const selected = uniqueTags(value);
  const source = JSON.stringify(uniqueTags(options));
  const all = uniqueTags([
    ...(catalogue?.source === source ? catalogue.labels : options),
    ...created,
    ...selected,
  ]);
  const currentColors = colors ?? localColors;
  function updateOptions(labels: string[]) {
    setCatalogue({ source, labels });
    onOptionsChange?.(labels);
  }
  function updateColors(next: TagColors) {
    setLocalColors(next);
    onColorsChange?.(next);
  }
  function focusInput() {
    requestAnimationFrame(() => document.getElementById(inputId)?.focus());
  }
  function rename(oldLabel: string, newLabel: string) {
    if (disabled || readOnly) return "These tags cannot be edited.";
    const result = renameTag(all, oldLabel, newLabel, maxTagLength);
    if (result.error) return result.error;
    const next = newLabel.trim();
    updateOptions(result.labels);
    setCreated((previous) =>
      previous.map((label) => (tagKey(label) === tagKey(oldLabel) ? next : label)),
    );
    onValueChange(selected.map((label) => (tagKey(label) === tagKey(oldLabel) ? next : label)));
    const nextColors = { ...currentColors };
    const color = nextColors[tagKey(oldLabel)];
    delete nextColors[tagKey(oldLabel)];
    if (color) nextColors[tagKey(next)] = color;
    updateColors(nextColors);
    setAnnouncement(`Renamed ${oldLabel} to ${next}.`);
    feedback("selection");
    focusInput();
  }
  function remove(label: string) {
    if (disabled || readOnly) return;
    updateOptions(all.filter((entry) => tagKey(entry) !== tagKey(label)));
    setCreated((previous) => previous.filter((entry) => tagKey(entry) !== tagKey(label)));
    onValueChange(selected.filter((entry) => tagKey(entry) !== tagKey(label)));
    const nextColors = { ...currentColors };
    delete nextColors[tagKey(label)];
    updateColors(nextColors);
    setAnnouncement(`Deleted ${label}.`);
    feedback("selection");
    focusInput();
  }
  const selectedItems = selected.map((label) => ({ label }));
  const atLimit = selected.length >= maxSelected;
  const items = multiSelectOptions(all, query, creatable && !atLimit && !readOnly, maxTagLength);
  const guidance =
    error ||
    (atLimit
      ? `Up to ${maxSelected} tags selected. Remove a tag to add another.`
      : query.trim().length > maxTagLength
        ? `Use ${maxTagLength} characters or fewer for a new tag.`
        : description);
  return (
    <div
      className="grid min-w-0 gap-2"
      data-slot="multi-select"
      onKeyDown={(event) => {
        // Runs after the combobox handles option selection. Preserve IME confirmation.
        if (
          event.target instanceof HTMLInputElement &&
          event.key === "Enter" &&
          !event.nativeEvent.isComposing &&
          event.keyCode !== 229
        )
          event.preventDefault();
      }}
    >
      <FieldLabel htmlFor={inputId}>{label}</FieldLabel>
      <Combobox
        multiple
        grid
        autoHighlight
        items={items}
        filter={null}
        value={selectedItems}
        inputValue={query}
        name={name}
        disabled={disabled}
        readOnly={readOnly}
        required={required}
        itemToStringLabel={(item: MultiSelectOption) => item.label}
        itemToStringValue={(item: MultiSelectOption) => item.label}
        isItemEqualToValue={(a: MultiSelectOption, b: MultiSelectOption) =>
          tagKey(a.label) === tagKey(b.label)
        }
        onInputValueChange={setQuery}
        onOpenChange={(_, details) => {
          if (!disabled && !readOnly && (dragging || (menuOpen && all.includes(menuOpen)))) {
            details.cancel();
            return;
          }
          if (details.reason === "trigger-press") feedback("selection");
        }}
        onValueChange={(next: MultiSelectOption[]) => {
          if (disabled || readOnly) return;
          const labels = uniqueTags(next.map((item) => item.label));
          if (labels.length > maxSelected && labels.length > selected.length) return;
          const newOption = next.find(
            (item) => item.create && !all.some((label) => tagKey(label) === tagKey(item.label)),
          );
          if (newOption) {
            setCreated((previous) => uniqueTags([...previous, newOption.label]));
            onCreateOption?.(newOption.label);
          }
          onValueChange(labels);
          if (labels.length > selected.length) setQuery("");
          feedback("selection");
        }}
      >
        <ComboboxChips ref={anchor} size={size}>
          {leadingIcon && (
            <span
              data-slot="combobox-leading-icon"
              aria-hidden="true"
              className="pointer-events-none inline-flex shrink-0 text-on-surface-variant"
            >
              {leadingIcon}
            </span>
          )}
          <ComboboxValue>
            {(values: MultiSelectOption[]) => (
              <>
                {values.map((item) => (
                  <ComboboxChip
                    key={tagKey(item.label)}
                    showRemove={!readOnly}
                    {...tagColorProps(currentColors[tagKey(item.label)] ?? "default")}
                  >
                    {item.label}
                  </ComboboxChip>
                ))}
                <ComboboxChipsInput
                  id={inputId}
                  placeholder={placeholder}
                  aria-invalid={!!error}
                  aria-describedby={guidance ? `${inputId}-description` : undefined}
                />
              </>
            )}
          </ComboboxValue>
        </ComboboxChips>
        <DragDropProvider
          onDragStart={() => {
            setDragging(true);
            feedback("selection");
          }}
          onDragEnd={(event) => {
            setDragging(false);
            const dragSource = event.operation.source;
            if (
              event.canceled ||
              !event.operation.target ||
              !isSortable(dragSource) ||
              query.trim() ||
              disabled ||
              readOnly
            ) {
              focusInput();
              return;
            }
            if (dragSource.initialIndex !== dragSource.index) {
              updateOptions(reorderTags(all, dragSource.initialIndex, dragSource.index));
              setAnnouncement(`Moved ${dragSource.id} to position ${dragSource.index + 1}.`);
              feedback("selection");
            }
            focusInput();
          }}
        >
          <ComboboxContent
            anchor={anchor}
            onFocus={(event) => {
              // The native combobox normally keeps focus in its search input. Its grid
              // action cells must also allow focus on the independent handle/menu buttons.
              if (event.target instanceof Element && event.target.closest("button"))
                event.preventBaseUIHandler();
            }}
          >
            <ComboboxEmpty>
              {creatable ? "Type a name to create a tag." : "No matching tags."}
            </ComboboxEmpty>
            <ComboboxList>
              {(item: MultiSelectOption) => (
                <MultiSelectOptionRow
                  key={`${item.create ? "create:" : "tag:"}${tagKey(item.label)}`}
                  item={item}
                  index={all.indexOf(item.label)}
                  color={currentColors[tagKey(item.label)] ?? "default"}
                  locked={disabled || readOnly}
                  sortingDisabled={!!query.trim() || all.length < 2}
                  maxLength={maxTagLength}
                  onRename={(next) => rename(item.label, next)}
                  onDelete={() => remove(item.label)}
                  onMenuOpen={(open) => setMenuOpen(open ? item.label : null)}
                  onColor={(color: TagColor) => {
                    if (!disabled && !readOnly)
                      updateColors({ ...currentColors, [tagKey(item.label)]: color });
                  }}
                  limitDisabled={
                    atLimit && !selected.some((label) => tagKey(label) === tagKey(item.label))
                  }
                />
              )}
            </ComboboxList>
          </ComboboxContent>
        </DragDropProvider>
      </Combobox>
      <p role="status" className="sr-only">
        {announcement}
      </p>
      {guidance && (
        <p
          id={`${inputId}-description`}
          role={error ? "alert" : "status"}
          className={
            error ? "text-body-small text-error" : "text-body-small text-on-surface-variant"
          }
        >
          {guidance}
        </p>
      )}
    </div>
  );
}

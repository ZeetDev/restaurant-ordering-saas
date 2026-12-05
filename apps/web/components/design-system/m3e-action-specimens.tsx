"use client";

import { useState } from "react";

import { Button } from "@workspace/ui/components/m3e/button";
import { Chip, FilterChip, InputChip } from "@workspace/ui/components/m3e/chip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@workspace/ui/components/m3e/dropdown-menu";
import { ExtendedFab, Fab } from "@workspace/ui/components/m3e/fab";
import {
  FabMenu,
  FabMenuContent,
  FabMenuItem,
  FabMenuTrigger,
} from "@workspace/ui/components/m3e/fab-menu";
import { Icon } from "@workspace/ui/components/m3e/icon";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/m3e/select";
import { SplitButton } from "@workspace/ui/components/m3e/split-button";
import { Toggle } from "@workspace/ui/components/m3e/toggle";
import { ToggleGroup, ToggleGroupItem } from "@workspace/ui/components/m3e/toggle-group";

import {
  buttonAppearances,
  buttonSizes,
  chipAppearances,
  chipSizes,
  fabColors,
  fabSizes,
  iconButtonSizes,
  iconButtonWidths,
  splitButtonSizes,
  toggleAppearances,
  toggleSizes,
} from "@/data/static/m3e-control-gallery";

import { sampleSelection, Specimen, SpecimenGroup } from "./m3e-control-specimen";

function SplitButtonExample({ size }: { size: (typeof splitButtonSizes)[number] }) {
  const [open, setOpen] = useState(false);
  return (
    <DropdownMenu
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) sampleSelection();
      }}
    >
      <SplitButton
        size={size}
        open={open}
        onAction={sampleSelection}
        trailingLabel={`More options for ${size} split button`}
        renderTrailing={(button) => <DropdownMenuTrigger render={button} />}
      >
        Add
      </SplitButton>
      <DropdownMenuContent>
        <DropdownMenuItem onClick={sampleSelection}>Add another item</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function RemovableChipExample({
  size,
  variant,
}: {
  size: (typeof chipSizes)[number];
  variant: (typeof chipAppearances)[number];
}) {
  const [removed, setRemoved] = useState(false);
  return removed ? (
    <Button
      size="xs"
      variant="text"
      onClick={() => {
        sampleSelection();
        setRemoved(false);
      }}
    >
      Restore tag
    </Button>
  ) : (
    <InputChip
      size={size}
      variant={variant}
      icon="label"
      removeLabel="Remove Seasonal tag"
      onRemove={() => {
        sampleSelection();
        setRemoved(true);
      }}
    >
      Seasonal
    </InputChip>
  );
}

const addIcon = <Icon name="add" />;

export function M3eActionSpecimens({ showAppearance = true }: { showAppearance?: boolean }) {
  const [appearance, setAppearance] = useState<(typeof buttonAppearances)[number]>("filled");
  return (
    <>
      {showAppearance && (
        <Select<(typeof buttonAppearances)[number]>
          items={buttonAppearances.map((variant) => ({ value: variant, label: variant }))}
          value={appearance}
          onValueChange={(next) => {
            if (next === null) return;
            sampleSelection();
            setAppearance(next);
          }}
        >
          <SelectTrigger
            aria-label="Button preview appearance"
            label="Button appearance"
            leadingIcon={<Icon name="palette" />}
          >
            <SelectValue placeholder="Filled" />
          </SelectTrigger>
          <SelectContent>
            {buttonAppearances.map((variant) => (
              <SelectItem key={variant} value={variant}>
                {variant}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
      <SpecimenGroup title="Button sizes" wide>
        {buttonSizes.map((size) => (
          <Specimen key={size} name={`Button · ${size}`}>
            <Button size={size} variant={appearance} onClick={sampleSelection}>
              Add item
            </Button>
          </Specimen>
        ))}
      </SpecimenGroup>
      <SpecimenGroup title="Button appearances">
        {buttonAppearances.map((variant) => (
          <Specimen key={variant} name={`Button appearance · ${variant}`}>
            <Button variant={variant} onClick={sampleSelection}>
              Preview
            </Button>
          </Specimen>
        ))}
        <Specimen name="Button · square">
          <Button shape="square" onClick={sampleSelection}>
            Add item
          </Button>
        </Specimen>
        <Specimen name="Button · disabled">
          <Button disabled>Unavailable</Button>
        </Specimen>
      </SpecimenGroup>
      {iconButtonWidths.map((width) => (
        <SpecimenGroup key={width} title={`Icon buttons · ${width} width`} wide>
          {iconButtonSizes.map((size) => (
            <Specimen key={size} name={`${size} · ${width}`} scanWidth>
              <Button
                size={size}
                width={width}
                variant={appearance}
                aria-label={`Add item, ${size}, ${width} width`}
                onClick={sampleSelection}
              >
                {addIcon}
              </Button>
            </Specimen>
          ))}
        </SpecimenGroup>
      ))}
      <SpecimenGroup title="Split buttons" wide>
        {splitButtonSizes.map((size) => (
          <Specimen key={size} name={`SplitButton · ${size}`} scroll>
            <SplitButtonExample size={size} />
          </Specimen>
        ))}
      </SpecimenGroup>
      <SpecimenGroup title="Toggle sizes and appearances" wide>
        {toggleSizes.map((size) => (
          <Specimen key={size} name={`Toggle · ${size}`}>
            <Toggle size={size} onPressedChange={sampleSelection}>
              Available
            </Toggle>
          </Specimen>
        ))}
        {toggleAppearances.map((variant) => (
          <Specimen key={variant} name={`Toggle · ${variant}`}>
            <Toggle variant={variant} shape="square" onPressedChange={sampleSelection}>
              Available
            </Toggle>
          </Specimen>
        ))}
      </SpecimenGroup>
      <SpecimenGroup title="Toggle groups" wide>
        {toggleSizes.map((size) => (
          <Specimen
            key={size}
            name={`ToggleGroupItem · ${size}`}
            measure='[data-slot="toggle-group-item"]'
            scroll
          >
            <ToggleGroup
              size={size}
              spacing={0}
              defaultValue={["pickup"]}
              onValueChange={sampleSelection}
              aria-label={`Order type, ${size}`}
            >
              <ToggleGroupItem value="pickup" aria-label="Pickup">
                <Icon name="shopping_bag" />
              </ToggleGroupItem>
              <ToggleGroupItem value="table" aria-label="Table">
                <Icon name="restaurant" />
              </ToggleGroupItem>
            </ToggleGroup>
          </Specimen>
        ))}
        <Specimen name="ToggleGroup · spaced vertical" measure='[data-slot="toggle-group-item"]'>
          <ToggleGroup
            orientation="vertical"
            defaultValue={["pickup"]}
            onValueChange={sampleSelection}
            aria-label="Order type, vertical"
          >
            <ToggleGroupItem value="pickup">Pickup</ToggleGroupItem>
            <ToggleGroupItem value="table">Table</ToggleGroupItem>
          </ToggleGroup>
        </Specimen>
      </SpecimenGroup>
      {chipAppearances.map((variant) => (
        <SpecimenGroup key={variant} title={`Chips · ${variant}`}>
          {chipSizes.flatMap((size) => [
            <Specimen key={`chip-${size}`} name={`Chip · ${size}`}>
              <Chip size={size} variant={variant} icon="add" onClick={sampleSelection}>
                Add tag
              </Chip>
            </Specimen>,
            <Specimen key={`filter-${size}`} name={`FilterChip · ${size}`}>
              <FilterChip size={size} variant={variant} onPressedChange={sampleSelection}>
                Vegetarian
              </FilterChip>
            </Specimen>,
            <Specimen
              key={`input-${size}`}
              name={`InputChip · ${size}`}
              measure='[data-slot="input-chip"]'
            >
              <RemovableChipExample size={size} variant={variant} />
            </Specimen>,
          ])}
        </SpecimenGroup>
      ))}
      <SpecimenGroup title="Floating action buttons">
        {fabSizes.map((size) => (
          <Specimen key={size} name={`Fab · ${size}`} scanWidth>
            <Fab size={size} aria-label={`New menu item, ${size}`} onClick={sampleSelection}>
              {addIcon}
            </Fab>
          </Specimen>
        ))}
        {fabColors.map((color) => (
          <Specimen key={color} name={`Fab · ${color}`}>
            <Fab
              color={color}
              lowered
              aria-label={`New menu item, ${color}`}
              onClick={sampleSelection}
            >
              {addIcon}
            </Fab>
          </Specimen>
        ))}
      </SpecimenGroup>
      <SpecimenGroup title="Extended and expandable floating actions" wide>
        {fabSizes.flatMap((size) =>
          [false, true].map((collapsed) => (
            <Specimen
              key={`${size}-${collapsed}`}
              name={`ExtendedFab · ${size}${collapsed ? " · collapsed" : ""}`}
            >
              <ExtendedFab
                size={size}
                collapsed={collapsed}
                icon={addIcon}
                aria-label={`Add item, ${size}${collapsed ? ", collapsed" : ""}`}
                onClick={sampleSelection}
              >
                Add item
              </ExtendedFab>
            </Specimen>
          )),
        )}
        <Specimen name="FabMenuTrigger" measure='[data-slot="fab-menu-trigger"]' scanWidth>
          <FabMenu
            onOpenChange={(open) => {
              if (open) sampleSelection();
            }}
          >
            <FabMenuTrigger />
            <FabMenuContent>
              <FabMenuItem icon="restaurant" onClick={sampleSelection}>
                Menu item
              </FabMenuItem>
              <FabMenuItem icon="label" onClick={sampleSelection}>
                Tag
              </FabMenuItem>
            </FabMenuContent>
          </FabMenu>
        </Specimen>
      </SpecimenGroup>
    </>
  );
}

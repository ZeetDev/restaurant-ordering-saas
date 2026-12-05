"use client";

import { useState } from "react";

import { Checkbox } from "@workspace/ui/components/m3e/checkbox";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@workspace/ui/components/m3e/field";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Input } from "@workspace/ui/components/m3e/input";
import { Label } from "@workspace/ui/components/m3e/label";
import { RadioGroup, RadioGroupItem } from "@workspace/ui/components/m3e/radio-group";
import { Slider } from "@workspace/ui/components/m3e/slider";
import { Switch } from "@workspace/ui/components/m3e/switch";

import { checkboxStates, fieldSizes } from "@/data/static/m3e-control-gallery";

import { sampleSelection, Specimen, SpecimenGroup } from "./m3e-control-specimen";

function CheckboxExample({ state }: { state: (typeof checkboxStates)[number] }) {
  const [mixed, setMixed] = useState(state === "mixed");
  const id = `gallery-checkbox-${state}`;
  return (
    <Label htmlFor={id}>
      <Checkbox
        id={id}
        indeterminate={mixed}
        defaultChecked={state === "checked"}
        disabled={state === "disabled"}
        onCheckedChange={() => {
          sampleSelection();
          setMixed(false);
        }}
      />
      Include cutlery
    </Label>
  );
}

const menuIcon = <Icon name="restaurant" />;

export function M3eFeedbackSpecimens() {
  return (
    <>
      <SpecimenGroup title="Labels and field messages" wide>
        <Specimen name="Label" measure='[data-slot="label"]'>
          <Field>
            <Label htmlFor="gallery-note-label">Dish name</Label>
            <Input id="gallery-note-label" placeholder="Lemon tart" leftIcon={menuIcon} />
          </Field>
        </Specimen>
        <Specimen name="FieldLabel and FieldDescription" measure='[data-slot="field-description"]'>
          <Field>
            <FieldLabel htmlFor="gallery-note-help">Menu name</FieldLabel>
            <Input
              id="gallery-note-help"
              placeholder="Dinner menu"
              leftIcon={menuIcon}
              aria-describedby="gallery-menu-help"
            />
            <FieldDescription id="gallery-menu-help">
              Guests see this name on the menu.
            </FieldDescription>
          </Field>
        </Specimen>
        <Specimen name="FieldError" measure='[data-slot="field-error"]'>
          <Field data-invalid>
            <FieldLabel htmlFor="gallery-note-error">Menu name</FieldLabel>
            <Input
              id="gallery-note-error"
              placeholder="Dinner menu"
              leftIcon={menuIcon}
              aria-invalid
              aria-describedby="gallery-menu-error"
            />
            <FieldError id="gallery-menu-error">Enter a menu name.</FieldError>
          </Field>
        </Specimen>
        {(["legend", "label"] as const).map((variant) => (
          <Specimen
            key={variant}
            name={`FieldLegend · ${variant}`}
            measure='[data-slot="field-legend"]'
          >
            <FieldSet>
              <FieldLegend variant={variant}>Meal options</FieldLegend>
              <Label htmlFor={`gallery-option-${variant}`}>
                <Checkbox id={`gallery-option-${variant}`} onCheckedChange={sampleSelection} />
                Spicy
              </Label>
            </FieldSet>
          </Specimen>
        ))}
      </SpecimenGroup>
      <SpecimenGroup title="Checkboxes, radio buttons, and switches" wide>
        {checkboxStates.map((state) => (
          <Specimen
            key={state}
            name={`Checkbox · ${state}`}
            measure='[data-slot="checkbox"]'
            scanWidth
          >
            <CheckboxExample state={state} />
          </Specimen>
        ))}
        <Specimen name="RadioGroupItem" measure='[data-slot="radio-group-item"]' scanWidth>
          <RadioGroup aria-label="Order type" defaultValue="table" onValueChange={sampleSelection}>
            <Label htmlFor="gallery-radio-table">
              <RadioGroupItem id="gallery-radio-table" value="table" />
              Dine in
            </Label>
            <Label htmlFor="gallery-radio-pickup">
              <RadioGroupItem id="gallery-radio-pickup" value="pickup" />
              Pickup
            </Label>
            <Label htmlFor="gallery-radio-delivery">
              <RadioGroupItem id="gallery-radio-delivery" value="delivery" disabled />
              Delivery
            </Label>
          </RadioGroup>
        </Specimen>
        {fieldSizes.flatMap((size) =>
          [false, true].map((checked) => {
            const id = `gallery-switch-${size}-${checked}`;
            return (
              <Specimen
                key={id}
                name={`Switch · ${size} · ${checked ? "on" : "off"}`}
                measure='[data-slot="switch"]'
                scanWidth
              >
                <Label htmlFor={id}>
                  <Switch
                    id={id}
                    size={size}
                    defaultChecked={checked}
                    icons
                    onCheckedChange={sampleSelection}
                  />
                  Service alerts
                </Label>
              </Specimen>
            );
          }),
        )}
      </SpecimenGroup>
      <SpecimenGroup title="Sliders" wide>
        <Specimen name="Slider · single value" measure='[data-slot="slider-thumb"]' scanWidth>
          <Slider
            aria-label="Spice level"
            defaultValue={40}
            showValueLabel
            onValueCommitted={sampleSelection}
          />
        </Specimen>
        <Specimen name="Slider · range" measure='[data-slot="slider-thumb"]' scanWidth>
          <Slider
            getAriaLabel={(index) => (index === 0 ? "Minimum price" : "Maximum price")}
            defaultValue={[25, 75]}
            showValueLabel
            onValueCommitted={sampleSelection}
          />
        </Specimen>
        <Specimen name="Slider · vertical" measure='[data-slot="slider-thumb"]' scanWidth>
          <div className="h-40">
            <Slider
              orientation="vertical"
              aria-label="Volume"
              defaultValue={50}
              showValueLabel
              onValueCommitted={sampleSelection}
            />
          </div>
        </Specimen>
        <Specimen name="Slider · disabled" measure='[data-slot="slider-thumb"]' scanWidth>
          <Slider aria-label="Locked spice level" defaultValue={40} disabled />
        </Specimen>
      </SpecimenGroup>
    </>
  );
}

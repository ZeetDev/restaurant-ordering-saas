"use client";

import { useRef, useState } from "react";

import {
  Combobox,
  ComboboxContent,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@workspace/ui/components/m3e/combobox";
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from "@workspace/ui/components/m3e/command";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Input } from "@workspace/ui/components/m3e/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
  InputGroupTextarea,
} from "@workspace/ui/components/m3e/input-group";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSeparator,
  InputOTPSlot,
} from "@workspace/ui/components/m3e/input-otp";
import {
  Questionnaire,
  QuestionnaireInput,
  QuestionnaireItem,
  QuestionnaireTitle,
} from "@workspace/ui/components/m3e/questionnaire";
import { SearchBar, SearchResult, SearchView } from "@workspace/ui/components/m3e/search";
import {
  SearchableSelect,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/m3e/select";
import { TextField } from "@workspace/ui/components/m3e/text-field";
import { Textarea } from "@workspace/ui/components/m3e/textarea";

import {
  fieldAppearances,
  fieldSizes,
  galleryCourses,
  galleryDishes,
  inputGroupButtonSizes,
} from "@/data/static/m3e-control-gallery";

import { sampleSelection, Specimen, SpecimenGroup } from "./m3e-control-specimen";

const dishIcon = <Icon name="restaurant" />;
const noteIcon = <Icon name="edit_note" />;
const priceIcon = <Icon name="payments" />;
const searchIcon = <Icon name="search" />;

function CourseSelect({
  size,
  variant,
}: {
  size: (typeof fieldSizes)[number];
  variant: (typeof fieldAppearances)[number];
}) {
  return (
    <Select items={galleryCourses} onValueChange={sampleSelection}>
      <SelectTrigger
        aria-label={`Course, ${size}, ${variant}`}
        size={size}
        variant={variant}
        leadingIcon={dishIcon}
      >
        <SelectValue placeholder="Starter or main" />
      </SelectTrigger>
      <SelectContent>
        {galleryCourses.map(({ value, label }) => (
          <SelectItem key={value} value={value}>
            {label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function GroupedFieldExample({
  size,
  fieldSize = "default",
}: {
  size: (typeof inputGroupButtonSizes)[number];
  fieldSize?: (typeof fieldSizes)[number];
}) {
  const [value, setValue] = useState("");
  return (
    <InputGroup size={fieldSize}>
      <InputGroupAddon>
        <InputGroupText>{searchIcon}</InputGroupText>
      </InputGroupAddon>
      <InputGroupInput
        aria-label={`Search menu, ${size} group action`}
        placeholder="Find a dish"
        value={value}
        onChange={(event) => setValue(event.target.value)}
      />
      <InputGroupAddon align="inline-end">
        <InputGroupButton
          size={size}
          aria-label={`Clear ${size} search`}
          disabled={!value}
          onClick={() => {
            sampleSelection();
            setValue("");
          }}
        >
          {size.startsWith("icon") ? <Icon name="close" /> : "Clear"}
        </InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
  );
}

function SearchExample({
  variant = "docked",
  size = "default",
  outlined,
}: {
  variant?: "docked" | "fullscreen";
  size?: (typeof fieldSizes)[number];
  outlined?: boolean;
}) {
  const [value, setValue] = useState("");
  const dishes = galleryDishes.filter((dish) => dish.toLowerCase().includes(value.toLowerCase()));
  return (
    <SearchView
      aria-label={`Search menu, ${variant} ${size}${outlined ? " outlined" : ""}`}
      className="w-full"
      placeholder="Find a dish"
      variant={variant}
      size={size}
      outlined={outlined}
      value={value}
      onValueChange={setValue}
    >
      {dishes.map((dish) => (
        <SearchResult
          key={dish}
          icon="restaurant"
          onClick={() => {
            sampleSelection();
            setValue(dish);
          }}
        >
          {dish}
        </SearchResult>
      ))}
    </SearchView>
  );
}

export function M3eFieldSpecimens() {
  return (
    <>
      <SpecimenGroup title="Inputs and prices" wide>
        {fieldSizes.flatMap((size) => [
          ...fieldAppearances.map((variant) => (
            <Specimen
              key={`${size}-${variant}`}
              name={`Input · ${size} · ${variant}`}
              measure='[data-slot="input"]'
            >
              <Input
                size={size}
                variant={variant}
                aria-label={`Dish name, ${size}, ${variant}`}
                placeholder="Mushroom pasta"
                leftIcon={dishIcon}
              />
            </Specimen>
          )),
          <Specimen
            key={`${size}-price`}
            name={`Input · ${size} · price`}
            measure='[data-slot="input"]'
          >
            <Input
              size={size}
              variant="price"
              aria-label={`Menu price, ${size}`}
              placeholder="12.50"
              leftIcon={priceIcon}
            />
          </Specimen>,
        ])}
      </SpecimenGroup>
      <SpecimenGroup title="Input groups" wide>
        {fieldSizes.map((size) => (
          <Specimen key={size} name={`InputGroup · ${size}`} measure='[data-slot="input-group"]'>
            <GroupedFieldExample size="icon-xs" fieldSize={size} />
          </Specimen>
        ))}
        {inputGroupButtonSizes.map((size) => (
          <Specimen
            key={size}
            name={`InputGroupButton · ${size}`}
            measure='[data-slot="input-group-addon"][data-align="inline-end"] button'
          >
            <GroupedFieldExample size={size} />
          </Specimen>
        ))}
        <Specimen name="InputGroupTextarea" measure="textarea">
          <InputGroup>
            <InputGroupAddon>
              <InputGroupText>{noteIcon}</InputGroupText>
            </InputGroupAddon>
            <InputGroupTextarea
              aria-label="Grouped kitchen note"
              placeholder="Extra lemon on the side"
            />
          </InputGroup>
        </Specimen>
      </SpecimenGroup>
      <SpecimenGroup title="Select triggers" wide>
        {fieldSizes.flatMap((size) =>
          fieldAppearances.map((variant) => (
            <Specimen
              key={`${size}-${variant}`}
              name={`Select · ${size} · ${variant}`}
              measure='[data-slot="select-trigger"]'
            >
              <CourseSelect size={size} variant={variant} />
            </Specimen>
          )),
        )}
      </SpecimenGroup>
      <SpecimenGroup title="Field variants" wide>
        {fieldSizes.flatMap((size) =>
          fieldAppearances.flatMap((variant) => [
            <Specimen
              key={`field-${size}-${variant}`}
              name={`TextField · ${size} · ${variant}`}
              measure="input"
            >
              <TextField
                size={size}
                variant={variant}
                label="Dish name"
                placeholder="Mushroom pasta"
                leadingIcon={dishIcon}
              />
            </Specimen>,
            <Specimen
              key={`multi-${size}-${variant}`}
              name={`TextField · ${size} · ${variant} · multiline`}
              measure="textarea"
              note="Grows with content."
            >
              <TextField
                size={size}
                variant={variant}
                multiline
                label="Kitchen note"
                placeholder="Extra lemon on the side"
                leadingIcon={noteIcon}
              />
            </Specimen>,
          ]),
        )}
        {fieldAppearances.map((variant) => (
          <Specimen
            key={variant}
            name={`Textarea · ${variant}`}
            measure="textarea"
            note="Grows with content. Drag the bottom edge to resize."
          >
            <Textarea
              variant={variant}
              aria-label={`Kitchen note, ${variant}`}
              placeholder="Extra lemon on the side"
              leftIcon={noteIcon}
              maxLength={160}
            />
          </Specimen>
        ))}
        <Specimen
          name="Textarea · fill height"
          measure="textarea"
          note="Fills the available space."
        >
          <div className="flex h-40 w-full min-w-0 flex-col">
            <Textarea
              fillHeight
              aria-label="Kitchen note, fill height"
              placeholder="Extra lemon on the side"
              leftIcon={noteIcon}
            />
          </div>
        </Specimen>
      </SpecimenGroup>
    </>
  );
}

function SearchableCourseExample({ size = "default" }: { size?: (typeof fieldSizes)[number] }) {
  const [value, setValue] = useState("");
  return (
    <div className="w-full">
      <SearchableSelect
        id={`gallery-searchable-course-${size}`}
        size={size}
        aria-label="Course search"
        leadingIcon={searchIcon}
        groups={[{ label: "Courses", items: galleryCourses.map(({ label }) => label) }]}
        value={value}
        onValueChange={(next) => {
          sampleSelection();
          setValue(next);
        }}
        placeholder="Find a course"
      />
    </div>
  );
}

export function M3eSearchSpecimens() {
  const elevatedSearch = useRef<HTMLDivElement>(null);
  const outlinedSearch = useRef<HTMLDivElement>(null);
  return (
    <>
      <SpecimenGroup title="Search bars and views" wide>
        <Specimen name="SearchBar · elevated" measure='[data-slot="search-bar"]'>
          <SearchBar
            onClick={() => {
              sampleSelection();
              elevatedSearch.current?.querySelector("input")?.focus();
            }}
          >
            Search menu
          </SearchBar>
        </Specimen>
        <Specimen name="SearchBar · outlined" measure='[data-slot="search-bar"]'>
          <SearchBar
            outlined
            onClick={() => {
              sampleSelection();
              outlinedSearch.current?.querySelector("input")?.focus();
            }}
          >
            Search menu
          </SearchBar>
        </Specimen>
        {fieldSizes.flatMap((size) =>
          [false, true].map((outlined) => (
            <Specimen
              key={`${size}-${outlined}`}
              name={`SearchView · ${size} · ${outlined ? "outlined" : "elevated"}`}
              measure='input[type="search"]'
            >
              <SearchExample size={size} outlined={outlined} />
            </Specimen>
          )),
        )}
        {[false, true].map((outlined) => (
          <Specimen
            key={String(outlined)}
            name={`SearchView · fullscreen · ${outlined ? "outlined" : "elevated"}`}
            measure='input[type="search"]'
          >
            <div ref={outlined ? outlinedSearch : elevatedSearch} className="w-full">
              <SearchExample variant="fullscreen" outlined={outlined} />
            </div>
          </Specimen>
        ))}
      </SpecimenGroup>
      <SpecimenGroup title="Interactive examples" wide>
        {fieldSizes.flatMap((size) => [
          <Specimen
            key={`combo-${size}`}
            name={`ComboboxInput · ${size}`}
            measure='[data-slot="input-group"]'
            note="Open the list to try ComboboxItem."
          >
            <div className="w-full">
              <Combobox items={galleryDishes} onValueChange={sampleSelection}>
                <ComboboxInput
                  size={size}
                  aria-label="Find a dish by name"
                  placeholder="Find a dish"
                  showClear
                >
                  <InputGroupAddon align="inline-start">{searchIcon}</InputGroupAddon>
                </ComboboxInput>
                <ComboboxContent>
                  <ComboboxList>
                    {(dish: string) => (
                      <ComboboxItem key={dish} value={dish}>
                        {dish}
                      </ComboboxItem>
                    )}
                  </ComboboxList>
                </ComboboxContent>
              </Combobox>
            </div>
          </Specimen>,
          <Specimen
            key={`select-${size}`}
            name={`SearchableSelect · ${size}`}
            measure='[data-slot="input-group"]'
          >
            <SearchableCourseExample size={size} />
          </Specimen>,
          <Specimen
            key={`command-${size}`}
            name={`CommandInput · ${size}`}
            measure='[data-slot="input-group"]'
          >
            <Command>
              <CommandInput size={size} placeholder="Find a menu action" />
              <CommandList>
                <CommandEmpty>No matching actions</CommandEmpty>
                <CommandItem onSelect={sampleSelection}>
                  <Icon name="add" />
                  Add a dish
                </CommandItem>
                <CommandItem onSelect={sampleSelection}>
                  <Icon name="edit" />
                  Edit prices
                </CommandItem>
                <CommandItem disabled>Publish menu</CommandItem>
              </CommandList>
            </Command>
          </Specimen>,
        ])}
        <Specimen name="CommandItem" measure='[data-slot="command-item"]'>
          <Command>
            <CommandList aria-label="Menu actions">
              <CommandItem onSelect={sampleSelection}>
                <Icon name="restaurant" />
                View menu
              </CommandItem>
            </CommandList>
          </Command>
        </Specimen>
      </SpecimenGroup>
      <SpecimenGroup title="Entry examples" wide>
        {fieldSizes.map((size) => (
          <Specimen
            key={size}
            name={`InputOTPSlot · ${size}`}
            measure='[data-slot="input-otp-slot"]'
            scanWidth
          >
            <InputOTP
              maxLength={4}
              aria-label="Four-digit example code"
              placeholder="1234"
              inputMode="numeric"
            >
              <InputOTPGroup aria-label="Verification code digits">
                {[0, 1, 2, 3].map((index) => (
                  <InputOTPSlot key={index} index={index} size={size} />
                ))}
              </InputOTPGroup>
            </InputOTP>
          </Specimen>
        ))}
        <Specimen name="InputOTPSeparator" measure='[data-slot="input-otp-slot"]' scanWidth>
          <InputOTP
            maxLength={4}
            aria-label="Four-digit example code, grouped"
            placeholder="1234"
            inputMode="numeric"
          >
            <InputOTPGroup>
              <InputOTPSlot index={0} />
              <InputOTPSlot index={1} />
            </InputOTPGroup>
            <InputOTPSeparator />
            <InputOTPGroup>
              <InputOTPSlot index={2} />
              <InputOTPSlot index={3} />
            </InputOTPGroup>
          </InputOTP>
        </Specimen>
        {fieldSizes.map((size) => (
          <Specimen
            key={size}
            name={`QuestionnaireInput · ${size}`}
            measure='[data-slot="questionnaire-input"]'
          >
            <Questionnaire defaultItem="dish" onSubmit={(event) => event.preventDefault()}>
              <QuestionnaireItem name="dish">
                <QuestionnaireTitle>What would you like to add?</QuestionnaireTitle>
                <QuestionnaireInput
                  size={size}
                  aria-label="Dish to add"
                  placeholder="Lemon tart"
                  leadingIcon={dishIcon}
                />
              </QuestionnaireItem>
            </Questionnaire>
          </Specimen>
        ))}
      </SpecimenGroup>
    </>
  );
}

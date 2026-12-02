"use client";

import { type KeyboardEvent, useRef, useState, useSyncExternalStore } from "react";

import { hapticFeedback } from "../../behavior/haptics";
import { SlidingNumber } from "../../behavior/sliding-number";

import { Button } from "./button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
} from "./dialog";
import { Icon } from "./icon";
import { iconPickerCatalog, pickerIconsById } from "./icon-picker-catalog";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "./input-group";
import { Pagination, PaginationContent, PaginationItem } from "./pagination";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./tabs";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./tooltip";
import { Typography } from "./typography";

type IconStyle = "outlined" | "solid";

const roomyPicker = "(min-width: 40rem) and (min-height: 44rem)";

function subscribePageSize(onChange: () => void) {
  const media = window.matchMedia(roomyPicker);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

function getPageSize() {
  return window.matchMedia(roomyPicker).matches ? 24 : 12;
}

function getServerPageSize() {
  return 12;
}

export type IconPickerProps = {
  /** The selected Iconify ID, e.g. material-symbols:restaurant-rounded. */
  value: string | null;
  onValueChange: (value: string | null) => void;
  /** Identifies the field when multiple pickers share a screen. */
  label?: string;
  disabled?: boolean;
};

function IconPicker({ value, onValueChange, label = "Icon", disabled }: IconPickerProps) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(value);
  const [style, setStyle] = useState<IconStyle>("outlined");
  const [query, setQuery] = useState("");
  const [pageStart, setPageStart] = useState(0);
  const [focusedId, setFocusedId] = useState<string>();
  const searchInput = useRef<HTMLInputElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const pageSize = useSyncExternalStore(subscribePageSize, getPageSize, getServerPageSize);

  const committed = value ? pickerIconsById.get(value) : undefined;
  const selected = draft ? pickerIconsById.get(draft) : undefined;
  const terms = query
    .trim()
    .toLowerCase()
    .replace(/^material-symbols:/, "")
    .replace(/(?:-outline)?-rounded$/, "")
    .split(/[\s_-]+/)
    .filter(Boolean);
  const results = terms.length
    ? iconPickerCatalog.filter((icon) => terms.every((term) => icon.search.includes(term)))
    : iconPickerCatalog;
  const pageCount = Math.max(1, Math.ceil(results.length / pageSize));
  const page = Math.min(Math.floor(pageStart / pageSize), pageCount - 1);
  const pageIcons = results.slice(page * pageSize, (page + 1) * pageSize);
  const tabStop = pageIcons.find((icon) => icon.id === focusedId)?.id ?? pageIcons[0]?.id;

  function changeOpen(next: boolean) {
    if (next) {
      setDraft(value);
      setStyle(value && committed?.id === value ? "solid" : "outlined");
      setQuery("");
      const selectedIndex = iconPickerCatalog.findIndex((icon) => icon.id === committed?.id);
      setPageStart(Math.max(0, selectedIndex));
      setFocusedId(committed?.id);
    }
    setOpen(next);
  }

  function changeQuery(next: string) {
    setQuery(next);
    setPageStart(0);
    setFocusedId(undefined);
  }

  function changePage(next: number) {
    setPageStart(next * pageSize);
    setFocusedId(undefined);
    hapticFeedback("selection");
  }

  function choose(next: string | null) {
    if (next === draft) return;
    hapticFeedback("selection");
    setDraft(next);
  }

  function changeStyle(next: string | number | null) {
    if (next !== "outlined" && next !== "solid") return;
    hapticFeedback("selection");
    setStyle(next);
    if (selected) setDraft(next === "outlined" ? selected.outlineId : selected.id);
  }

  function moveGridFocus(event: KeyboardEvent<HTMLDivElement>) {
    const buttons = [...event.currentTarget.querySelectorAll("button")];
    const index = buttons.findIndex((button) => button === event.target);
    if (index < 0) return;
    const styles = getComputedStyle(event.currentTarget);
    const columns = styles.gridTemplateColumns.split(" ").length;
    const forward = styles.direction === "rtl" ? -1 : 1;
    const destinations: Record<string, number> = {
      ArrowRight: index + forward,
      ArrowLeft: index - forward,
      ArrowDown: index + columns,
      ArrowUp: index - columns,
      Home: 0,
      End: buttons.length - 1,
    };
    const next = destinations[event.key];
    if (next === undefined) return;
    event.preventDefault();
    buttons[next]?.focus();
  }

  const triggerText = committed?.label ?? (value ? "Change icon" : "Choose icon");

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogTrigger
        render={<Button type="button" variant="outlined" disabled={disabled} />}
        aria-label={`${label}: ${triggerText}`}
      >
        <Icon name={committed && value ? value : "image"} data-icon="inline-start" />
        {triggerText}
        <Icon name="expand_more" data-icon="inline-end" />
      </DialogTrigger>
      <DialogContent
        className="h-[min(46rem,calc(100dvh-3rem))] scrollbar-none [&::-webkit-scrollbar]:hidden"
        initialFocus={(interaction) => interaction === "touch" || searchInput.current}
      >
        <DialogTitle className="pe-12">Choose an icon</DialogTitle>
        <div className="shrink-0 space-y-3">
          <div className="flex flex-wrap items-center gap-3 rounded-lg bg-surface-container p-3">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-secondary-container text-on-secondary-container">
              <Icon name={selected && draft ? draft : "hide_image"} />
            </div>
            <div className="min-w-0 flex-1" aria-live="polite">
              <Typography variant="Caption" tone="muted">
                Preview
              </Typography>
              <Typography variant="S2">
                {selected?.label ?? (draft ? "Current icon" : "No icon")}
              </Typography>
            </div>
            {draft && (
              <Button
                type="button"
                variant="text"
                aria-label="Clear selected icon"
                onClick={() => {
                  choose(null);
                  searchInput.current?.focus();
                }}
              >
                Clear
              </Button>
            )}
          </div>
          <InputGroup>
            <InputGroupAddon>
              <Icon name="search" />
            </InputGroupAddon>
            <InputGroupInput
              ref={searchInput}
              aria-label="Search icons"
              placeholder="Coffee, delivery, table…"
              value={query}
              onChange={(event) => changeQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") event.preventDefault();
                if (event.key === "ArrowDown") {
                  event.preventDefault();
                  grid.current?.querySelector<HTMLButtonElement>("button[tabindex='0']")?.focus();
                }
              }}
            />
            {query && (
              <InputGroupAddon align="inline-end">
                <InputGroupButton
                  size="icon-sm"
                  aria-label="Clear search"
                  onClick={() => {
                    changeQuery("");
                    searchInput.current?.focus();
                  }}
                >
                  <Icon name="close" />
                </InputGroupButton>
              </InputGroupAddon>
            )}
          </InputGroup>
        </div>
        <Tabs value={style} onValueChange={changeStyle} className="flex-1 shrink-0">
          <TabsList className="shrink-0 self-center" variant="segmented" aria-label="Icon style">
            <TabsTrigger value="outlined">Outlined</TabsTrigger>
            <TabsTrigger value="solid">Solid</TabsTrigger>
          </TabsList>
          <TabsContent value={style} tabIndex={-1} className="flex min-h-0 flex-col gap-4">
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-1">
              <Typography variant="S3">
                {terms.length ? "Search results" : "Browse icons"}
              </Typography>
              <Typography variant="B2" tone="muted" role="status">
                <span className="sr-only">
                  {results.length} {results.length === 1 ? "icon" : "icons"}
                </span>
                <span aria-hidden="true">
                  <SlidingNumber value={results.length} /> {results.length === 1 ? "icon" : "icons"}
                </span>
              </Typography>
            </div>
            {pageIcons.length ? (
              <TooltipProvider>
                <div
                  ref={grid}
                  role="group"
                  aria-label="Matching icons"
                  className="grid grid-cols-[repeat(auto-fill,minmax(3.5rem,1fr))] justify-items-center gap-x-2 gap-y-3 p-1"
                  onKeyDown={moveGridFocus}
                >
                  {pageIcons.map((icon) => {
                    const glyph = style === "outlined" ? icon.outlineId : icon.id;
                    const pressed = draft === glyph;
                    return (
                      <Tooltip key={icon.id}>
                        <TooltipTrigger
                          render={
                            <Button
                              type="button"
                              size="icon-md"
                              shape={pressed ? "round" : "square"}
                              variant={pressed ? "filled" : "outlined"}
                              aria-label={icon.label}
                              aria-pressed={pressed}
                              tabIndex={icon.id === tabStop ? 0 : -1}
                              onFocus={() => setFocusedId(icon.id)}
                              onClick={() => choose(glyph)}
                            >
                              <Icon name={glyph} />
                            </Button>
                          }
                        />
                        <TooltipContent>
                          <Icon name={glyph} size={16} />
                          <Typography as="span" variant="Caption">
                            {icon.label}
                          </Typography>
                        </TooltipContent>
                      </Tooltip>
                    );
                  })}
                </div>
              </TooltipProvider>
            ) : (
              <div className="flex flex-col items-center gap-2 px-4 py-8 text-center">
                <Icon name="search_off" />
                <Typography variant="S2">No matching icons</Typography>
                <Typography variant="B2" tone="muted">
                  Try a different search term.
                </Typography>
              </div>
            )}
            {pageCount > 1 && (
              <Pagination aria-label="Icon pages">
                <PaginationContent>
                  <PaginationItem>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label="Previous icons"
                      disabled={page === 0}
                      onClick={() => changePage(page - 1)}
                    >
                      <Icon name="chevron_left" />
                    </Button>
                  </PaginationItem>
                  <PaginationItem>
                    <Typography variant="B2" tone="muted" role="status">
                      <span className="sr-only">
                        Page {page + 1} of {pageCount}
                      </span>
                      <span aria-hidden="true">
                        Page <SlidingNumber value={page + 1} /> of{" "}
                        <SlidingNumber value={pageCount} />
                      </span>
                    </Typography>
                  </PaginationItem>
                  <PaginationItem>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label="Next icons"
                      disabled={page === pageCount - 1}
                      onClick={() => changePage(page + 1)}
                    >
                      <Icon name="chevron_right" />
                    </Button>
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            )}
          </TabsContent>
        </Tabs>
        <DialogFooter className="shrink-0 flex-row justify-end">
          <DialogClose render={<Button type="button" variant="text" />}>Cancel</DialogClose>
          <Button
            type="button"
            disabled={draft === value}
            onClick={() => {
              hapticFeedback("tap");
              onValueChange(draft);
              setOpen(false);
            }}
          >
            Apply
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export { IconPicker };

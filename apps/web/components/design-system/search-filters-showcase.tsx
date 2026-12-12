"use client";

import { useRef, useState } from "react";

import { hapticFeedback } from "@workspace/ui/behavior/haptics";
import { Button } from "@workspace/ui/components/m3e/button";
import { ListSearchBar } from "@workspace/ui/components/m3e/list-search-bar";
import { LoadMore } from "@workspace/ui/components/m3e/load-more";
import { NoResultsState } from "@workspace/ui/components/m3e/no-results-state";
import { QuickFilterChips } from "@workspace/ui/components/m3e/quick-filter-chips";
import { ResultsCount } from "@workspace/ui/components/m3e/results-count";
import { SingleSelectFilter } from "@workspace/ui/components/m3e/single-select-filter";
import { Typography } from "@workspace/ui/components/m3e/typography";

import {
  type MenuCategoryFilter,
  menuCategoryFilters,
  type MenuQuickFilter,
  menuQuickFilters,
  searchFiltersMenu,
} from "@/data/static/search-filters-showcase";

import { PaymentFiltersExample } from "./payment-filters-example";

const menuBatchSize = 3;

export function SearchFiltersShowcase() {
  return (
    <div className="grid items-start gap-10 xl:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <MenuFiltersExample />
      <PaymentFiltersExample />
    </div>
  );
}

function MenuFiltersExample() {
  const searchInput = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [quickFilters, setQuickFilters] = useState<MenuQuickFilter[]>([]);
  const [category, setCategory] = useState<MenuCategoryFilter>("all");
  const [limit, setLimit] = useState(menuBatchSize);
  const search = query.trim().toLowerCase();
  const matches = searchFiltersMenu.filter(
    (item) =>
      item.name.toLowerCase().includes(search) &&
      (category === "all" || item.category === category) &&
      quickFilters.every((filter) => item[filter]),
  );
  const hasFilters = !!query || quickFilters.length > 0 || category !== "all";
  const visible = matches.slice(0, limit);

  function reset() {
    hapticFeedback("selection");
    searchInput.current?.focus();
    setQuery("");
    setQuickFilters([]);
    setCategory("all");
    setLimit(menuBatchSize);
  }

  return (
    <section aria-labelledby="search-filters-menu" className="grid max-w-3xl gap-6">
      <div className="grid gap-4">
        <ListSearchBar
          ref={searchInput}
          label="Search menu items"
          placeholder="Paneer tikka"
          value={query}
          onValueChange={(next) => {
            setQuery(next);
            setLimit(menuBatchSize);
          }}
        />
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <SingleSelectFilter
            label="Category"
            placeholder="Choose a category"
            icon="restaurant"
            options={menuCategoryFilters}
            value={category}
            onValueChange={(next) => {
              setCategory(next);
              setLimit(menuBatchSize);
            }}
          />
          <QuickFilterChips
            label="Quick filters"
            options={menuQuickFilters}
            value={quickFilters}
            onValueChange={(next) => {
              setQuickFilters(next);
              setLimit(menuBatchSize);
            }}
          />
        </div>
      </div>
      <div className="min-w-0 rounded-3xl bg-surface-container-low p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 pb-3">
          <div>
            <Typography as="h2" id="search-filters-menu" variant="S1">
              Menu items
            </Typography>
            <ResultsCount
              total={matches.length}
              singular="dish"
              plural="dishes"
              range={{ first: 1, last: visible.length }}
            />
          </div>
          {hasFilters && matches.length > 0 && (
            <Button variant="text" onClick={reset}>
              Reset search and filters
            </Button>
          )}
        </div>
        {matches.length ? (
          <>
            <ul id="menu-filter-results" className="divide-y divide-outline-variant">
              {visible.map((item) => (
                <li
                  key={item.name}
                  className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3"
                >
                  <div>
                    <Typography variant="S2">{item.name}</Typography>
                    <Typography variant="B2" tone="muted">
                      {menuCategoryFilters.find(({ value }) => value === item.category)?.label}
                      {item.vegetarian && " · Vegetarian"}
                    </Typography>
                  </div>
                  <Typography variant="B2" tone={item.available ? "muted" : "error"}>
                    {item.available ? "In stock" : "Sold out"}
                  </Typography>
                </li>
              ))}
            </ul>
            {matches.length > menuBatchSize && (
              <div className="flex justify-center border-t border-outline-variant pt-4">
                <LoadMore
                  controls="menu-filter-results"
                  hasMore={visible.length < matches.length}
                  onLoadMore={() =>
                    setLimit((current) => Math.min(current + menuBatchSize, matches.length))
                  }
                />
              </div>
            )}
          </>
        ) : (
          <NoResultsState
            title="No matching dishes"
            description="Try a different dish name or change your filters."
            action={
              <Button variant="outlined" onClick={reset}>
                Reset search and filters
              </Button>
            }
          />
        )}
      </div>
    </section>
  );
}

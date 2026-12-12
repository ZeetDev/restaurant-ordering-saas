"use client";

import { type SetStateAction, useRef, useState } from "react";

import { hapticFeedback } from "@workspace/ui/behavior/haptics";
import {
  type AppliedFilter,
  AppliedFilterChips,
} from "@workspace/ui/components/m3e/applied-filter-chips";
import { Button } from "@workspace/ui/components/m3e/button";
import {
  type DateFilterRange,
  DateRangeFilter,
} from "@workspace/ui/components/m3e/date-range-filter";
import { FilterPanel } from "@workspace/ui/components/m3e/filter-panel";
import { GroupByControl } from "@workspace/ui/components/m3e/group-by-control";
import { MultiSelectFilter } from "@workspace/ui/components/m3e/multi-select-filter";
import { NoResultsState } from "@workspace/ui/components/m3e/no-results-state";
import {
  type NumericFilterRange,
  NumericRangeFilter,
} from "@workspace/ui/components/m3e/numeric-range-filter";
import { PaginationControls } from "@workspace/ui/components/m3e/pagination-controls";
import { ResultsCount } from "@workspace/ui/components/m3e/results-count";
import { SortControl } from "@workspace/ui/components/m3e/sort-control";
import { SortableColumnHeader } from "@workspace/ui/components/m3e/sortable-column-header";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/m3e/table";
import { Typography } from "@workspace/ui/components/m3e/typography";
import { ViewSwitcher } from "@workspace/ui/components/m3e/view-switcher";

import {
  paymentAmountBounds,
  paymentDatePresets,
  type PaymentGroup,
  paymentGroups,
  paymentPreviewDate,
  type PaymentSort,
  paymentSortOptions,
  type PaymentStatusFilter,
  paymentStatusFilters,
  type PaymentView,
  paymentViews,
  searchFiltersPayments,
} from "@/data/static/search-filters-showcase";

const dateFormatter = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" });
const shortDateFormatter = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short" });
const amountFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

type PaymentFilters = {
  statuses: readonly PaymentStatusFilter[];
  dates: DateFilterRange | null;
  amounts: NumericFilterRange;
};

const defaultFilters: PaymentFilters = { statuses: [], dates: null, amounts: paymentAmountBounds };
const [lowerBound, upperBound] = paymentAmountBounds;
const paymentPageSize = 2;

type SamplePayment = (typeof searchFiltersPayments)[number];
const paymentSortComparators: Record<PaymentSort, (a: SamplePayment, b: SamplePayment) => number> =
  {
    newest: (a, b) => b.date.getTime() - a.date.getTime() || b.order.localeCompare(a.order),
    oldest: (a, b) => a.date.getTime() - b.date.getTime() || a.order.localeCompare(b.order),
    highest: (a, b) => b.total - a.total,
    lowest: (a, b) => a.total - b.total,
  };

function statusLabel(status: PaymentStatusFilter) {
  return paymentStatusFilters.find(({ value }) => value === status)?.label ?? status;
}

function groupPayments(payments: SamplePayment[], group: PaymentGroup) {
  if (group === "none") return [{ label: "", payments }];

  const groups = new Map<string, SamplePayment[]>();
  for (const payment of payments) {
    const label =
      group === "status" ? statusLabel(payment.status) : dateFormatter.format(payment.date);
    const records = groups.get(label);
    if (records) records.push(payment);
    else groups.set(label, [payment]);
  }
  return Array.from(groups, ([label, payments]) => ({ label, payments }));
}

function PaymentResults({
  payments,
  group,
  view,
  sort,
  onSortChange,
}: {
  payments: SamplePayment[];
  group: PaymentGroup;
  view: PaymentView;
  sort: PaymentSort;
  onSortChange: (sort: PaymentSort) => void;
}) {
  const groups = groupPayments(payments, group);

  if (view === "table") {
    return (
      <Table aria-label="Payments">
        <TableHeader>
          <TableRow>
            <TableHead scope="col">
              <Typography as="span" variant="S3">
                Order
              </Typography>
            </TableHead>
            <SortableColumnHeader
              label="Date"
              direction={
                sort === "newest" ? "descending" : sort === "oldest" ? "ascending" : undefined
              }
              initialDirection="descending"
              onSort={(direction) => onSortChange(direction === "ascending" ? "oldest" : "newest")}
            />
            <SortableColumnHeader
              label="Total"
              align="end"
              direction={
                sort === "highest" ? "descending" : sort === "lowest" ? "ascending" : undefined
              }
              initialDirection="descending"
              onSort={(direction) => onSortChange(direction === "ascending" ? "lowest" : "highest")}
            />
          </TableRow>
        </TableHeader>
        {groups.map(({ label, payments }) => (
          <TableBody key={label}>
            {label && (
              <TableRow>
                <TableHead scope="rowgroup" colSpan={3} className="bg-surface-container">
                  <Typography as="span" variant="S3">
                    {label}
                  </Typography>
                </TableHead>
              </TableRow>
            )}
            {payments.map((payment) => (
              <TableRow key={payment.order}>
                <TableCell>
                  <Typography variant="B2">#{payment.order}</Typography>
                  <Typography variant="Caption" tone="muted">
                    {statusLabel(payment.status)}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Typography variant="B2">
                    <span className="sr-only">{dateFormatter.format(payment.date)}</span>
                    <span aria-hidden="true">{shortDateFormatter.format(payment.date)}</span>
                  </Typography>
                </TableCell>
                <TableCell className="text-end">
                  <Typography variant="B2" tabular>
                    {amountFormatter.format(payment.total)}
                  </Typography>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        ))}
      </Table>
    );
  }

  return (
    <div className="grid gap-4">
      {groups.map(({ label, payments }) => (
        <div key={label}>
          {label && (
            <Typography as="h3" variant="S3" className="border-b border-outline-variant py-2">
              {label}
            </Typography>
          )}
          <ul className="divide-y divide-outline-variant">
            {payments.map((payment) => (
              <li
                key={payment.order}
                className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2"
              >
                <div>
                  <Typography variant="S2">Order #{payment.order}</Typography>
                  <Typography variant="Caption" tone="muted">
                    {dateFormatter.format(payment.date)} · {statusLabel(payment.status)}
                  </Typography>
                </div>
                <Typography variant="S2" tabular>
                  {amountFormatter.format(payment.total)}
                </Typography>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

export function PaymentFiltersExample() {
  const trigger = useRef<HTMLButtonElement>(null);
  const [filters, setFilters] = useState(defaultFilters);
  const [sort, setSort] = useState<PaymentSort>("newest");
  const [group, setGroup] = useState<PaymentGroup>("none");
  const [view, setView] = useState<PaymentView>("table");
  const [page, setPage] = useState(1);
  const { statuses, dates, amounts } = filters;
  const [minimum, maximum] = amounts;

  const matches = searchFiltersPayments
    .filter(
      (payment) =>
        (!statuses.length || statuses.includes(payment.status)) &&
        (!dates || (payment.date >= dates.from && payment.date <= dates.to)) &&
        payment.total >= minimum &&
        payment.total <= maximum,
    )
    .sort(paymentSortComparators[sort]);
  const ordered = groupPayments(matches, group).flatMap(({ payments }) => payments);
  const pageCount = Math.ceil(matches.length / paymentPageSize);
  const currentPage = Math.min(page, Math.max(1, pageCount));
  const start = (currentPage - 1) * paymentPageSize;
  const visible = ordered.slice(start, start + paymentPageSize);

  function changeFilters(next: SetStateAction<PaymentFilters>) {
    setFilters(next);
    setPage(1);
  }

  function changeSort(next: PaymentSort) {
    setSort(next);
    setPage(1);
  }

  const appliedFilters: AppliedFilter[] = paymentStatusFilters
    .filter(({ value }) => statuses.includes(value))
    .map(({ value, label }) => ({
      id: value,
      label,
      onRemove: () =>
        changeFilters((current) => ({
          ...current,
          statuses: current.statuses.filter((status) => status !== value),
        })),
    }));
  if (dates) {
    appliedFilters.push({
      id: "dates",
      label: dateFormatter.formatRange(dates.from, dates.to),
      onRemove: () => changeFilters((current) => ({ ...current, dates: null })),
    });
  }
  if (minimum !== lowerBound || maximum !== upperBound) {
    appliedFilters.push({
      id: "amount",
      label: `${amountFormatter.format(minimum)}–${amountFormatter.format(maximum)}`,
      onRemove: () => changeFilters((current) => ({ ...current, amounts: paymentAmountBounds })),
    });
  }

  return (
    <section
      id="payment-history-filters"
      aria-labelledby="search-filters-payments"
      className="grid min-w-0 scroll-mt-6 gap-5 rounded-3xl bg-surface-container-low p-4 sm:p-6"
    >
      <header>
        <Typography as="h2" id="search-filters-payments" variant="S1">
          Payment history
        </Typography>
        <Typography variant="B2" tone="muted">
          Sample payments through {dateFormatter.format(paymentPreviewDate)}
        </Typography>
      </header>
      <div className="flex flex-wrap items-center gap-3">
        <FilterPanel
          ref={trigger}
          title="Payment filters"
          value={filters}
          defaultValue={defaultFilters}
          onApply={changeFilters}
        >
          {(draft, setDraft) => (
            <div className="grid gap-5">
              <MultiSelectFilter
                label="Payment status"
                placeholder="All statuses"
                icon="payments"
                options={paymentStatusFilters}
                value={draft.statuses}
                onValueChange={(statuses) => setDraft((current) => ({ ...current, statuses }))}
              />
              <DateRangeFilter
                label="Payment dates"
                locale="en-IN"
                presets={paymentDatePresets}
                value={draft.dates}
                onValueChange={(dates) => setDraft((current) => ({ ...current, dates }))}
              />
              <NumericRangeFilter
                label="Order total (₹)"
                min={lowerBound}
                max={upperBound}
                step={50}
                value={draft.amounts}
                onValueChange={(amounts) => setDraft((current) => ({ ...current, amounts }))}
              />
            </div>
          )}
        </FilterPanel>
        <SortControl options={paymentSortOptions} value={sort} onValueChange={changeSort} />
        <GroupByControl
          options={paymentGroups}
          value={group}
          onValueChange={(next) => {
            setGroup(next);
            setPage(1);
          }}
        />
      </div>
      <AppliedFilterChips filters={appliedFilters} fallbackFocus={trigger} />
      <div className="min-w-0 border-t border-outline-variant pt-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
          <ResultsCount
            total={matches.length}
            singular="payment"
            plural="payments"
            range={{ first: start + 1, last: start + visible.length }}
          />
          <ViewSwitcher
            label="Payment view"
            options={paymentViews}
            value={view}
            onValueChange={setView}
          />
        </div>
        {matches.length ? (
          <PaymentResults
            payments={visible}
            group={group}
            view={view}
            sort={sort}
            onSortChange={changeSort}
          />
        ) : (
          <NoResultsState
            title="No matching payments"
            description="Widen the date or amount range, or change the payment status."
            action={
              <Button
                variant="outlined"
                onClick={() => {
                  hapticFeedback("selection");
                  trigger.current?.focus();
                  changeFilters(defaultFilters);
                }}
              >
                Clear payment filters
              </Button>
            }
          />
        )}
        {pageCount > 1 && (
          <div className="border-t border-outline-variant pt-3">
            <PaginationControls
              label="Payment pages"
              page={currentPage}
              pageCount={pageCount}
              onPageChange={setPage}
            />
          </div>
        )}
      </div>
    </section>
  );
}

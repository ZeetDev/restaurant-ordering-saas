"use client";

import { useMemo, useState } from "react";

import { ActivityRecord, useActivityOpened } from "@workspace/ui/behavior/activity";
import { SlidingNumber } from "@workspace/ui/behavior/sliding-number";
import {
  Alert as NativeM3Alert,
  AlertDescription as NativeM3AlertDescription,
} from "@workspace/ui/components/m3e/alert";
import { Badge as NativeM3Badge } from "@workspace/ui/components/m3e/badge";
import { Button } from "@workspace/ui/components/m3e/button";
import { Field, FieldError, FieldLabel } from "@workspace/ui/components/m3e/field";
// @icons block check check_circle history menu_book receipt_long room_service skillet work_history
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Input } from "@workspace/ui/components/m3e/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/m3e/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@workspace/ui/components/m3e/tabs";
import { formatMoney } from "@workspace/ui/lib/currency";

import {
  type FloorHistoryRecord,
  floorHistoryReferenceDate,
  type FloorHistoryResult,
  type FloorHistoryType,
} from "@/data/static/floor-staff-history";

import { FloorActivityBadge } from "./floor-staff-activity";
import styles from "./floor-staff-history.module.css";
import { useFloorStaffPreview } from "./floor-staff-preview-provider";
import { FloorPreviewNotice } from "./floor-staff-service-shared";

type DatePreset = "all" | "today" | "7-days" | "30-days" | "custom";
type SortOrder = "newest" | "oldest";
type FilterValue<T extends string> = T | "all";

const pageSize = 7;

const datePresetLabels: Record<DatePreset, string> = {
  all: "All dates",
  today: "Today",
  "7-days": "Last 7 days",
  "30-days": "Last 30 days",
  custom: "Custom range",
};

const resultLabels: Record<FilterValue<FloorHistoryResult>, string> = {
  all: "All outcomes",
  served: "Served",
  completed: "Completed",
  "handed-off": "Handed off",
  recorded: "Recorded / accepted",
  canceled: "Canceled",
};

const sortLabels: Record<SortOrder, string> = {
  newest: "Newest first",
  oldest: "Oldest first",
};

const dateFormat = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  day: "2-digit",
  month: "short",
  year: "numeric",
});

const timeFormat = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  hour: "numeric",
  minute: "2-digit",
});

function Count({ value }: { value: number }) {
  return (
    <>
      <span aria-hidden="true">
        <SlidingNumber value={value} />
      </span>
      <span className="sr-only">{value}</span>
    </>
  );
}

const typeIcons = {
  order: "skillet",
  service: "room_service",
  bill: "receipt_long",
  visit: "menu_book",
};

const resultConfig: Record<
  FloorHistoryResult,
  {
    tone: "neutral" | "brand" | "info" | "success" | "warning" | "error";
    icon: string;
  }
> = {
  served: { tone: "success", icon: "check_circle" },
  completed: { tone: "success", icon: "check" },
  "handed-off": { tone: "info", icon: "receipt_long" },
  recorded: { tone: "neutral", icon: "work_history" },
  canceled: { tone: "error", icon: "block" },
};

function TypeMark({ record }: { record: FloorHistoryRecord }) {
  const iconName = typeIcons[record.type];
  const tone = {
    order: "bg-secondary-container text-on-secondary-container",
    service: "bg-tertiary-container text-on-tertiary-container",
    bill: "bg-secondary-container text-secondary",
    visit: "bg-muted text-muted-foreground",
  }[record.type];

  return (
    <span className={`grid size-10 shrink-0 place-items-center rounded-md ${tone}`}>
      <Icon name={iconName} aria-hidden="true" className="size-4.5" />
      <span className="sr-only">{record.typeLabel}</span>
    </span>
  );
}

function ResultBadge({ record }: { record: FloorHistoryRecord }) {
  const { tone, icon: iconName } = resultConfig[record.result];

  return (
    <NativeM3Badge
      variant={
        (
          {
            neutral: "outline",
            brand: "default",
            info: "secondary",
            success: "secondary",
            warning: "tertiary",
            error: "destructive",
          } as const
        )[tone]
      }
    >
      {<Icon name={iconName} aria-hidden="true" className="size-3.5" />}
      {record.resultLabel}
    </NativeM3Badge>
  );
}

function RecordDetails({
  record,
  compact = false,
}: {
  record: FloorHistoryRecord;
  compact?: boolean;
}) {
  return (
    <div
      className={`grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(14rem,0.7fr)] ${
        compact ? "border-t pt-4" : "rounded-md bg-muted/55 p-4"
      }`}
    >
      <div>
        <p className={"text-label-large"}>Service context</p>
        <p className={"text-body-medium"}>{record.context}</p>
        <ul className="mt-3 grid gap-1.5 text-sm text-muted-foreground">
          {record.details.map((detail) => (
            <li key={detail} className="flex gap-2">
              <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" />
              <span>{detail}</span>
            </li>
          ))}
        </ul>
      </div>
      <dl className="grid grid-cols-2 content-start gap-x-4 gap-y-3 text-sm">
        <div>
          <dt className="text-xs font-semibold text-muted-foreground">Reference</dt>
          <dd className="mt-1 font-semibold tabular-nums">{record.referenceId}</dd>
        </div>
        <div>
          <dt className="text-xs font-semibold text-muted-foreground">Visit</dt>
          <dd className="mt-1 font-semibold tabular-nums">{record.visitId}</dd>
        </div>
        <div>
          <dt className="text-xs font-semibold text-muted-foreground">Team member</dt>
          <dd className="mt-1 font-semibold">{record.actor}</dd>
        </div>
        <div>
          <dt className="text-xs font-semibold text-muted-foreground">Table</dt>
          <dd className="mt-1 font-semibold">Table {record.tableNumber}</dd>
        </div>
        {record.amount !== undefined ? (
          <div className="col-span-2">
            <dt className="text-xs font-semibold text-muted-foreground">
              {record.result === "canceled"
                ? "Canceled value · not charged"
                : record.type === "bill"
                  ? "Bill value at handoff"
                  : record.type === "visit"
                    ? "Settled visit total"
                    : "Order value"}
            </dt>
            <dd className="mt-1 font-semibold tabular-nums">{formatMoney(record.amount)}</dd>
          </div>
        ) : null}
      </dl>
    </div>
  );
}

function isInDateRange(
  record: FloorHistoryRecord,
  preset: DatePreset,
  customStart: string,
  customEnd: string,
) {
  if (preset === "all") return true;
  const recordDate = record.occurredAt.slice(0, 10);
  const referenceDate = floorHistoryReferenceDate.slice(0, 10);
  if (preset === "today") return recordDate === referenceDate;
  if (preset === "custom") {
    if (customStart && recordDate < customStart) return false;
    if (customEnd && recordDate > customEnd) return false;
    return true;
  }

  const date = new Date(record.occurredAt);
  const cutoff = new Date(floorHistoryReferenceDate);
  cutoff.setDate(cutoff.getDate() - (preset === "7-days" ? 6 : 29));
  cutoff.setHours(0, 0, 0, 0);
  return date >= cutoff;
}

function escapeCsv(value: string | number) {
  const text = String(value).replaceAll('"', '""');
  return `"${text}"`;
}

function HistoryFilter({
  id,
  label,
  value,
  options,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select value={value} onValueChange={(next) => onChange(next || options[0]!.value)}>
        <SelectTrigger id={id}>
          <SelectValue>{options.find((option) => option.value === value)?.label}</SelectValue>
        </SelectTrigger>
        <SelectContent align="start" alignItemWithTrigger={false}>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
}

export function FloorStaffHistory() {
  const { history: floorHistoryRecords } = useFloorStaffPreview();
  const [search, setSearch] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [exportFeedback, setExportFeedback] = useState<{ message: string; error: boolean } | null>(
    null,
  );
  const [datePreset, setDatePreset] = useState<DatePreset>("all");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");
  const [type, setType] = useState<FilterValue<FloorHistoryType>>("all");
  const [result, setResult] = useState<FilterValue<FloorHistoryResult>>("all");
  const [actor, setActor] = useState("all");
  const [table, setTable] = useState("all");
  const [sort, setSort] = useState<SortOrder>("newest");
  const [page, setPage] = useState(1);
  const [expandedRecord, setExpandedRecord] = useState<string | null>(null);

  const actorOptions = useMemo(
    () => [...new Set(floorHistoryRecords.map((record) => record.actor))].sort(),
    [floorHistoryRecords],
  );
  const tableOptions = useMemo(
    () =>
      [...new Set(floorHistoryRecords.map((record) => record.tableNumber))].sort((a, b) => a - b),
    [floorHistoryRecords],
  );
  const invalidDateRange =
    datePreset === "custom" && Boolean(customStart && customEnd && customStart > customEnd);

  const filteredRecords = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return floorHistoryRecords
      .filter((record) => {
        const searchable = [
          record.title,
          record.description,
          record.typeLabel,
          record.resultLabel,
          record.referenceId,
          record.visitId,
          record.actor,
          `table ${record.tableNumber}`,
          record.context,
          ...record.details,
        ]
          .join(" ")
          .toLocaleLowerCase();

        return (
          (!query || searchable.includes(query)) &&
          !invalidDateRange &&
          isInDateRange(record, datePreset, customStart, customEnd) &&
          (type === "all" || record.type === type) &&
          (result === "all" || record.result === result) &&
          (actor === "all" || record.actor === actor) &&
          (table === "all" || String(record.tableNumber) === table)
        );
      })
      .sort((a, b) => {
        const difference = new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime();
        return sort === "newest" ? difference : -difference;
      });
  }, [
    floorHistoryRecords,
    actor,
    customEnd,
    customStart,
    datePreset,
    invalidDateRange,
    result,
    search,
    sort,
    table,
    type,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paginatedRecords = filteredRecords.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );
  const rangeStart = filteredRecords.length ? (currentPage - 1) * pageSize + 1 : 0;
  const rangeEnd = Math.min(currentPage * pageSize, filteredRecords.length);
  useActivityOpened(
    paginatedRecords.map((record) => `history:${record.id}`),
    `${type}:${currentPage}`,
  );

  const activeFilterCount = [
    Boolean(search.trim()),
    datePreset !== "all",
    type !== "all",
    result !== "all",
    actor !== "all",
    table !== "all",
  ].filter(Boolean).length;

  const resetFilters = () => {
    setSearch("");
    setDatePreset("all");
    setCustomStart("");
    setCustomEnd("");
    setType("all");
    setResult("all");
    setActor("all");
    setTable("all");
    setSort("newest");
    setPage(1);
    setExpandedRecord(null);
  };

  const exportHistory = () => {
    try {
      const headings = [
        "Date",
        "Time",
        "Activity",
        "Outcome",
        "Table",
        "Visit",
        "Reference",
        "Team member",
        "Details",
        "Amount",
      ];
      const rows = filteredRecords.map((record) => {
        const occurredAt = new Date(record.occurredAt);
        return [
          dateFormat.format(occurredAt),
          timeFormat.format(occurredAt),
          record.title,
          record.resultLabel,
          `Table ${record.tableNumber}`,
          record.visitId,
          record.referenceId,
          record.actor,
          [record.description, record.context, ...record.details].join(" | "),
          record.amount ?? "",
        ];
      });
      const csv = [headings, ...rows]
        .map((row) => row.map((value) => escapeCsv(value)).join(","))
        .join("\n");
      const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = `floor-history-${datePreset === "custom" ? `${customStart || "earliest"}-to-${customEnd || "latest"}` : datePreset}.csv`;
      document.body.append(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setExportFeedback({
        message: `CSV download started for ${filteredRecords.length} ${filteredRecords.length === 1 ? "record" : "records"}.`,
        error: false,
      });
    } catch {
      setExportFeedback({
        message: "The CSV could not be downloaded. Try exporting again.",
        error: true,
      });
    }
  };

  const activeChips = [
    search.trim()
      ? { key: "search", label: `Search: ${search.trim()}`, clear: () => setSearch("") }
      : null,
    datePreset !== "all"
      ? {
          key: "date",
          label:
            datePreset === "custom" && (customStart || customEnd)
              ? `${customStart || "Earliest"} – ${customEnd || "Latest"}`
              : datePresetLabels[datePreset],
          clear: () => {
            setDatePreset("all");
            setCustomStart("");
            setCustomEnd("");
          },
        }
      : null,
    type !== "all"
      ? {
          key: "type",
          label: floorHistoryRecords.find((record) => record.type === type)?.typeLabel ?? type,
          clear: () => setType("all"),
        }
      : null,
    result !== "all"
      ? {
          key: "result",
          label: resultLabels[result],
          clear: () => setResult("all"),
        }
      : null,
    actor !== "all" ? { key: "actor", label: actor, clear: () => setActor("all") } : null,
    table !== "all"
      ? { key: "table", label: `Table ${table}`, clear: () => setTable("all") }
      : null,
  ].filter((chip): chip is { key: string; label: string; clear: () => void } => Boolean(chip));

  const updateFilter = (setter: (value: string) => void) => (value: string) => {
    setter(value);
    setPage(1);
    setExpandedRecord(null);
  };
  const groups = paginatedRecords.reduce<{ date: string; records: FloorHistoryRecord[] }[]>(
    (days, record) => {
      const date = record.occurredAt.slice(0, 10);
      const last = days.at(-1);
      if (last?.date === date) last.records.push(record);
      else days.push({ date, records: [record] });
      return days;
    },
    [],
  );
  const secondaryFilterCount = [result !== "all", actor !== "all", table !== "all"].filter(
    Boolean,
  ).length;

  return (
    <section aria-label="Floor history" className="p-5 sm:p-6 lg:p-8">
      <div className={styles.surface}>
        <FloorPreviewNotice showFeedback={false} />
        <div className={styles.heading}>
          <div>
            <h2 className="text-headline-small font-bold">Service history</h2>
            <p className="mt-2 max-w-xl text-sm/6 text-muted-foreground">
              Orders, guest requests, and table visits. All the detail for a smooth handoff.
            </p>
          </div>
          <Button
            onClick={exportHistory}
            disabled={!filteredRecords.length || invalidDateRange}
            aria-label={`Export all ${filteredRecords.length} matching history records as CSV`}
            variant={"outline"}
          >
            <Icon name="download" aria-hidden="true" data-icon="inline-start" />
            Export CSV
          </Button>
        </div>

        {exportFeedback && (
          <NativeM3Alert variant={"default"} role={exportFeedback.error ? "alert" : "status"}>
            {<Icon name="download" className="size-4" />}
            <NativeM3AlertDescription>
              <div className="flex items-center justify-between gap-4">
                <span>{exportFeedback.message}</span>
                <Button
                  aria-label="Dismiss export message"
                  onClick={() => setExportFeedback(null)}
                  variant={"ghost"}
                  size={"icon"}
                >
                  <Icon name="close" aria-hidden="true" />
                </Button>
              </div>
            </NativeM3AlertDescription>
          </NativeM3Alert>
        )}

        <Tabs
          value={type}
          onValueChange={(value) => {
            setType(value as FilterValue<FloorHistoryType>);
            setPage(1);
            setExpandedRecord(null);
          }}
        >
          <div className={styles.categoryBar}>
            <TabsList aria-label="History activity type" variant={"segmented"}>
              {(["all", "order", "service", "bill", "visit"] as const).map((category) => {
                const iconName = category === "all" ? "history" : typeIcons[category];
                return (
                  <TabsTrigger key={category} value={category}>
                    <Icon name={iconName} aria-hidden="true" />
                    {category === "all"
                      ? "All activity"
                      : category === "service"
                        ? "Requests"
                        : category === "bill"
                          ? "Bill handoffs"
                          : category === "visit"
                            ? "Visits & notes"
                            : "Orders"}
                    <span className="tabular-nums">
                      <Count
                        value={
                          category === "all"
                            ? floorHistoryRecords.length
                            : floorHistoryRecords.filter((record) => record.type === category)
                                .length
                        }
                      />
                    </span>
                  </TabsTrigger>
                );
              })}
            </TabsList>
          </div>
          <div className={styles.filters}>
            <div className={styles.search}>
              <label
                htmlFor="history-search"
                className="text-xs font-semibold text-muted-foreground"
              >
                Search history
              </label>
              <div className="relative mt-2">
                <Icon
                  name="search"
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground"
                />
                <Input
                  id="history-search"
                  type="search"
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                  placeholder="Table, visit, reference, or keyword"
                ></Input>
                {search && (
                  <Button
                    aria-label="Clear history search"
                    onClick={() => {
                      setSearch("");
                      setPage(1);
                    }}
                    variant={"ghost"}
                    size={"icon"}
                  >
                    <Icon name="close" aria-hidden="true" />
                  </Button>
                )}
              </div>
            </div>
            <HistoryFilter
              id="history-date"
              label="Date range"
              value={datePreset}
              options={Object.entries(datePresetLabels).map(([value, label]) => ({ value, label }))}
              onChange={updateFilter((value) => setDatePreset(value as DatePreset))}
            />
            <HistoryFilter
              id="history-sort"
              label="Sort by"
              value={sort}
              options={Object.entries(sortLabels).map(([value, label]) => ({ value, label }))}
              onChange={updateFilter((value) => setSort(value as SortOrder))}
            />
            <Button
              aria-expanded={filtersOpen}
              aria-controls="history-more-filters"
              onClick={() => setFiltersOpen(!filtersOpen)}
              variant={filtersOpen ? "secondary" : "outline"}
            >
              <Icon name="tune" aria-hidden="true" data-icon="inline-start" />
              Filters {secondaryFilterCount > 0 && <Count value={secondaryFilterCount} />}
              {filtersOpen ? (
                <Icon name="expand_less" aria-hidden="true" />
              ) : (
                <Icon name="expand_more" aria-hidden="true" />
              )}
            </Button>
          </div>
          {filtersOpen && (
            <div id="history-more-filters" className={styles.moreFilters}>
              <HistoryFilter
                id="history-result"
                label="Outcome"
                value={result}
                options={Object.entries(resultLabels).map(([value, label]) => ({ value, label }))}
                onChange={updateFilter((value) =>
                  setResult(value as FilterValue<FloorHistoryResult>),
                )}
              />
              <HistoryFilter
                id="history-actor"
                label="Team member"
                value={actor}
                options={[
                  { value: "all", label: "All team members" },
                  ...actorOptions.map((value) => ({ value, label: value })),
                ]}
                onChange={updateFilter(setActor)}
              />
              <HistoryFilter
                id="history-table"
                label="Table"
                value={table}
                options={[
                  { value: "all", label: "All tables" },
                  ...tableOptions.map((value) => ({
                    value: String(value),
                    label: `Table ${value}`,
                  })),
                ]}
                onChange={updateFilter(setTable)}
              />
            </div>
          )}
          {datePreset === "custom" && (
            <div className={styles.customDates}>
              <Field>
                <FieldLabel htmlFor="history-start-date">From date</FieldLabel>
                <Input
                  id="history-start-date"
                  type="date"
                  value={customStart}
                  max={customEnd || floorHistoryReferenceDate.slice(0, 10)}
                  aria-invalid={invalidDateRange}
                  aria-describedby={invalidDateRange ? "history-date-error" : undefined}
                  onChange={(event) => {
                    setCustomStart(event.target.value);
                    setPage(1);
                  }}
                ></Input>
              </Field>
              <Field>
                <FieldLabel htmlFor="history-end-date">To date</FieldLabel>
                <Input
                  id="history-end-date"
                  type="date"
                  value={customEnd}
                  min={customStart || undefined}
                  max={floorHistoryReferenceDate.slice(0, 10)}
                  aria-invalid={invalidDateRange}
                  aria-describedby={invalidDateRange ? "history-date-error" : undefined}
                  onChange={(event) => {
                    setCustomEnd(event.target.value);
                    setPage(1);
                  }}
                ></Input>
              </Field>
              {invalidDateRange && (
                <FieldError id="history-date-error" role="alert">
                  The start date must be on or before the end date.
                </FieldError>
              )}
            </div>
          )}
          {activeChips.length > 0 && (
            <div className={styles.activeFilters} aria-label="Active filters">
              {activeChips.map((chip) => (
                <Button
                  key={chip.key}
                  aria-label={`Remove filter: ${chip.label}`}
                  onClick={() => {
                    chip.clear();
                    setPage(1);
                    setExpandedRecord(null);
                  }}
                  variant={"secondary"}
                >
                  <span className="truncate">{chip.label}</span>
                  <Icon name="close" aria-hidden="true" data-icon="inline-end" />
                </Button>
              ))}
              <Button onClick={resetFilters} variant={"ghost"}>
                Clear all
              </Button>
            </div>
          )}
          <TabsContent value={type}>
            <div className={styles.context}>
              <p className="flex items-center gap-2">
                <Icon name="sort" aria-hidden="true" className="size-4" />
                {sortLabels[sort]}
              </p>
              <p role="status" aria-atomic="true">
                <Count value={rangeStart} />–<Count value={rangeEnd} /> of{" "}
                <Count value={filteredRecords.length} /> records
              </p>
            </div>
            {paginatedRecords.length ? (
              <div className={styles.ledger}>
                {groups.map((group) => (
                  <section
                    key={group.date}
                    aria-label={dateFormat.format(new Date(group.records[0]!.occurredAt))}
                  >
                    <div className={styles.dayHeading}>
                      <h3 className="text-sm font-semibold">
                        {group.date === floorHistoryReferenceDate.slice(0, 10)
                          ? "Today"
                          : dateFormat.format(new Date(group.records[0]!.occurredAt))}
                      </h3>
                      {group.date === floorHistoryReferenceDate.slice(0, 10) && (
                        <span className="text-xs text-muted-foreground">
                          {dateFormat.format(new Date(group.records[0]!.occurredAt))}
                        </span>
                      )}
                    </div>
                    {group.records.map((record) => {
                      const expanded = expandedRecord === record.id;
                      return (
                        <ActivityRecord key={record.id} ids={[`history:${record.id}`]}>
                          <article className={styles.record} data-expanded={expanded}>
                            <div className={styles.recordRow}>
                              <time className={styles.time} dateTime={record.occurredAt}>
                                {timeFormat.format(new Date(record.occurredAt))}
                              </time>
                              <div className={styles.activity}>
                                <TypeMark record={record} />
                                <div className="min-w-0">
                                  <h4 className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                                    {record.title}
                                    <FloorActivityBadge
                                      id={`history:${record.id}`}
                                      interactive
                                    ></FloorActivityBadge>
                                  </h4>
                                  <p className="mt-1 text-sm/6 text-muted-foreground">
                                    {record.description}
                                  </p>
                                  <p className="mt-1.5 text-xs text-muted-foreground tabular-nums">
                                    {record.referenceId}
                                    {record.amount !== undefined &&
                                      record.result !== "canceled" && (
                                        <> · {formatMoney(record.amount)}</>
                                      )}
                                    {record.result === "canceled" && " · No charge"}
                                  </p>
                                </div>
                              </div>
                              <div className={styles.visit}>
                                <p className="text-sm font-semibold">Table {record.tableNumber}</p>
                                <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                                  {record.visitId}
                                </p>
                                <p className="mt-1 text-xs text-muted-foreground">{record.actor}</p>
                              </div>
                              <div className={styles.outcome}>
                                <ResultBadge record={record} />
                              </div>
                              <Button
                                aria-label={`${expanded ? "Hide" : "View"} audit details for ${record.referenceId}`}
                                aria-expanded={expanded}
                                aria-controls={`history-details-${record.id}`}
                                onClick={() => setExpandedRecord(expanded ? null : record.id)}
                                variant={"ghost"}
                                size={"icon"}
                              >
                                {expanded ? (
                                  <Icon name="expand_less" aria-hidden="true" />
                                ) : (
                                  <Icon name="expand_more" aria-hidden="true" />
                                )}
                              </Button>
                            </div>
                            {expanded && (
                              <div id={`history-details-${record.id}`} className={styles.details}>
                                <RecordDetails record={record} compact />
                              </div>
                            )}
                          </article>
                        </ActivityRecord>
                      );
                    })}
                  </section>
                ))}
                <div className={styles.pagination}>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    Page <Count value={currentPage} /> of <Count value={totalPages} />
                  </p>
                  <div className="flex gap-2">
                    <Button
                      disabled={currentPage === 1}
                      onClick={() => {
                        setExpandedRecord(null);
                        setPage(currentPage - 1);
                      }}
                      variant={"outline"}
                    >
                      <Icon name="chevron_left" aria-hidden="true" /> Previous
                    </Button>
                    <Button
                      disabled={currentPage === totalPages}
                      onClick={() => {
                        setExpandedRecord(null);
                        setPage(currentPage + 1);
                      }}
                      variant={"outline"}
                    >
                      Next <Icon name="chevron_right" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
              <div className={styles.empty}>
                <Icon
                  name="search_off"
                  aria-hidden="true"
                  className="mb-4 size-8 text-muted-foreground"
                />
                <h3 className={"text-title-large"}>
                  {activeFilterCount ? "No matching activity" : "Your service history starts here"}
                </h3>
                <p className={"text-body-medium"}>
                  {invalidDateRange
                    ? "Correct the date range above to see your records."
                    : activeFilterCount
                      ? "Try a different table or reference, widen the date range, or clear your filters."
                      : "Orders, requests, and table visits will appear here as service happens."}
                </p>
                {activeFilterCount > 0 && (
                  <Button onClick={resetFilters} variant={"outline"}>
                    <Icon name="rotate_left" aria-hidden="true" /> Clear filters
                  </Button>
                )}
              </div>
            )}
            <p className={styles.footnote}>
              Illustrative service history · Preview actions are saved in this browser. If browser
              storage is unavailable, they last only while the preview stays open.
            </p>
          </TabsContent>
        </Tabs>
      </div>
    </section>
  );
}

"use client";

import { useRef, useState } from "react";

import { hapticFeedback } from "@workspace/ui/behavior/haptics";
import { BulkActionBar } from "@workspace/ui/components/m3e/bulk-action-bar";
import { BulkSelectionBar } from "@workspace/ui/components/m3e/bulk-selection-bar";
import { Button } from "@workspace/ui/components/m3e/button";
import { Checkbox } from "@workspace/ui/components/m3e/checkbox";
import { ConfirmRecordAction } from "@workspace/ui/components/m3e/confirm-record-action";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { toast } from "@workspace/ui/components/m3e/sonner";
import { Typography } from "@workspace/ui/components/m3e/typography";

import { demoBulkSelectedIds, demoMenuRecords } from "@/data/static/record-actions-showcase";

export function BulkActionBarShowcase() {
  const heading = useRef<HTMLHeadingElement>(null);
  const actionTrigger = useRef<HTMLButtonElement | null>(null);
  const [records, setRecords] = useState(demoMenuRecords);
  const [selected, setSelected] = useState(demoBulkSelectedIds);
  const [confirmation, setConfirmation] = useState<{ ids: string[]; available: boolean } | null>(
    null,
  );
  const [open, setOpen] = useState(false);

  function requestChange(available: boolean, trigger: HTMLButtonElement) {
    hapticFeedback("selection");
    actionTrigger.current = trigger;
    setConfirmation({ ids: [...selected], available });
    setOpen(true);
  }

  function applyChange() {
    if (!confirmation) return;
    const { ids, available } = confirmation;
    setRecords((current) =>
      current.map((record) => (ids.includes(record.id) ? { ...record, available } : record)),
    );
    setSelected([]);
    actionTrigger.current = null;
    setOpen(false);
    toast.success(available ? "Sample items marked in stock" : "Sample items marked sold out", {
      id: "bulk-action-bar-demo",
    });
  }

  return (
    <>
      <section
        aria-labelledby="bulk-demo-items"
        className="max-w-3xl rounded-3xl bg-surface-container-low p-4 sm:p-6"
      >
        <Typography ref={heading} as="h2" id="bulk-demo-items" variant="S1" tabIndex={-1}>
          Sample menu
        </Typography>
        <div className="mt-3 border-b border-outline-variant pb-2">
          <BulkSelectionBar
            label="Select all items"
            selectedCount={selected.length}
            totalCount={records.length}
            showCount={false}
            onSelectAll={(checked) => setSelected(checked ? records.map(({ id }) => id) : [])}
          />
        </div>
        <ul className="divide-y divide-outline-variant">
          {records.map((record) => (
            <li key={record.id}>
              <label className="flex items-center gap-3 px-3 py-4">
                <Checkbox
                  aria-label={`Select ${record.name}`}
                  checked={selected.includes(record.id)}
                  onCheckedChange={(checked) => {
                    hapticFeedback("selection");
                    setSelected((current) =>
                      checked ? [...current, record.id] : current.filter((id) => id !== record.id),
                    );
                  }}
                />
                <span className="min-w-0">
                  <Typography as="span" variant="S2" className="block wrap-anywhere">
                    {record.name}
                  </Typography>
                  <Typography as="span" variant="B2" tone="muted" className="block">
                    {record.available ? "In stock" : "Sold out"}
                  </Typography>
                </span>
              </label>
            </li>
          ))}
        </ul>
      </section>
      <BulkActionBar
        selectedCount={selected.length}
        onClearSelection={() => {
          heading.current?.focus();
          setSelected([]);
        }}
      >
        <Button
          variant="text"
          size="sm"
          disabled={!records.some((record) => selected.includes(record.id) && !record.available)}
          onClick={(event) => requestChange(true, event.currentTarget)}
        >
          <Icon name="check_circle" /> Mark in stock
        </Button>
        <Button
          variant="text"
          size="sm"
          disabled={!records.some((record) => selected.includes(record.id) && record.available)}
          onClick={(event) => requestChange(false, event.currentTarget)}
        >
          <Icon name="inventory_2" /> Mark sold out
        </Button>
      </BulkActionBar>
      <ConfirmRecordAction
        open={open}
        onOpenChange={setOpen}
        title={`Mark selected sample items ${confirmation?.available ? "in stock" : "sold out"}?`}
        description="Update availability for the selected sample items."
        confirmLabel={confirmation?.available ? "Mark in stock" : "Mark sold out"}
        onConfirm={applyChange}
        finalFocus={() =>
          actionTrigger.current?.isConnected ? actionTrigger.current : heading.current
        }
      />
    </>
  );
}

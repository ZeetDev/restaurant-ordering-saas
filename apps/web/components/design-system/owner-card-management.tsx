"use client";

import { type ReactNode, useState } from "react";

import { hapticFeedback } from "@workspace/ui/behavior/haptics";
import { Avatar, AvatarFallback } from "@workspace/ui/components/m3e/avatar";
import { Badge } from "@workspace/ui/components/m3e/badge";
import { Button } from "@workspace/ui/components/m3e/button";
import { Card, CardContent, CardFooter, CardHeader } from "@workspace/ui/components/m3e/card";
import { Checkbox } from "@workspace/ui/components/m3e/checkbox";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@workspace/ui/components/m3e/dialog";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Progress } from "@workspace/ui/components/m3e/progress";
import { RecordActionsMenu } from "@workspace/ui/components/m3e/record-actions-menu";
import { toast } from "@workspace/ui/components/m3e/sonner";
import { Switch } from "@workspace/ui/components/m3e/switch";
import { Typography } from "@workspace/ui/components/m3e/typography";

import { adminStoragePreview } from "@/data/static/admin-storage";
import {
  ownerCardNotifications,
  ownerCardRecords,
  ownerCardTeam,
} from "@/data/static/owner-card-showcase";

type Panel = (typeof ownerCardTeam.availablePanels)[number];
type RecordId = (typeof ownerCardRecords)[number]["id"];
type RecordStatus = { label: string; tone: "outline" | "secondary" | "tertiary" };

function ManagementRecord({
  icon,
  kind,
  name,
  detail,
  status,
  action,
}: {
  icon: string;
  kind: string;
  name: string;
  detail: string;
  status: RecordStatus;
  action: ReactNode;
}) {
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 py-3 first:pt-0">
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3">
        <div className="grid size-10 place-items-center rounded-full bg-surface-container-high text-on-surface-variant">
          <Icon name={icon} />
        </div>
        <div className="grid min-w-0 gap-1">
          <Typography variant="Caption" tone="muted">
            {kind}
          </Typography>
          <Typography as="h5" variant="S2" className="wrap-anywhere">
            {name}
          </Typography>
          <Typography variant="B2" tone="muted" className="wrap-anywhere">
            {detail}
          </Typography>
          <Badge variant={status.tone}>{status.label}</Badge>
        </div>
      </div>
      {action}
    </li>
  );
}

function ManagementRecordsCard({ panels }: { panels: Panel[] }) {
  const [inactive, setInactive] = useState<Partial<Record<RecordId, boolean>>>({});

  return (
    <Card variant="outlined" size="lg">
      <CardHeader>
        <Typography as="h4" variant="S1">
          Management records
        </Typography>
      </CardHeader>
      <CardContent>
        <ul className="divide-y divide-outline-variant">
          {ownerCardRecords.map((record) => {
            const isInactive = Boolean(inactive[record.id]);
            const label = isInactive ? record.inactive : record.active;

            return (
              <ManagementRecord
                key={record.id}
                icon={record.icon}
                kind={record.kind}
                name={record.name}
                detail={record.detail}
                status={{ label, tone: isInactive ? "outline" : "secondary" }}
                action={
                  <RecordActionsMenu
                    label={`Actions for ${record.name}`}
                    actions={[
                      {
                        label: isInactive ? record.enable : record.disable,
                        icon: isInactive ? "visibility" : "visibility_off",
                        onSelect: () => {
                          setInactive((current) => ({
                            ...current,
                            [record.id]: !current[record.id],
                          }));
                          toast(
                            `${record.name} is now ${(isInactive ? record.active : record.inactive).toLowerCase()} in this preview.`,
                            {
                              id: `owner-card-record-${record.id}`,
                            },
                          );
                        },
                      },
                    ]}
                  />
                }
              />
            );
          })}
          <ManagementRecord
            icon="group"
            kind="Team"
            name={ownerCardTeam.name}
            detail={panels.join(", ")}
            status={{ label: ownerCardTeam.invitation, tone: "tertiary" }}
            action={
              <Button
                variant="text"
                size="icon"
                nativeButton={false}
                role="link"
                render={<a href="#owner-card-access" />}
                aria-label={`Review access for ${ownerCardTeam.name}`}
                onClick={() => hapticFeedback("selection")}
              >
                <Icon name="arrow_forward" />
              </Button>
            }
          />
        </ul>
      </CardContent>
    </Card>
  );
}

function StaffAccessCard({
  panels,
  onSave,
}: {
  panels: Panel[];
  onSave: (panels: Panel[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(panels);
  const changed = draft.length !== panels.length || panels.some((panel) => !draft.includes(panel));

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) {
          setDraft(panels);
          hapticFeedback("selection");
        }
        setOpen(next);
      }}
    >
      <Card variant="elevated" size="lg">
        <CardHeader>
          <Typography
            as="h4"
            variant="S1"
            id="owner-card-access"
            tabIndex={-1}
            className="scroll-mt-4"
          >
            Staff access
          </Typography>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <Avatar aria-hidden="true">
              <AvatarFallback>{ownerCardTeam.initials}</AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <Typography variant="S2">{ownerCardTeam.name}</Typography>
              <Typography variant="B2" tone="muted" className="wrap-anywhere">
                {ownerCardTeam.email}
              </Typography>
            </div>
          </div>
          <Badge variant="tertiary">
            <Icon name="schedule" fill={false} data-icon="inline-start" />
            {ownerCardTeam.invitation}
          </Badge>
          <div className="grid gap-2">
            <Typography variant="S3">Assigned panels</Typography>
            <ul className="flex flex-wrap gap-2">
              {panels.map((panel) => (
                <li key={panel}>
                  <Badge variant="outline">{panel}</Badge>
                </li>
              ))}
            </ul>
          </div>
        </CardContent>
        <CardFooter>
          <DialogTrigger render={<Button variant="tonal" />}>
            <Icon name="edit" />
            Edit panels
          </DialogTrigger>
        </CardFooter>
      </Card>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>Edit panel access</DialogTitle>
          <DialogDescription>Choose at least one panel for {ownerCardTeam.name}.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-1">
          {ownerCardTeam.availablePanels.map((panel, index) => {
            const id = `owner-card-panel-${index}`;
            return (
              <div key={panel} className="flex min-h-12 items-center gap-4 ps-3">
                <Checkbox
                  checked={draft.includes(panel)}
                  aria-labelledby={id}
                  onCheckedChange={(checked) => {
                    hapticFeedback("selection");
                    setDraft((current) =>
                      checked ? [...current, panel] : current.filter((entry) => entry !== panel),
                    );
                  }}
                />
                <Typography as="span" variant="B1" id={id}>
                  {panel}
                </Typography>
              </div>
            );
          })}
        </div>
        <DialogFooter>
          <DialogClose render={<Button variant="text" />}>Cancel</DialogClose>
          <Button
            disabled={!draft.length || !changed}
            onClick={() => {
              hapticFeedback("selection");
              onSave(ownerCardTeam.availablePanels.filter((panel) => draft.includes(panel)));
              toast("Sample panel access saved.", { id: "owner-card-access" });
              setOpen(false);
            }}
          >
            Save panels
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const initialNotifications = Object.fromEntries(
  ownerCardNotifications.map(({ id, enabled }) => [id, enabled]),
);

function SettingsGroupCard() {
  const [saved, setSaved] = useState(initialNotifications);
  const [draft, setDraft] = useState(initialNotifications);
  const [didSave, setDidSave] = useState(false);
  const dirty = ownerCardNotifications.some(({ id }) => draft[id] !== saved[id]);

  return (
    <Card variant="outlined" size="lg">
      <CardHeader>
        <Typography as="h4" variant="S1">
          Service notifications
        </Typography>
      </CardHeader>
      <CardContent>
        <ul className="divide-y divide-outline-variant">
          {ownerCardNotifications.map(({ id, name, detail }) => (
            <li key={id} className="flex items-center justify-between gap-3 py-2">
              <div>
                <Typography id={`owner-card-setting-${id}`} variant="S2">
                  {name}
                </Typography>
                <Typography id={`owner-card-setting-help-${id}`} variant="B2" tone="muted">
                  {detail}
                </Typography>
              </div>
              <Switch
                icons
                checked={draft[id]}
                aria-labelledby={`owner-card-setting-${id}`}
                aria-describedby={`owner-card-setting-help-${id}`}
                onCheckedChange={(checked) => {
                  hapticFeedback("selection");
                  setDraft((current) => ({ ...current, [id]: checked }));
                }}
              />
            </li>
          ))}
        </ul>
        <Typography variant="B2" tone="muted" role="status">
          {dirty
            ? "Unsaved changes"
            : didSave
              ? "Sample settings saved"
              : "Choose which teams receive alerts."}
        </Typography>
      </CardContent>
      <CardFooter className="flex-wrap">
        <Button
          disabled={!dirty}
          onClick={() => {
            hapticFeedback("selection");
            setSaved(draft);
            setDidSave(true);
          }}
        >
          Save changes
        </Button>
        <Button
          variant="text"
          disabled={!dirty}
          onClick={() => {
            hapticFeedback("selection");
            setDraft(saved);
          }}
        >
          Discard changes
        </Button>
      </CardFooter>
    </Card>
  );
}

function StorageCapacityCard() {
  const { usedGb, capacityGb, statusLabel } = adminStoragePreview;
  const free = (capacityGb - usedGb).toFixed(1);
  const usage = `${usedGb} GB of ${capacityGb} GB used`;

  return (
    <Card size="sm" variant="elevated">
      <CardHeader className="flex flex-wrap items-center justify-between gap-2">
        <Typography as="h4" variant="S1">
          Storage capacity
        </Typography>
        <Badge variant="tertiary">{statusLabel}</Badge>
      </CardHeader>
      <CardContent className="grid gap-3">
        <Typography variant="S2">{usage}</Typography>
        <Progress
          animateOnMount
          value={usedGb}
          max={capacityGb}
          aria-label="Storage used"
          aria-valuetext={usage}
        />
        <Typography variant="B2" tone="muted">
          {free} GB available
        </Typography>
      </CardContent>
    </Card>
  );
}

export function OwnerManagementCards() {
  const [panels, setPanels] = useState<Panel[]>([...ownerCardTeam.assignedPanels]);

  return (
    <div className="grid gap-4 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <div className="grid content-start gap-4">
        <ManagementRecordsCard panels={panels} />
        <StorageCapacityCard />
      </div>
      <div className="grid content-start gap-4">
        <StaffAccessCard panels={panels} onSave={setPanels} />
        <SettingsGroupCard />
      </div>
    </div>
  );
}

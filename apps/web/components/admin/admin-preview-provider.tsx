"use client";

import { createContext, type ReactNode, useContext, useEffect, useMemo, useState } from "react";

import { ActivityProvider } from "@workspace/ui/behavior/activity";
import {
  Alert as NativeM3Alert,
  AlertDescription as NativeM3AlertDescription,
} from "@workspace/ui/components/m3e/alert";
import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";

import { adminActivity } from "@/lib/admin-activity";
import { type AdminImportRow } from "@/lib/admin-setup";
import { usePreviewActivityScope, useRestaurantPreview } from "@/lib/use-restaurant-preview";

import { useDedicatedActor } from "@/components/service/dedicated-workspace-boundary";

import { type AdminSetupDrafts, type AdminSetupKind } from "@/data/static/admin-configuration";
import { type AdminMenuDraft } from "@/data/static/admin-menu";
import {
  type AdminBillingSettings,
  type AdminRecordFilters,
  adminRecordFilterSeed,
} from "@/data/static/admin-records";
import { type AdminOptionGroup } from "@/data/static/admin-setup";
import { type AdminStaffDraft } from "@/data/static/admin-staff";

export type AdminTableSession = {
  number: string;
  name: string;
  internalLabel: string;
  seats: string;
  area: string;
  enabled: boolean;
  revision: number;
};
export type AdminStaffSession = { draft: AdminStaffDraft; revision: number };

export type AdminEditorSession = {
  draft: AdminMenuDraft;
  itemRevision: number;
  draftRevision: number;
};
type AdminMenuFilters = { category: string; search: string; status: string };
type AdminEdits = {
  setupEdits: Partial<AdminSetupDrafts>;
  setSetupEdit: (kind: AdminSetupKind, value: AdminSetupDrafts[AdminSetupKind] | null) => void;
  recordFilters: Record<"orders" | "payments", AdminRecordFilters>;
  setRecordFilters: (key: "orders" | "payments", value: AdminRecordFilters) => void;
  billingEdit: { settings: AdminBillingSettings; revision: number } | null;
  setBillingEdit: (value: { settings: AdminBillingSettings; revision: number } | null) => void;
  tableEdits: Record<string, AdminTableSession>;
  setTableEdit: (key: string, value: AdminTableSession | null) => void;
  staffEdits: Record<string, AdminStaffSession>;
  setStaffEdit: (key: string, value: AdminStaffSession | null) => void;
  optionEdits: Record<
    string,
    { groups: AdminOptionGroup[]; revision: number; requiresSelection?: boolean }
  >;
  setOptionEdit: (
    id: string,
    value: { groups: AdminOptionGroup[]; revision: number; requiresSelection?: boolean } | null,
  ) => void;
  importSession: { name: string; rows: AdminImportRow[]; completed: boolean } | null;
  setImportSession: (
    value: { name: string; rows: AdminImportRow[]; completed: boolean } | null,
  ) => void;
  edits: Record<string, AdminEditorSession>;
  setEdit: (key: string, value: AdminEditorSession | null) => void;
  menuFilters: AdminMenuFilters;
  setMenuFilters: (value: AdminMenuFilters) => void;
  feedback: string;
  setFeedback: (value: string) => void;
};
const AdminEditsContext = createContext<AdminEdits | null>(null);

export function AdminPreviewProvider({ children }: { children: ReactNode }) {
  const actorId = useDedicatedActor();
  const activityPrefix = usePreviewActivityScope();
  const state = useRestaurantPreview();
  const events = useMemo(() => adminActivity(state), [state]);
  const [edits, setEdits] = useState<AdminEdits["edits"]>({});
  const [menuFilters, setMenuFilters] = useState<AdminMenuFilters>({
    category: "all",
    search: "",
    status: "all",
  });
  const [feedback, setFeedback] = useState("");
  const [setupEdits, setSetupEdits] = useState<Partial<AdminSetupDrafts>>({});
  const [recordFilters, setRecordFilters] = useState<AdminEdits["recordFilters"]>({
    orders: { ...adminRecordFilterSeed },
    payments: { ...adminRecordFilterSeed },
  });
  const [billingEdit, setBillingEdit] = useState<AdminEdits["billingEdit"]>(null);
  const [optionEdits, setOptionEdits] = useState<AdminEdits["optionEdits"]>({});
  const [importSession, setImportSession] = useState<AdminEdits["importSession"]>(null);
  const [tableEdits, setTableEdits] = useState<AdminEdits["tableEdits"]>({});
  const [staffEdits, setStaffEdits] = useState<AdminEdits["staffEdits"]>({});
  const hasEdits =
    Object.keys(setupEdits).length > 0 ||
    !!billingEdit ||
    Object.keys(tableEdits).length > 0 ||
    Object.keys(staffEdits).length > 0 ||
    Object.keys(edits).length > 0 ||
    Object.keys(optionEdits).length > 0 ||
    !!(importSession && !importSession.completed);
  useEffect(() => {
    if (!hasEdits) return;
    const protect = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener("beforeunload", protect);
    return () => window.removeEventListener("beforeunload", protect);
  }, [hasEdits]);
  return (
    <ActivityProvider
      scope={
        actorId
          ? `${activityPrefix}preview:spice-garden:main-outlet:admin:${actorId}:${state.epoch}`
          : "preview:spice-garden:main-outlet:admin:aarav-demo"
      }
      events={events}
    >
      <AdminEditsContext.Provider
        value={{
          setupEdits,
          setSetupEdit(kind, value) {
            setSetupEdits((previous) => {
              const next = { ...previous };
              if (value) Object.assign(next, { [kind]: value });
              else delete next[kind];
              return next;
            });
          },
          recordFilters,
          setRecordFilters(key, value) {
            setRecordFilters((previous) => ({ ...previous, [key]: value }));
          },
          billingEdit,
          setBillingEdit,
          tableEdits,
          staffEdits,
          setTableEdit(key, value) {
            setTableEdits((previous) => {
              const next = { ...previous };
              if (value) next[key] = value;
              else delete next[key];
              return next;
            });
          },
          setStaffEdit(key, value) {
            setStaffEdits((previous) => {
              const next = { ...previous };
              if (value) next[key] = value;
              else delete next[key];
              return next;
            });
          },
          edits,
          optionEdits,
          setOptionEdit(id, value) {
            setOptionEdits((previous) => {
              const next = { ...previous };
              if (value) next[id] = value;
              else delete next[id];
              return next;
            });
          },
          importSession,
          setImportSession,
          menuFilters,
          setMenuFilters,
          feedback,
          setFeedback,
          setEdit(key, value) {
            setEdits((previous) => {
              const next = { ...previous };
              if (value) next[key] = value;
              else delete next[key];
              return next;
            });
          },
        }}
      >
        {children}
      </AdminEditsContext.Provider>
    </ActivityProvider>
  );
}

export function useAdminEdits() {
  const value = useContext(AdminEditsContext);
  if (!value) throw new Error("Admin editor requires AdminPreviewProvider");
  return value;
}

export function AdminFeedback() {
  const { feedback, setFeedback } = useAdminEdits();
  return feedback ? (
    <div className="mb-6 flex items-start gap-2 print:hidden">
      <NativeM3Alert variant={"default"} role={"status"}>
        {<Icon name="check" className="size-5" />}
        <NativeM3AlertDescription>{feedback}</NativeM3AlertDescription>
      </NativeM3Alert>
      <Button
        aria-label="Dismiss save feedback"
        onClick={() => setFeedback("")}
        variant={"ghost"}
        size={"icon"}
      >
        <Icon name="close" aria-hidden="true" />
      </Button>
    </div>
  ) : null;
}

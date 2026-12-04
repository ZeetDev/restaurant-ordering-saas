"use client";

import { useState } from "react";
import Image from "next/image";

import {
  Alert as NativeM3Alert,
  AlertDescription as NativeM3AlertDescription,
  AlertTitle as NativeM3AlertTitle,
} from "@workspace/ui/components/m3e/alert";
import { Badge } from "@workspace/ui/components/m3e/badge";
import { Button } from "@workspace/ui/components/m3e/button";
import {
  Card as NativeM3Card,
  CardContent as NativeM3CardContent,
} from "@workspace/ui/components/m3e/card";
import { Icon } from "@workspace/ui/components/m3e/icon";

import { useRestaurantPreview } from "@/lib/use-restaurant-preview";

import { RestaurantPhoneField } from "@/components/auth/restaurant-phone-field";
import { DedicatedWorkspaceLink as Link } from "@/components/service/dedicated-workspace-link";

import { adminVisitSafeguards } from "@/data/static/admin-configuration";

import { AdminConfigurationEditor, AdminConfigurationField } from "./admin-configuration-editor";
import { AdminDevices } from "./admin-devices";
import { AdminImageUpload } from "./admin-image-upload";
import { AdminPanelHeading, AdminRule, AdminSelect, AdminValue } from "./admin-ui";

export function AdminRestaurantProfile() {
  const country = useRestaurantPreview().localOnboarding?.details?.country || "IN";
  return (
    <AdminConfigurationEditor
      kind="profile"
      title="Restaurant profile"
      description="Update the restaurant identity shown in the customer preview. Permanent table QR addresses retain their restaurant identity."
      preview={(value) => (
        <NativeM3Card variant={"outlined"}>
          <NativeM3CardContent>
            <AdminPanelHeading
              title="Profile preview"
              description="Identity shown on the customer menu after saving."
            />
            <div className="flex min-w-0 items-start gap-4">
              <span className="grid size-16 shrink-0 place-items-center rounded-full bg-primary text-xl font-bold text-primary-foreground">
                {value.logo ? (
                  <Image
                    width={64}
                    height={64}
                    unoptimized
                    src={value.logo}
                    alt="Restaurant logo"
                    className="size-16 rounded-full object-contain"
                  />
                ) : (
                  value.initials || "SG"
                )}
              </span>
              <div className="min-w-0">
                <p className="text-headline-small font-bold wrap-anywhere">
                  {value.name || "Restaurant name"}
                </p>
                <p className="mt-2 text-body-medium wrap-anywhere text-muted-foreground">
                  {value.outlet || "Outlet name"}
                </p>
              </div>
            </div>
            <dl className="mt-6 grid gap-5">
              {[
                ["Address", value.address],
                ["Email", value.email],
                ["Phone", value.phone],
                ["Currency / time zone", "INR · Asia/Kolkata"],
              ].map(([label, text]) => (
                <div key={label}>
                  <dt className="text-body-small text-muted-foreground">{label}</dt>
                  <dd className="mt-2 text-body-medium wrap-anywhere whitespace-pre-wrap">
                    {text || "Not entered"}
                  </dd>
                </div>
              ))}
            </dl>
            <NativeM3Alert variant={"info"} role={"status"}>
              <NativeM3AlertDescription>
                The logo is optional. Uploaded images are stored in the local preview; a public URL
                needs deployment.
              </NativeM3AlertDescription>
            </NativeM3Alert>
          </NativeM3CardContent>
        </NativeM3Card>
      )}
    >
      {(value, onChange, errors) => (
        <>
          <AdminConfigurationField
            name="name"
            label="Restaurant name"
            value={value.name}
            maxLength={80}
            error={errors.name}
            onChange={(name) => onChange({ ...value, name })}
          />
          <AdminConfigurationField
            name="outlet"
            label="Outlet name"
            value={value.outlet}
            maxLength={80}
            error={errors.outlet}
            onChange={(outlet) => onChange({ ...value, outlet })}
          />
          <AdminConfigurationField
            name="initials"
            label="Badge initials"
            value={value.initials}
            maxLength={3}
            error={errors.initials}
            onChange={(initials) => onChange({ ...value, initials })}
          />
          <div className="grid min-w-0 gap-5 sm:grid-cols-2">
            <AdminConfigurationField
              name="email"
              label="Contact email"
              type="email"
              value={value.email}
              maxLength={120}
              error={errors.email}
              onChange={(email) => onChange({ ...value, email })}
            />
            <RestaurantPhoneField
              id="setup-phone"
              label="Contact phone"
              country={country}
              required
              value={value.phone}
              error={errors.phone}
              onChange={(phone) => onChange({ ...value, phone })}
            />
          </div>
          <AdminConfigurationField
            name="address"
            label="Restaurant address"
            value={value.address}
            multiline
            maxLength={240}
            error={errors.address}
            onChange={(address) => onChange({ ...value, address })}
          />
          <AdminImageUpload logo onImage={(logo) => onChange({ ...value, logo })} />
          {value.logo && (
            <Button onClick={() => onChange({ ...value, logo: "" })} variant={"outline"}>
              Remove logo
            </Button>
          )}
          <AdminConfigurationField
            name="welcome"
            label="Customer welcome message"
            value={value.welcome}
            maxLength={120}
            error={errors.welcome}
            onChange={(welcome) => onChange({ ...value, welcome })}
            multiline
          />
          <NativeM3Alert variant={"default"} role={"status"}>
            <NativeM3AlertTitle>{"Fixed preview context"}</NativeM3AlertTitle>
            <NativeM3AlertDescription>
              Currency is INR and the restaurant time zone is Asia/Kolkata. This prototype supports
              one outlet.
            </NativeM3AlertDescription>
          </NativeM3Alert>
        </>
      )}
    </AdminConfigurationEditor>
  );
}

export function AdminOrderingRules() {
  return (
    <AdminConfigurationEditor
      kind="rules"
      title="Ordering & visit rules"
      description="Apply ordering controls across the shared preview. Settlement locks and Cashier visit closure remain enforced."
      preview={(value) => (
        <>
          <NativeM3Card variant={"outlined"}>
            <NativeM3CardContent>
              <AdminPanelHeading
                title="Visit flow"
                description="Current configuration; no visit is created here."
              />
              <ol className="grid list-decimal gap-5 pl-5 text-body-medium">
                <li>Floor Staff confirms and activates the table visit.</li>
                <li>
                  {value.guestCount === "ask"
                    ? "Ask for guest count within the table’s seating limit."
                    : "Use table seating as the proposed party-size default."}
                </li>
                <li>
                  {value.requireAcceptance
                    ? "Staff accepts guest orders before preparation."
                    : "Guest orders are accepted automatically in this preview."}{" "}
                  Kitchen owns preparation.
                </li>
                <li>Floor Staff picks up and serves food, then hands the final bill to Cashier.</li>
                <li>Cashier verifies settlement and closes the visit.</li>
              </ol>
              <p className="mt-6 text-body-medium wrap-anywhere whitespace-pre-wrap text-muted-foreground">
                {value.message}
              </p>
            </NativeM3CardContent>
          </NativeM3Card>
          <NativeM3Card variant={"outlined"}>
            <NativeM3CardContent>
              <AdminPanelHeading title="Required safeguards" />
              <ul className="grid gap-4">
                {adminVisitSafeguards.map((text) => (
                  <li key={text} className="flex gap-3 text-body-medium">
                    <Icon
                      name="check"
                      aria-hidden="true"
                      className="size-5 shrink-0 text-on-secondary-container"
                    />
                    {text}
                  </li>
                ))}
              </ul>
              <Button nativeButton={false} render={<Link href="/admin" />} variant={"outline"}>
                Open ordering pause control
              </Button>
            </NativeM3CardContent>
          </NativeM3Card>
        </>
      )}
    >
      {(value, onChange, errors) => (
        <>
          <NativeM3Alert variant={"default"} role={"status"}>
            <NativeM3AlertTitle>{"Staff activates each visit"}</NativeM3AlertTitle>
            <NativeM3AlertDescription>
              A printed QR identifies the table. Floor Staff opens the visit; guests then join its
              ordering flow. Scanning alone never activates a table.
            </NativeM3AlertDescription>
          </NativeM3Alert>
          <AdminSelect
            label="Guest count"
            id="setup-guestCount"
            value={value.guestCount}
            onChange={(guestCount) =>
              onChange({ ...value, guestCount: guestCount as typeof value.guestCount })
            }
            options={[
              { value: "ask", label: "Ask for guest count" },
              { value: "table-seats", label: "Default to table seating" },
            ]}
            invalid={!!errors.guestCount}
          />
          <div className="divide-y divide-border">
            <AdminRule
              label="Customer QR ordering"
              description="Allow guests to submit food orders in this preview."
              checked={value.customerOrdering}
              onChange={(customerOrdering) => onChange({ ...value, customerOrdering })}
            />
            <AdminRule
              label="Require staff acceptance"
              description="New guest orders wait for staff before Kitchen preparation."
              checked={value.requireAcceptance}
              onChange={(requireAcceptance) => onChange({ ...value, requireAcceptance })}
            />
            <AdminRule
              label="Item instructions"
              description="Allow guests to add preparation notes."
              checked={value.itemInstructions}
              onChange={(itemInstructions) => onChange({ ...value, itemInstructions })}
            />
            <AdminRule
              label="Staff-assisted ordering"
              description="Allow Floor Staff to place orders for active table visits."
              checked={value.assistedOrders}
              onChange={(assistedOrders) => onChange({ ...value, assistedOrders })}
            />
            <AdminRule
              label="Guest service requests"
              description="Include table help and service requests, separate from food orders."
              checked={value.serviceRequests}
              onChange={(serviceRequests) => onChange({ ...value, serviceRequests })}
            />
            <AdminRule
              label="Guest bill requests"
              description="Offer a request that staff reviews before settlement."
              checked={value.billRequests}
              onChange={(billRequests) => onChange({ ...value, billRequests })}
            />
          </div>
          <AdminConfigurationField
            name="message"
            label="Service help message"
            value={value.message}
            multiline
            maxLength={140}
            error={errors.message}
            onChange={(message) => onChange({ ...value, message })}
          />
          <NativeM3Alert variant={"tertiary"} role={"status"}>
            <NativeM3AlertDescription>
              Saving applies the controls to new preview actions. Existing orders and locked bills
              retain their recorded state.
            </NativeM3AlertDescription>
          </NativeM3Alert>
        </>
      )}
    </AdminConfigurationEditor>
  );
}

export function AdminNotificationsDevices() {
  const [sample, setSample] = useState("");
  const [audioMessage, setAudioMessage] = useState("");
  const [sampleKind, setSampleKind] = useState("newOrders");
  return (
    <AdminConfigurationEditor
      kind="notifications"
      title="Notifications & devices"
      description="Review alert preferences and station labels. These drafts do not connect hardware, request browser permissions or change another role’s station preferences."
      preview={(value) => (
        <>
          <NativeM3Card variant={"outlined"}>
            <NativeM3CardContent>
              <AdminPanelHeading
                title="Alert layout preview"
                description="Samples appear only after you press the test button."
              />
              <AdminSelect
                label="Sample alert"
                value={sampleKind}
                onChange={(kind) => {
                  setSampleKind(kind);
                  setSample("");
                }}
                options={[
                  { value: "newOrders", label: "Kitchen · New order" },
                  { value: "kitchenAttention", label: "Kitchen · Attention warning" },
                  { value: "counterTokens", label: "Cashier · Counter token" },
                  { value: "readyOrders", label: "Ready to serve" },
                  { value: "serviceRequests", label: "Guest service request" },
                  { value: "billHandoffs", label: "Bill handoff" },
                ]}
              />
              <Button
                onClick={() =>
                  setSample(
                    value[
                      sampleKind as
                        | "newOrders"
                        | "kitchenAttention"
                        | "counterTokens"
                        | "readyOrders"
                        | "serviceRequests"
                        | "billHandoffs"
                    ]
                      ? "Example alert: open the matching role queue to review the record. No new activity or service request was created."
                      : "This alert is disabled in this form.",
                  )
                }
                variant={"outline"}
              >
                <Icon name="notifications" aria-hidden="true" />
                Show sample alert
              </Button>
              {sample && (
                <NativeM3Alert variant={"info"} role={"status"}>
                  <NativeM3AlertTitle>{"Manually opened sample"}</NativeM3AlertTitle>
                  <NativeM3AlertDescription>{sample}</NativeM3AlertDescription>
                </NativeM3Alert>
              )}
              <p className="mt-4 text-body-medium text-muted-foreground">
                Persistent red New markers remain available independently of optional alert banners
                or sounds.
              </p>
              <p className="mt-3 text-body-medium">
                Ready reminder:{" "}
                {/^\d+$/.test(value.reminderMinutes) && Number(value.reminderMinutes) <= 30 ? (
                  <AdminValue value={Number(value.reminderMinutes)} />
                ) : (
                  "—"
                )}{" "}
                minutes
              </p>
            </NativeM3CardContent>
          </NativeM3Card>
          <AdminDevices />
          <NativeM3Card variant={"outlined"}>
            <NativeM3CardContent>
              <AdminPanelHeading
                title="Stations"
                description="Preview destinations, not connected device status."
              />
              <ul className="divide-y divide-border">
                {(
                  [
                    [value.kitchenLabel, "/kitchen"],
                    [value.floorLabel, "/floor-staff"],
                    [value.cashierLabel, "/cashier"],
                  ] as const
                ).map(([label, href]) => (
                  <li key={href} className="flex flex-wrap items-center justify-between gap-3 py-4">
                    <span className="flex min-w-0 flex-1 items-center gap-2 text-body-medium wrap-anywhere">
                      <Icon name="desktop_windows" aria-hidden="true" className="size-5 shrink-0" />
                      {label || "Station"}
                    </span>
                    <Button
                      nativeButton={false}
                      render={<Link href={href} target="_blank" rel="noopener noreferrer" />}
                      variant={"outline"}
                    >
                      Open station
                    </Button>
                  </li>
                ))}
              </ul>
              <Badge variant={"outline"}>Hardware not connected</Badge>
              <Button
                nativeButton={false}
                render={<Link href="/cashier/settings" />}
                variant={"outline"}
              >
                Receipt printer preferences
              </Button>
            </NativeM3CardContent>
          </NativeM3Card>
        </>
      )}
    >
      {(value, onChange, errors) => (
        <>
          <div className="divide-y divide-border">
            {(
              [
                ["newOrders", "Kitchen · New orders"],
                ["kitchenAttention", "Kitchen · Attention warnings"],
                ["counterTokens", "Cashier · Counter tokens"],
                ["readyOrders", "Floor · Ready to serve"],
                ["serviceRequests", "Floor · Service requests"],
                ["billHandoffs", "Cashier · Bill handoffs"],
              ] as const
            ).map(([key, label]) => (
              <AdminRule
                key={key}
                label={label}
                description="Enable this event for its station."
                checked={value[key]}
                onChange={(checked) => {
                  onChange({ ...value, [key]: checked });
                  setSample("");
                }}
              />
            ))}
            <AdminRule
              label="Sound enabled"
              description="Test a short local sound after an explicit click. Station sound plays for enabled preview events after that browser enables alerts."
              checked={value.sound}
              onChange={(sound) => {
                onChange({ ...value, sound });
                setAudioMessage("");
              }}
            />
          </div>
          <div className="grid min-w-0 gap-4 sm:grid-cols-2">
            <AdminConfigurationField
              name="volume"
              label="Sound volume · 0–100"
              type="number"
              value={value.volume}
              error={errors.volume}
              onChange={(volume) => {
                onChange({ ...value, volume });
                setAudioMessage("");
              }}
            />
            <AdminConfigurationField
              name="reminderMinutes"
              label="Ready reminder · minutes"
              type="number"
              value={value.reminderMinutes}
              error={errors.reminderMinutes}
              onChange={(reminderMinutes) => onChange({ ...value, reminderMinutes })}
            />
          </div>
          <div>
            <Button
              type="button"
              disabled={!value.sound || !/^\d+$/.test(value.volume) || Number(value.volume) > 100}
              onClick={async () => {
                try {
                  const context = new AudioContext();
                  await context.resume();
                  const oscillator = context.createOscillator();
                  const gain = context.createGain();
                  oscillator.frequency.value = 660;
                  gain.gain.value = (Number(value.volume) / 100) * 0.15;
                  oscillator.connect(gain);
                  gain.connect(context.destination);
                  oscillator.start();
                  oscillator.stop(context.currentTime + 0.15);
                  oscillator.onended = () => {
                    void context.close();
                  };
                  setAudioMessage("Local sound test played. No alert was sent.");
                } catch {
                  setAudioMessage(
                    "Sound is unavailable in this browser. Your preferences are preserved.",
                  );
                }
              }}
              variant={"outline"}
            >
              Test sound
            </Button>
            {audioMessage && (
              <p role="status" className="mt-2 text-body-medium text-muted-foreground">
                {audioMessage}
              </p>
            )}
          </div>
          <h3 className="border-t border-border pt-5 text-title-large font-bold">Station labels</h3>
          <AdminConfigurationField
            name="kitchenLabel"
            label="Kitchen station"
            value={value.kitchenLabel}
            maxLength={60}
            error={errors.kitchenLabel}
            onChange={(kitchenLabel) => onChange({ ...value, kitchenLabel })}
          />
          <AdminConfigurationField
            name="floorLabel"
            label="Floor station"
            value={value.floorLabel}
            maxLength={60}
            error={errors.floorLabel}
            onChange={(floorLabel) => onChange({ ...value, floorLabel })}
          />
          <AdminConfigurationField
            name="cashierLabel"
            label="Cashier station"
            value={value.cashierLabel}
            maxLength={60}
            error={errors.cashierLabel}
            onChange={(cashierLabel) => onChange({ ...value, cashierLabel })}
          />
        </>
      )}
    </AdminConfigurationEditor>
  );
}

import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { emptyOnboardingBusinessDetails } from "../data/static/onboarding-business-details.ts";

import {
  applyLocalWorkspaceCommand,
  localDemoIdentity,
  localLinkAvailable,
  localWorkspace,
  manageLocalStaffAccess,
  redeemLocalStaffCode,
  rememberLocalStaffPanel,
  redeemLocalLink,
  registerLocalOwner,
  signInLocalAccount,
  signOutLocalAccount,
} from "./local-demo-store.ts";
import { freshManualSetup } from "./manual-setup-preview.ts";

test("local accounts reopen their disk-backed workspace and staff invitations are scoped and single-use", async () => {
  const previousDirectory = process.cwd();
  const testDirectory = mkdtempSync(join(tmpdir(), "table-service-local-"));
  process.chdir(testDirectory);
  try {
    const password = "SampleRestaurant2026!";
    const owner = await registerLocalOwner("Demo Owner", "owner@example.test", password);
    assert.equal(owner.destination, "/onboarding");
    assert.equal(await registerLocalOwner("Duplicate", "owner@example.test", password), undefined);
    assert.equal(await signInLocalAccount("owner@example.test", "wrong"), undefined);
    const initial = localWorkspace(owner.token);
    assert.equal(initial.state.staff.find((member) => member.role === "owner").name, "Demo Owner");

    const change = randomUUID();
    const updated = applyLocalWorkspaceCommand(owner.token, initial.scope, change, {
      type: "ordering",
      paused: true,
    });
    assert.equal(updated.state.orderingPaused, true);
    assert.equal(
      applyLocalWorkspaceCommand(owner.token, initial.scope, change, {
        type: "ordering",
        paused: false,
      }).revision,
      updated.revision,
    );
    applyLocalWorkspaceCommand(owner.token, initial.scope, randomUUID(), {
      type: "localOnboardingSetup",
      setup: { ...freshManualSetup(), step: "menu" },
    });
    applyLocalWorkspaceCommand(owner.token, initial.scope, randomUUID(), {
      type: "localOnboardingDetails",
      details: {
        ...emptyOnboardingBusinessDetails,
        name: "Demo Restaurant",
        country: "IN",
        currency: "INR",
        businessType: "restaurant",
        address: "12 Market Road",
      },
    });
    const other = await registerLocalOwner("Second Owner", "second@example.test", password);
    assert.equal(localWorkspace(other.token).state.orderingPaused, false);
    assert.equal(
      applyLocalWorkspaceCommand(other.token, initial.scope, randomUUID(), { type: "reset" }),
      undefined,
    );

    signOutLocalAccount(owner.token);
    assert.equal(localDemoIdentity(owner.token), undefined);
    const reopened = await signInLocalAccount("owner@example.test", password);
    assert.equal(reopened.destination, "/onboarding?step=contact");
    assert.equal(localWorkspace(reopened.token).scope, initial.scope);
    assert.equal(localWorkspace(reopened.token).state.orderingPaused, true);
    assert.equal(localWorkspace(reopened.token).state.localOnboarding.setup.step, "menu");
    assert.equal(
      localWorkspace(reopened.token).state.localOnboarding.details.name,
      "Demo Restaurant",
    );
    assert.equal(localWorkspace(other.token).state.localOnboarding.details, undefined);

    const multiPanelStaff = {
      id: randomUUID(),
      name: "Demo Multi-panel Staff",
      email: "multi@example.test",
      panels: ["kitchen", "cashier"],
    };
    applyLocalWorkspaceCommand(reopened.token, initial.scope, randomUUID(), {
      type: "localOnboardingSetup",
      setup: {
        ...freshManualSetup(),
        team: [multiPanelStaff],
        step: "team",
        onboardingCompleted: true,
      },
      publishTeam: true,
    });
    assert.equal((await signInLocalAccount("owner@example.test", password)).destination, "/admin");
    assert.deepEqual(localWorkspace(reopened.token).state.localOnboarding.setup.team, [
      multiPanelStaff,
    ]);
    const grant = manageLocalStaffAccess(reopened.token, {
      id: multiPanelStaff.id,
      name: multiPanelStaff.name,
      panels: multiPanelStaff.panels,
      action: "issue",
      expectedRevision: 1,
    });
    const multi = await redeemLocalStaffCode(grant.username, grant.code, password);
    assert.equal(multi.destination, "/kitchen");
    assert.deepEqual(localDemoIdentity(multi.token).panels, ["kitchen", "cashier"]);
    const multiScope = localWorkspace(multi.token).scope;
    applyLocalWorkspaceCommand(multi.token, multiScope, randomUUID(), { type: "resetMenu" });
    applyLocalWorkspaceCommand(multi.token, multiScope, randomUUID(), {
      type: "cashier",
      patch: {},
    });
    assert.throws(
      () =>
        applyLocalWorkspaceCommand(multi.token, multiScope, randomUUID(), {
          type: "floorDrafts",
          patch: {},
        }),
      /unavailable/,
    );

    const staff = initial.state.staff.find((member) => member.role === "kitchen");
    const link = `demo-${randomUUID()}`;
    applyLocalWorkspaceCommand(reopened.token, initial.scope, randomUUID(), {
      type: "authLinkGenerate",
      id: staff.id,
      token: link,
      kind: "invite",
      expectedRevision: staff.revision,
      at: Date.now(),
    });
    assert.equal(localLinkAvailable(link, "invite"), true);
    const accepted = await redeemLocalLink(link, "invite", password);
    assert.equal(accepted.destination, "/kitchen");
    assert.equal(await redeemLocalLink(link, "invite", password), undefined);
    const kitchen = await signInLocalAccount(staff.contact, password);
    assert.equal(kitchen.destination, "/kitchen");
    const shared = localWorkspace(kitchen.token);
    assert.equal(shared.state.orderingPaused, true);
    assert.deepEqual(shared.state.authLinks, {});
    assert.throws(
      () =>
        applyLocalWorkspaceCommand(kitchen.token, shared.scope, randomUUID(), { type: "reset" }),
      /unavailable for your account/,
    );
    const currentStaff = localWorkspace(reopened.token).state.staff.find(
      (member) => member.id === staff.id,
    );
    const resetLink = `demo-${randomUUID()}`;
    applyLocalWorkspaceCommand(reopened.token, initial.scope, randomUUID(), {
      type: "authLinkGenerate",
      id: staff.id,
      token: resetLink,
      kind: "reset",
      expectedRevision: currentStaff.revision,
      at: Date.now(),
    });
    const newPassword = "NewSamplePassword2026!";
    assert.equal((await redeemLocalLink(resetLink, "reset", newPassword)).destination, "/kitchen");
    assert.equal(localWorkspace(kitchen.token), undefined);
    assert.equal(await signInLocalAccount(staff.contact, password), undefined);
    assert.equal((await signInLocalAccount(staff.contact, newPassword)).destination, "/kitchen");

    const disk = readFileSync(join(testDirectory, ".local-demo", "data.json"), "utf8");
    assert.ok(
      !disk.includes(password) && !disk.includes(newPassword) && !disk.includes(reopened.token),
    );
  } finally {
    process.chdir(previousDirectory);
    // Remove only the temporary directory created above for this test.
    rmSync(testDirectory, { recursive: true, force: true });
  }
});

test("managed staff use email-free usernames, single-use codes, scoped panels and owner-controlled resets", async () => {
  const previousDirectory = process.cwd();
  const directory = mkdtempSync(join(tmpdir(), "table-service-managed-staff-"));
  process.chdir(directory);
  try {
    const password = "SampleRestaurant2026!";
    const owner = await registerLocalOwner("Demo Owner", "managed-owner@example.test", password);
    const second = await registerLocalOwner("Another Owner", "other@example.test", password);
    const person = {
      id: randomUUID(),
      name: "Alex Morgan",
      panels: ["kitchen", "cashier"],
      expectedRevision: 0,
      action: "issue",
    };
    const receipt = manageLocalStaffAccess(owner.token, person);
    assert.match(receipt.username, /^alex\.morgan\.[a-f0-9]{8}$/);
    assert.ok(receipt.code && receipt.expiresAt > Date.now());
    const ownerScope = localWorkspace(owner.token).scope;
    const savedMember = () =>
      localWorkspace(owner.token).state.staff.find((entry) => entry.id === person.id);
    assert.equal(savedMember().contact, "");
    assert.equal(savedMember().accessReady, false);
    const diskPath = join(directory, ".local-demo", "data.json");
    assert.ok(!readFileSync(diskPath, "utf8").includes(receipt.code.replace(/-/g, "")));
    assert.ok(!readFileSync(diskPath, "utf8").includes(receipt.code));
    assert.equal(await signInLocalAccount(receipt.username, password), undefined);
    assert.equal(
      await redeemLocalStaffCode(receipt.username, "00000-00000-00000-00000", password),
      undefined,
    );
    const results = await Promise.all([
      redeemLocalStaffCode(receipt.username, receipt.code, password),
      redeemLocalStaffCode(receipt.username, receipt.code, password),
    ]);
    assert.equal(results.filter(Boolean).length, 1);
    const staff = results.find(Boolean);
    assert.equal(staff.destination, "/kitchen");
    assert.deepEqual(localDemoIdentity(staff.token).panels, ["kitchen", "cashier"]);
    assert.equal(await redeemLocalStaffCode(receipt.username, receipt.code, password), undefined);
    assert.throws(() => manageLocalStaffAccess(staff.token, person), /Only the restaurant owner/);
    assert.equal(
      localWorkspace(second.token).state.staff.some((entry) => entry.id === person.id),
      false,
    );
    const scope = localWorkspace(staff.token).scope;
    applyLocalWorkspaceCommand(staff.token, scope, randomUUID(), { type: "cashier", patch: {} });
    assert.throws(
      () =>
        applyLocalWorkspaceCommand(staff.token, scope, randomUUID(), {
          type: "floorDrafts",
          patch: {},
        }),
      /unavailable/,
    );
    rememberLocalStaffPanel(staff.token, "cashier");
    assert.equal(
      (await signInLocalAccount(receipt.username.toUpperCase(), password)).destination,
      "/cashier",
    );
    rememberLocalStaffPanel(staff.token, "manager");
    assert.equal((await signInLocalAccount(receipt.username, password)).destination, "/cashier");

    const reset = manageLocalStaffAccess(owner.token, {
      ...person,
      expectedRevision: savedMember().revision,
    });
    assert.equal(localDemoIdentity(staff.token), undefined);
    assert.equal(await signInLocalAccount(receipt.username, password), undefined);
    const replacement = manageLocalStaffAccess(owner.token, {
      ...person,
      expectedRevision: savedMember().revision,
    });
    assert.equal(await redeemLocalStaffCode(reset.username, reset.code, password), undefined);
    const newPassword = "NewRestaurantPassword2026!";
    const reopened = await redeemLocalStaffCode(
      replacement.username,
      replacement.code,
      newPassword,
    );
    assert.ok(reopened);
    assert.equal(await signInLocalAccount(receipt.username, password), undefined);
    assert.ok(await signInLocalAccount(receipt.username, newPassword));
    const latest = savedMember();
    applyLocalWorkspaceCommand(owner.token, ownerScope, randomUUID(), {
      type: "adminStaffSave",
      draft: { ...latest, active: false },
      expectedRevision: latest.revision,
    });
    assert.equal(localDemoIdentity(reopened.token), undefined);
    assert.equal(await signInLocalAccount(receipt.username, newPassword), undefined);

    const pending = manageLocalStaffAccess(owner.token, { ...person, id: randomUUID() });
    const data = JSON.parse(readFileSync(diskPath, "utf8"));
    const grant = Object.values(data.staffCodes).find((entry) =>
      data.workspaces[entry.workspaceId].state.staff.some(
        (member) => member.id === entry.staffId && member.username === pending.username,
      ),
    );
    grant.expiresAt = Date.now() - 1;
    writeFileSync(diskPath, JSON.stringify(data));
    assert.equal(await redeemLocalStaffCode(pending.username, pending.code, password), undefined);
    const limited = manageLocalStaffAccess(owner.token, { ...person, id: randomUUID() });
    for (let count = 0; count < 10; count++)
      assert.equal(
        await redeemLocalStaffCode(limited.username, "00000-00000-00000-00000", password),
        undefined,
      );
    assert.equal(await redeemLocalStaffCode(limited.username, limited.code, password), undefined);

    const removedId = randomUUID();
    const setup = {
      ...freshManualSetup(),
      team: [{ id: removedId, name: "Removed Person", email: "", panels: ["floor"] }],
    };
    applyLocalWorkspaceCommand(owner.token, ownerScope, randomUUID(), {
      type: "localOnboardingSetup",
      setup,
    });
    const removed = manageLocalStaffAccess(owner.token, {
      ...person,
      id: removedId,
      panels: ["floor"],
    });
    applyLocalWorkspaceCommand(owner.token, ownerScope, randomUUID(), {
      type: "localOnboardingSetup",
      setup: { ...setup, team: [] },
    });
    assert.equal(await redeemLocalStaffCode(removed.username, removed.code, password), undefined);
    assert.ok(!readFileSync(diskPath, "utf8").includes(newPassword));
  } finally {
    process.chdir(previousDirectory);
    rmSync(directory, { recursive: true, force: true });
  }
});

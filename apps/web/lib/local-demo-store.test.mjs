import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { emptyOnboardingBusinessDetails } from "../data/static/onboarding-business-details.ts";

import {
  applyLocalWorkspaceCommand,
  localDemoIdentity,
  localLinkAvailable,
  localWorkspace,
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
    const grantLink = `demo-${randomUUID()}`;
    applyLocalWorkspaceCommand(reopened.token, initial.scope, randomUUID(), {
      type: "authLinkGenerate",
      id: multiPanelStaff.id,
      token: grantLink,
      kind: "invite",
      expectedRevision: 1,
      at: Date.now(),
    });
    const multi = await redeemLocalLink(grantLink, "invite", password);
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

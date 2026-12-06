import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { emptyOnboardingBusinessDetails } from "../data/static/onboarding-business-details.ts";
import { reviewedBranding, testLogo } from "../data/static/onboarding-test-fixtures.mjs";

import {
  applyLocalWorkspaceCommand,
  activateLocalStaff,
  changeLocalAccountPassword,
  createLocalStaffAccess,
  localDemoIdentity,
  localLinkAvailable,
  localStaffCredentials,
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
    const completeSetup = {
      type: "localOnboardingSetup",
      setup: {
        ...freshManualSetup(),
        team: [multiPanelStaff],
        step: "team",
        onboardingCompleted: true,
      },
      publishTeam: true,
    };
    assert.throws(
      () => applyLocalWorkspaceCommand(reopened.token, initial.scope, randomUUID(), completeSetup),
      /Upload both logos/,
    );
    const details = localWorkspace(reopened.token).state.localOnboarding.details;
    const legacy = applyLocalWorkspaceCommand(reopened.token, initial.scope, randomUUID(), {
      type: "localOnboardingDetails",
      details: {
        ...details,
        branding: { logoType: "icon", logo: testLogo, color: "#00796B", reviewed: true },
      },
    });
    assert.deepEqual(legacy.state.localOnboarding.details.branding, {
      ...reviewedBranding,
      fullLogo: null,
      reviewed: false,
    });
    applyLocalWorkspaceCommand(reopened.token, initial.scope, randomUUID(), {
      type: "localOnboardingDetails",
      details: { ...details, branding: reviewedBranding },
    });
    applyLocalWorkspaceCommand(reopened.token, initial.scope, randomUUID(), completeSetup);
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

test("generated passwords support manual sharing and email activation without storing plaintext credentials", async (t) => {
  const previousDirectory = process.cwd();
  const directory = mkdtempSync(join(tmpdir(), "table-service-email-staff-"));
  const savedEnv = {
    key: process.env.RESEND_API_KEY,
    from: process.env.STAFF_EMAIL_FROM,
    url: process.env.NEXT_PUBLIC_APP_URL,
  };
  process.chdir(directory);
  const sent = [];
  const fetchMock = t.mock.method(globalThis, "fetch", async (url, request) => {
    assert.equal(url, "https://api.resend.com/emails");
    sent.push({ body: JSON.parse(request.body), headers: request.headers });
    return Response.json({ id: randomUUID() });
  });
  try {
    delete process.env.RESEND_API_KEY;
    delete process.env.STAFF_EMAIL_FROM;
    process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";
    const ownerPassword = "ExampleOwnerPassword2026!";
    const owner = await registerLocalOwner(
      "Email Demo Owner",
      "mail-owner@example.test",
      ownerPassword,
    );
    const person = {
      id: randomUUID(),
      name: "Alex Morgan",
      panels: ["kitchen", "cashier"],
      expectedRevision: 0,
      action: "issue",
      email: "",
    };
    const manual = await createLocalStaffAccess(owner.token, person);
    assert.equal(manual.delivery, "manual");
    assert.equal(localStaffCredentials(owner.token, person.id).password, manual.password);
    assert.ok(manual.password.length >= 20);
    assert.equal(sent.length, 0);
    assert.equal(localDemoIdentity(owner.token).role, "owner");
    const staff = await signInLocalAccount(manual.username, manual.password);
    assert.equal(staff.destination, "/kitchen");
    assert.deepEqual(localDemoIdentity(staff.token).panels, ["kitchen", "cashier"]);
    const member = () =>
      localWorkspace(owner.token).state.staff.find((entry) => entry.id === person.id);
    const diskPath = join(directory, ".local-demo", "data.json");
    assert.ok(!readFileSync(diskPath, "utf8").includes(manual.password));
    await assert.rejects(
      createLocalStaffAccess(owner.token, {
        ...person,
        email: "alex@example.test",
        expectedRevision: member().revision,
      }),
      /RESEND_API_KEY/,
    );
    assert.ok(localDemoIdentity(staff.token));
    await assert.rejects(
      createLocalStaffAccess(staff.token, {
        ...person,
        expectedRevision: member().revision,
      }),
      /Only the restaurant owner/,
    );
    await assert.rejects(createLocalStaffAccess(owner.token, person), /changed/);
    process.env.RESEND_API_KEY = "re_synthetic_test_key";
    process.env.STAFF_EMAIL_FROM = "Table Service <team@example.test>";
    const email = await createLocalStaffAccess(owner.token, {
      ...person,
      email: "alex@example.test",
      expectedRevision: member().revision,
    });
    assert.equal(email.delivery, "email");
    assert.equal(email.password, undefined);
    assert.equal(email.code, undefined);
    assert.equal(sent[0].headers.Authorization, "Bearer re_synthetic_test_key");
    assert.equal(sent[0].body.to[0], "alex@example.test");
    assert.ok(sent[0].body.html.includes("Activate staff account"));
    assert.ok(sent[0].body.text.includes("Kitchen, Cashier"));
    assert.equal(localDemoIdentity(staff.token), undefined);
    const activationUrl = sent[0].body.text.match(/Activate your account: (\S+)/)[1];
    const activationToken = new URLSearchParams(new URL(activationUrl).hash.slice(1)).get("token");
    assert.ok(activationToken.length === 64);
    assert.ok(!readFileSync(diskPath, "utf8").includes(activationToken));
    assert.equal(member().accessReady, false);
    assert.equal(localStaffCredentials(owner.token, person.id), undefined);
    // Opening/reading the email never activates. Only this explicit command can consume it.
    const results = await Promise.all([
      activateLocalStaff(activationToken),
      activateLocalStaff(activationToken),
    ]);
    assert.equal(results.filter(Boolean).length, 1);
    const activated = results.find(Boolean);
    assert.equal(activated.username, manual.username);
    assert.ok(activated.password && activated.token);
    assert.equal(await activateLocalStaff(activationToken), undefined);
    assert.equal(await signInLocalAccount(manual.username, manual.password), undefined);
    assert.ok(await signInLocalAccount(activated.username, activated.password));
    assert.ok(!readFileSync(diskPath, "utf8").includes(activated.password));
    assert.equal(localStaffCredentials(owner.token, person.id).password, activated.password);
    const beforePasswordChange = localWorkspace(owner.token).revision;
    const passwordRevision = member().passwordRevision;
    const chosenPassword = "MyOwnRestaurantPassword2026!";
    assert.equal(
      await changeLocalAccountPassword(activated.token, "wrong", chosenPassword),
      undefined,
    );
    const changedSession = await changeLocalAccountPassword(
      activated.token,
      activated.password,
      chosenPassword,
    );
    assert.ok(changedSession);
    assert.equal(localDemoIdentity(activated.token), undefined);
    assert.ok(localDemoIdentity(changedSession));
    assert.equal(await signInLocalAccount(activated.username, activated.password), undefined);
    assert.ok(await signInLocalAccount(activated.username, chosenPassword));
    assert.equal(localStaffCredentials(owner.token, person.id).password, chosenPassword);
    assert.equal(member().passwordRevision, passwordRevision + 1);
    assert.ok(localWorkspace(owner.token).revision > beforePasswordChange);
    assert.ok(!readFileSync(diskPath, "utf8").includes(chosenPassword));

    fetchMock.mock.mockImplementation(async (_url, request) => {
      sent.push({ body: JSON.parse(request.body), headers: request.headers });
      return Response.json({ message: "provider unavailable" }, { status: 503 });
    });
    const sendStart = sent.length;
    await assert.rejects(
      createLocalStaffAccess(owner.token, {
        ...person,
        email: "alex@example.test",
        expectedRevision: member().revision,
      }),
      /could not be confirmed/,
    );
    assert.equal(member().activationDelivery, "failed");
    assert.equal(sent.length - sendStart, 2);
    assert.deepEqual(sent[sendStart], sent[sendStart + 1]);
    const failedToken = new URLSearchParams(
      new URL(sent[sendStart].body.text.match(/Activate your account: (\S+)/)[1]).hash.slice(1),
    ).get("token");
    const fallback = await createLocalStaffAccess(owner.token, {
      ...person,
      email: "alex@example.test",
      action: "issue-manual",
      expectedRevision: member().revision,
    });
    assert.ok(fallback.password);
    assert.equal(await activateLocalStaff(failedToken), undefined);
    assert.ok(await signInLocalAccount(fallback.username, fallback.password));
    assert.equal(member().accessEmail, "alex@example.test");
    assert.ok(!readFileSync(diskPath, "utf8").includes(fallback.password));

    fetchMock.mock.mockImplementation(async (_url, request) => {
      sent.push({ body: JSON.parse(request.body), headers: request.headers });
      return Response.json({ id: randomUUID() });
    });
    await createLocalStaffAccess(owner.token, {
      ...person,
      email: "alex@example.test",
      expectedRevision: member().revision,
    });
    const lastToken = new URLSearchParams(
      new URL(sent.at(-1).body.text.match(/Activate your account: (\S+)/)[1]).hash.slice(1),
    ).get("token");
    await createLocalStaffAccess(owner.token, {
      ...person,
      action: "revoke",
      expectedRevision: member().revision,
    });
    assert.equal(await activateLocalStaff(lastToken), undefined);
    const other = await registerLocalOwner("Independent Owner", "alex@example.test", ownerPassword);
    assert.ok(other);
    assert.equal(localDemoIdentity(other.token).role, "owner");
  } finally {
    for (const [key, value] of [
      ["RESEND_API_KEY", savedEnv.key],
      ["STAFF_EMAIL_FROM", savedEnv.from],
      ["NEXT_PUBLIC_APP_URL", savedEnv.url],
    ]) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    process.chdir(previousDirectory);
    rmSync(directory, { recursive: true, force: true });
  }
});

test("only the workspace owner can retrieve current encrypted staff passwords", async () => {
  const previousDirectory = process.cwd();
  const directory = mkdtempSync(join(tmpdir(), "table-service-owner-credentials-"));
  process.chdir(directory);
  try {
    const ownerPassword = "SampleOwnerPassword2026!";
    const owner = await registerLocalOwner("Owner", "vault-owner@example.test", ownerPassword);
    const other = await registerLocalOwner(
      "Other Owner",
      "other-vault@example.test",
      ownerPassword,
    );
    const person = {
      id: randomUUID(),
      name: "Multi Panel Staff",
      panels: ["manager", "kitchen", "floor", "cashier"],
      expectedRevision: 0,
      action: "issue-manual",
    };
    const created = await createLocalStaffAccess(owner.token, person);
    const staff = await signInLocalAccount(created.username, created.password);
    assert.equal(localStaffCredentials(owner.token, person.id).password, created.password);
    assert.throws(() => localStaffCredentials(staff.token, person.id), /Only the restaurant owner/);
    assert.throws(() => localStaffCredentials(undefined, person.id), /Only the restaurant owner/);
    assert.equal(localStaffCredentials(other.token, person.id), undefined);
    assert.equal(
      localStaffCredentials(owner.token, localDemoIdentity(owner.token).staffId),
      undefined,
    );

    const diskPath = join(directory, ".local-demo", "data.json");
    const keyPath = join(directory, ".local-demo", "staff-credentials.key");
    const diskText = readFileSync(diskPath, "utf8");
    const disk = JSON.parse(diskText);
    const account = disk.accounts.find((entry) => entry.username === created.username);
    const originalRecord = structuredClone(account.ownerCredential);
    assert.equal(readFileSync(keyPath).length, 32);
    assert.ok(account.ownerCredential.ciphertext);
    assert.ok(!diskText.includes(created.password));
    assert.ok(!JSON.stringify(localWorkspace(owner.token)).includes("ownerCredential"));
    assert.ok(!JSON.stringify(localWorkspace(staff.token)).includes(created.password));
    assert.equal(
      disk.accounts.find((entry) => entry.email === "vault-owner@example.test").ownerCredential,
      undefined,
    );
    localStaffCredentials(owner.token, person.id);
    assert.equal(readFileSync(diskPath, "utf8"), diskText, "reads do not modify the workspace");

    // A record from another account/current password cannot be substituted.
    const second = await createLocalStaffAccess(owner.token, {
      ...person,
      id: randomUUID(),
      name: "Second Staff",
    });
    const current = JSON.parse(readFileSync(diskPath, "utf8"));
    const first = current.accounts.find((entry) => entry.username === created.username);
    first.ownerCredential = current.accounts.find(
      (entry) => entry.username === second.username,
    ).ownerCredential;
    writeFileSync(diskPath, JSON.stringify(current));
    assert.equal(localStaffCredentials(owner.token, person.id).password, null);
    first.ownerCredential = { ...originalRecord, tag: Buffer.alloc(16).toString("base64url") };
    writeFileSync(diskPath, JSON.stringify(current));
    assert.equal(localStaffCredentials(owner.token, person.id).password, null);
    delete first.ownerCredential;
    writeFileSync(diskPath, JSON.stringify(current));
    assert.equal(
      localStaffCredentials(owner.token, person.id).password,
      null,
      "legacy hashes remain sign-in compatible",
    );
    assert.ok(await signInLocalAccount(created.username, created.password));

    // A password change creates the missing record and invalidates old views/sessions.
    const chosen = "StaffChosenPassword2026!";
    const changed = await changeLocalAccountPassword(staff.token, created.password, chosen);
    assert.ok(changed);
    assert.equal(localStaffCredentials(owner.token, person.id).password, chosen);
    assert.equal(localDemoIdentity(staff.token), undefined);
    assert.ok(!readFileSync(diskPath, "utf8").includes(chosen));
    renameSync(keyPath, keyPath + ".saved");
    assert.equal(localStaffCredentials(owner.token, person.id).password, null);
    assert.ok(
      await signInLocalAccount(created.username, chosen),
      "sign-in still uses its independent hash",
    );
    renameSync(keyPath + ".saved", keyPath);
    assert.equal(localStaffCredentials(owner.token, person.id).password, chosen);

    const member = localWorkspace(owner.token).state.staff.find((entry) => entry.id === person.id);
    const reset = await createLocalStaffAccess(owner.token, {
      ...person,
      expectedRevision: member.revision,
    });
    assert.notEqual(reset.password, chosen);
    assert.equal(localStaffCredentials(owner.token, person.id).password, reset.password);
    assert.equal(await signInLocalAccount(created.username, chosen), undefined);
    const latest = localWorkspace(owner.token).state.staff.find((entry) => entry.id === person.id);
    applyLocalWorkspaceCommand(owner.token, localWorkspace(owner.token).scope, randomUUID(), {
      type: "adminStaffSave",
      draft: { ...latest, active: false },
      expectedRevision: latest.revision,
    });
    assert.equal(localStaffCredentials(owner.token, person.id), undefined);
  } finally {
    process.chdir(previousDirectory);
    rmSync(directory, { recursive: true, force: true });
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

import assert from "node:assert/strict";
import test from "node:test";

import { adminStaffSeed } from "../data/static/admin-staff.ts";

import {
  canOpenRolePanel,
  canSwitchRolePanels,
  defaultResponsibilities,
  serviceAccess,
  serviceWorkspaceDestination,
} from "./service-workspace.ts";

test("panel switching belongs exclusively to the active, set-up Owner account", () => {
  const panels = ["manage", "kitchen", "floor", "cashier"];
  for (const member of adminStaffSeed) {
    assert.equal(
      canSwitchRolePanels(member),
      member.active && member.role === "owner" && member.accessReady !== false,
    );
    for (const panel of panels)
      assert.equal(
        canOpenRolePanel(member, panel),
        member.active &&
          member.accessReady !== false &&
          (member.role === "owner" ||
            (panel === "manage" ? member.role === "manager" : member.role === panel)),
      );
  }
  for (const member of [
    null,
    undefined,
    { role: "owner", active: false },
    { role: "owner", active: true, accessReady: false },
  ]) {
    assert.equal(canSwitchRolePanels(member), false);
    for (const panel of panels) assert.equal(canOpenRolePanel(member, panel), false);
  }
  const floor = { role: "floor", active: true, responsibilities: ["floor", "cashier", "kitchen"] };
  assert.equal(canSwitchRolePanels(floor), false);
  assert.equal(canOpenRolePanel(floor, "floor"), true);
  for (const panel of ["manage", "kitchen", "cashier"])
    assert.equal(canOpenRolePanel(floor, panel), false);
});

test("workspace destinations retain the chosen person and each dedicated role home", () => {
  const homes = {
    owner: "/admin",
    manager: "/admin",
    floor: "/floor-staff",
    kitchen: "/kitchen",
    cashier: "/cashier",
  };
  for (const role of Object.keys(homes)) {
    const member = { id: "person/a?b=c", role };
    assert.equal(serviceWorkspaceDestination(member), `${homes[role]}?staff=person%2Fa%3Fb%3Dc`);
  }
});

test("service access follows assigned responsibilities for separate role panels", () => {
  const floor = adminStaffSeed.find((member) => member.role === "floor" && member.active);
  assert.deepEqual(defaultResponsibilities("owner"), ["kitchen", "floor", "cashier"]);
  assert.deepEqual(defaultResponsibilities("manager"), ["floor", "cashier"]);
  assert.deepEqual(defaultResponsibilities("kitchen"), ["kitchen"]);
  assert.deepEqual(defaultResponsibilities("floor"), ["floor"]);
  assert.deepEqual(defaultResponsibilities("cashier"), ["cashier"]);
  const access = serviceAccess(floor);
  assert.equal(access.floor, true);
  assert.equal(access.cashier, false);
  assert.equal(access.kitchen, false);
  assert.equal(access.manage, false);
  assert.equal(access.canUseService, true);
  const sharedDuties = serviceAccess({ ...floor, responsibilities: ["floor", "cashier"] });
  assert.equal(sharedDuties.floor, true);
  assert.equal(sharedDuties.cashier, true);
  assert.equal(sharedDuties.kitchen, false);
  assert.equal(sharedDuties.manage, false);
});

test("inactive, unfinished and absent accounts cannot gain service access", () => {
  const owner = adminStaffSeed.find((member) => member.role === "owner");
  assert.deepEqual(serviceAccess({ ...owner, responsibilities: [] }).responsibilities, [
    "kitchen",
    "floor",
    "cashier",
  ]);
  for (const member of [
    null,
    undefined,
    { ...owner, active: false },
    { ...owner, accessReady: false },
  ]) {
    const access = serviceAccess(member);
    assert.deepEqual(access.responsibilities, []);
    assert.equal(access.canUseService, false);
    assert.equal(access.manage, false);
    assert.equal(access.cashier || access.kitchen || access.floor, false);
  }
});

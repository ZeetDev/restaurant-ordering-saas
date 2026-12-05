import assert from "node:assert/strict";
import { AsyncLocalStorage } from "node:async_hooks";
import { registerHooks } from "node:module";
import test from "node:test";

process.env.NEXT_PUBLIC_APP_MODE = "live";
process.env.AUTH_PROVIDER = "nest";
process.env.NEXT_PUBLIC_APP_URL = "https://web.example.test";
process.env.NEST_AUTH_API_URL = "https://api.example.test";

const requestScope = new AsyncLocalStorage();
const hook = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "next/headers")
      return {
        url: "data:text/javascript,export const cookies=globalThis.testAuthCookies;export const headers=globalThis.testAuthHeaders",
        shortCircuit: true,
      };
    return nextResolve(specifier, context);
  },
});
globalThis.testAuthCookies = async () => requestScope.getStore().cookies;
globalThis.testAuthHeaders = async () => new Headers({ Origin: requestScope.getStore().origin });
const { nestAuthAction } = await import("./auth/nest-actions.ts");
const { lookupNestSession, endNestSession, nestCookieName } =
  await import("./auth/nest-session.ts");
const { getNestBusinessContext, getNestSetupSnapshot, nestPostSignInPath } =
  await import("./live/nest-workspace.ts");
hook.deregister();

const appUrl = process.env.NEXT_PUBLIC_APP_URL;
const user = {
  id: "68288e99-54a0-4721-b788-6705f19118de",
  name: "Test Owner",
  email: "owner@example.test",
  emailVerified: true,
  status: "ACTIVE",
};
const token = (char) => char.repeat(43);
const refresh = (value) => ({
  "Set-Cookie":
    "refresh_token=" + value + "; Max-Age=3600; Path=/auth; HttpOnly; Secure; SameSite=Lax",
});
const sessionResponse = (accessToken, refreshToken) =>
  Response.json({ accessToken, user, expiresIn: 900 }, { headers: refresh(refreshToken) });

function browser() {
  const jar = new Map();
  return {
    jar,
    run(action, origin = appUrl, delayWrites = false) {
      const incoming = new Map(jar);
      const writes = [];
      const cookies = {
        get: (name) => incoming.get(name),
        set(name, value, options) {
          assert.equal(options.httpOnly, true);
          assert.equal(options.secure, true);
          assert.equal(options.path, "/");
          const write = () => (options.maxAge === 0 ? jar.delete(name) : jar.set(name, { value }));
          if (delayWrites) writes.push(write);
          else write();
        },
      };
      return requestScope.run({ cookies, origin }, async () => {
        const result = await action();
        for (const write of writes) write();
        return result;
      });
    },
  };
}

function upstream(mock, context) {
  const original = globalThis.fetch;
  const calls = [];
  context.after(() => {
    globalThis.fetch = original;
  });
  globalThis.fetch = async (url, options) => {
    const request = new Request(url, options);
    assert.equal(new URL(request.url).origin, process.env.NEST_AUTH_API_URL);
    assert.equal(request.headers.get("origin"), appUrl);
    assert.equal(request.redirect, "manual");
    assert.equal(request.cache, "no-store");
    calls.push(new URL(request.url).pathname);
    return mock(request, calls.at(-1));
  };
  return calls;
}

test("registration, resend and verification use the documented bodies without signing in", async (context) => {
  const web = browser();
  const calls = upstream(async (request, path) => {
    const body = await request.json();
    if (path === "/auth/register") {
      assert.deepEqual(body, { name: user.name, email: user.email, password: "TestPassword77" });
      return Response.json({ ...user, emailVerified: false }, { status: 201 });
    }
    if (path === "/auth/resend-verification") {
      assert.deepEqual(body, { email: user.email });
      return new Response(null, { status: 202 });
    }
    assert.deepEqual(body, { token: token("e") });
    return new Response(null, { status: 204 });
  }, context);

  assert.equal(
    (
      await web.run(() =>
        nestAuthAction({}, "register", {
          name: user.name,
          email: user.email,
          password: "TestPassword77",
        }),
      )
    ).success,
    true,
  );
  assert.equal(
    (await web.run(() => nestAuthAction({}, "resend-verification", { email: user.email }))).success,
    true,
  );
  web.jar.set(nestCookieName("verify"), { value: token("e") });
  assert.equal((await web.run(() => nestAuthAction({}, "verify-email"))).success, true);
  assert.equal((await web.run(() => nestAuthAction({}, "verify-email"))).success, undefined);
  assert.equal(web.jar.size, 0);
  assert.equal(calls.length, 3);
});

test("expired verification and reset links require recovery and a valid reset uses the API token", async (context) => {
  const web = browser();
  web.jar.set(nestCookieName("verify"), { value: token("v") });
  web.jar.set(nestCookieName("reset"), { value: token("p") });
  let expired = true;
  upstream(async (request, path) => {
    const body = await request.json();
    if (path === "/auth/verify-email") {
      assert.deepEqual(body, { token: token("v") });
      return new Response(null, { status: 400 });
    }
    assert.equal(path, "/auth/reset-password");
    assert.deepEqual(body, { token: token("p"), password: "Replacement123" });
    return new Response(null, { status: expired ? 400 : 204 });
  }, context);
  const reset = () => nestAuthAction({}, "reset-password", { password: "Replacement123" });
  assert.match(
    (await web.run(() => nestAuthAction({}, "verify-email"))).message,
    /invalid or expired/,
  );
  assert.match((await web.run(reset)).message, /invalid or expired/);
  expired = false;
  assert.equal((await web.run(reset)).success, true);
  assert.equal(web.jar.has(nestCookieName("reset")), false);
});

test("login requires valid credentials, refresh cookie and matching verified /me identity", async (context) => {
  const web = browser();
  let loginMode = "invalid";
  const calls = upstream((request, path) => {
    if (path === "/auth/me") {
      assert.equal(request.headers.get("authorization"), "Bearer access.good.token");
      return Response.json(user);
    }
    if (loginMode === "invalid") return new Response(null, { status: 401 });
    if (loginMode === "unverified")
      return Response.json({ message: { message: "Email not verified" } }, { status: 403 });
    if (loginMode === "missing-cookie")
      return Response.json({ user, accessToken: "access.good.token", expiresIn: 900 });
    return sessionResponse("access.good.token", token("r"));
  }, context);
  const login = () => nestAuthAction({}, "login", { email: user.email, password: "SomePassword" });
  assert.match((await web.run(login)).message, /Check your email and password/);
  loginMode = "unverified";
  assert.match((await web.run(login)).message, /Verify your email/);
  loginMode = "missing-cookie";
  assert.equal((await web.run(login)).success, undefined);
  assert.equal((await web.run(login, "https://foreign.example")).success, undefined);
  assert.equal(calls.length, 3);
  assert.equal(web.jar.size, 0);
  loginMode = "valid";
  assert.equal((await web.run(login)).destination, "/workspace");
  assert.equal((await web.run(lookupNestSession)).id, user.id);
});

test("post-login routing starts setup, resumes a draft or opens a completed workspace", async (context) => {
  const web = browser();
  const business = { id: user.id, name: "Test Restaurant", status: "ACTIVE" };
  const setup = {
    businessId: business.id,
    currentStep: "TABLES",
    revision: 4,
    status: "DRAFT",
    completedAt: null,
    draft: {},
    profile: {
      name: business.name,
      outletName: null,
      country: "IN",
      currency: "INR",
      businessType: "restaurant",
      ownerName: user.name,
      email: user.email,
      phone: null,
      address: null,
    },
  };
  let state = "new";
  const calls = upstream((request, path) => {
    if (path === "/auth/login") return sessionResponse("access.good.token", token("r"));
    assert.equal(request.headers.get("authorization"), "Bearer access.good.token");
    if (path === "/auth/me") return Response.json(user);
    if (path === "/business-onboarding/current")
      return Response.json({ setup: state === "draft" ? setup : null });
    if (path === "/businesses") return Response.json(state === "new" ? [] : [business]);
    if (path === "/businesses/" + business.id + "/tables")
      return Response.json([{ id: user.id, number: 1, seats: 4 }]);
    if (path === "/businesses/" + business.id + "/menu/categories") return Response.json([]);
    if (path === "/businesses/" + business.id + "/menu/catalog")
      return Response.json({ rows: [], total: 0 });
    assert.equal(path, "/businesses/" + business.id + "/onboarding");
    return Response.json({ ...setup, status: "COMPLETED", completedAt: "2026-12-05T00:00:00Z" });
  }, context);

  assert.equal(await web.run(getNestBusinessContext), null);
  assert.equal(calls.length, 0);
  await web.run(() => nestAuthAction({}, "login", { email: user.email, password: "SomePassword" }));
  assert.equal(nestPostSignInPath(await web.run(getNestBusinessContext)), "/onboarding");
  state = "draft";
  const draft = await web.run(getNestBusinessContext);
  assert.equal(draft.setup.currentStep, "TABLES");
  assert.equal(nestPostSignInPath(draft), "/onboarding");
  const snapshot = await getNestSetupSnapshot(draft);
  assert.equal(snapshot.step, "tables");
  assert.equal(snapshot.tables[0].seats, 4);
  state = "completed";
  assert.equal(nestPostSignInPath(await web.run(getNestBusinessContext)), "/admin");
});

test("concurrent expired lookups coalesce rotation and a late refresh cannot restore logout", async (context) => {
  const web = browser();
  let expired = false;
  let refreshCount = 0;
  const gate = Promise.withResolvers();
  const entered = Promise.withResolvers();
  upstream(async (request, path) => {
    if (path === "/auth/login") return sessionResponse("access.old.token", token("r"));
    if (path === "/auth/me")
      return expired && request.headers.get("authorization") === "Bearer access.old.token"
        ? new Response(null, { status: 401 })
        : Response.json(user);
    assert.equal(request.headers.get("cookie"), "refresh_token=" + token("r"));
    if (path === "/auth/logout") return new Response(null, { status: 204 });
    refreshCount++;
    entered.resolve();
    await gate.promise;
    return sessionResponse("access.new.token", token("s"));
  }, context);
  await web.run(() => nestAuthAction({}, "login", { email: user.email, password: "SomePassword" }));
  expired = true;
  const first = web.run(lookupNestSession, appUrl, true);
  const second = web.run(lookupNestSession, appUrl, true);
  await entered.promise;
  await web.run(endNestSession);
  gate.resolve();
  await Promise.all([first, second]);
  assert.equal(refreshCount, 1);
  assert.equal(web.jar.has(nestCookieName("session")), false);
  assert.equal(await web.run(lookupNestSession), null);
});

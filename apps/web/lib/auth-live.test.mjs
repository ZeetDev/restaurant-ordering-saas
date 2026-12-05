import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";

import ts from "typescript";

import { parseAuthConfig } from "./auth/config.ts";
import {
  isDedicatedPreviewPath,
  isPreviewOnlyPath,
  isProtectedAppPath,
  safeAuthDestination,
} from "./auth/redirects.ts";
import { authField, validateLiveCredentials, validateLocalSignIn } from "./auth/validation.ts";
import { validateBusinessLocale } from "./business-money.ts";

const configuration = {
  supabaseUrl: "https://tenant.supabase.co",
  publishableKey: "sb_publishable_example_public_key",
  appUrl: "https://tables.example",
};
const environment = {
  NEXT_PUBLIC_SUPABASE_URL: configuration.supabaseUrl,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: configuration.publishableKey,
  NEXT_PUBLIC_APP_URL: configuration.appUrl,
  NODE_ENV: "production",
};

test("deployment mode defaults to live and preview requires an explicit isolated setting", () => {
  const moduleUrl = new URL("./deployment-mode.ts", import.meta.url).href;
  for (const mode of [undefined, "live", "invalid", "preview"]) {
    const env = { ...process.env, NODE_ENV: "production" };
    if (mode === undefined) delete env.NEXT_PUBLIC_APP_MODE;
    else env.NEXT_PUBLIC_APP_MODE = mode;
    const result = spawnSync(
      process.execPath,
      [
        "--input-type=module",
        "-e",
        `import { previewMode } from ${JSON.stringify(moduleUrl)}; process.stdout.write(String(previewMode));`,
      ],
      { env, encoding: "utf8" },
    );
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, String(mode === "preview"));
  }
});

test("auth configuration requires HTTPS deployment origins and rejects secret browser keys", () => {
  assert.deepEqual(parseAuthConfig(environment), configuration);
  for (const patch of [
    { NEXT_PUBLIC_APP_URL: "http://tables.example" },
    { NEXT_PUBLIC_APP_URL: "https://tables.example/unsafe/path" },
    { NEXT_PUBLIC_APP_URL: "https://user:password@tables.example" },
    { NEXT_PUBLIC_APP_URL: "http://localhost:3000" },
    { NEXT_PUBLIC_APP_URL: undefined },
    { NEXT_PUBLIC_SUPABASE_URL: "https://tenant.supabase.co/?secret=yes" },
    { NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_secret_must_never_reach_a_browser" },
    {
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: `header.${Buffer.from(JSON.stringify({ role: "service_role" })).toString("base64url")}.signature`,
    },
  ])
    assert.throws(() => parseAuthConfig({ ...environment, ...patch }), /Sign-in unavailable/);
  const local = parseAuthConfig({
    ...environment,
    NODE_ENV: "development",
    NEXT_PUBLIC_APP_URL: "http://localhost:3000",
    NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321",
  });
  assert.equal(local.appUrl, "http://localhost:3000");
});

test("auth redirects strip privilege selectors and reject external and encoded path tricks", () => {
  for (const value of [
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "/workspace\r\nLocation:https://evil.example",
    "/service?staff=aarav-owner",
    "/%2f%2fevil.example",
    "/workspace%2f..%2fadmin",
    null,
  ])
    assert.equal(safeAuthDestination(value), "/admin");
  assert.equal(safeAuthDestination("/workspace?staff=owner&preview=demo#token"), "/admin");
  assert.equal(safeAuthDestination("/workspace/team?staff=owner#token"), "/workspace/team");
  assert.equal(
    safeAuthDestination("/onboarding?step=tables&role=owner"),
    "/onboarding?step=tables",
  );
  assert.equal(safeAuthDestination("/reset-password?success=1"), "/reset-password");
  for (const path of [
    "/workspace",
    "/workspace/team",
    "/onboarding",
    "/reset-password",
    "/admin/menu",
    "/cashier",
  ])
    assert.equal(isProtectedAppPath(path), true);
  assert.equal(isProtectedAppPath("/workspaces-elsewhere"), false);
  assert.equal(isProtectedAppPath("/service"), false);
  assert.equal(isDedicatedPreviewPath("/service"), false);
  for (const path of ["/demo", "/design-system/checkout", "/r/spice-garden", "/qr-preview/demo/7"])
    assert.equal(isPreviewOnlyPath(path), true);
  assert.equal(isDedicatedPreviewPath("/workspace"), false);
  assert.equal(isDedicatedPreviewPath("/admin"), false);
  assert.equal(safeAuthDestination("/admin?staff=owner"), "/admin");
});

test("live forms validate actual emails, passwords and single-valued fields without storing credentials", () => {
  assert.deepEqual(
    validateLiveCredentials(
      {
        email: "owner@example.com",
        name: "Owner",
        password: "LongPassword12!",
        confirmation: "LongPassword12!",
      },
      "sign-up",
    ),
    {},
  );
  const errors = validateLiveCredentials(
    { email: "9876543210", name: " ", password: "short", confirmation: "different" },
    "sign-up",
  );
  assert.deepEqual(Object.keys(errors), ["name", "email", "password", "confirmation"]);
  const form = new FormData();
  form.append("email", "owner@example.com");
  form.append("email", "other@example.com");
  assert.equal(authField(form, "email"), "");
});

function compile(file, dependencies, extras = {}) {
  const source = readFileSync(new URL(file, import.meta.url), "utf8");
  const exports = {};
  const code = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      esModuleInterop: true,
      target: ts.ScriptTarget.ES2022,
      jsx: ts.JsxEmit.ReactJSX,
    },
  }).outputText;
  runInNewContext(code, {
    exports,
    URL,
    Object,
    ...extras,
    require(name) {
      if (name in dependencies) return dependencies[name];
      throw new Error(`Unexpected dependency: ${name}`);
    },
  });
  return exports;
}

function actionHarness({
  auth = {},
  configured = true,
  origin = configuration.appUrl,
  local,
  nest = false,
} = {}) {
  const calls = [];
  const methods = new Proxy(auth, {
    get(target, key) {
      return (...args) => {
        calls.push({ method: key, args });
        return key in target ? target[key](...args) : Promise.resolve({ data: {}, error: null });
      };
    },
  });
  const actions = compile("./auth/actions.ts", {
    "next/headers": {
      headers: async () => new Headers(origin ? { origin } : {}),
      cookies: async () => ({ set() {} }),
    },
    "../business-money": { validateBusinessLocale },
    "next/navigation": {
      redirect: (destination) => {
        throw { redirect: destination };
      },
    },
    "../supabase/server": { createSupabaseServerClient: async () => ({ auth: methods }) },
    "../deployment-mode": { localDemoMode: !!local, nestAuthMode: nest },
    "./nest-actions": {
      nestAuthAction: async (_previous, operation, fields) => {
        calls.push({ method: operation, args: [fields] });
        return { success: true };
      },
    },
    "../local-demo-session": {
      localDemoAllowed: async () => true,
      localDemoToken: async () => undefined,
      setLocalDemoToken: async () => {},
    },
    "../local-demo-store": local ?? {},
    "./config": {
      isLiveMode: () => !nest,
      authConfigurationStatus: () => ({ configured, message: "Not configured" }),
      getAuthConfig: () => configuration,
      getNestAuthConfig: () => configuration,
    },
    "./redirects": { safeAuthDestination },
    "./validation": { authField, validateLiveCredentials, validateLocalSignIn },
  });
  return { actions, calls };
}

function form(values) {
  const body = new FormData();
  for (const [key, value] of Object.entries(values)) body.set(key, value);
  return body;
}

test("Nest-backed forms select only the Nest adapter and submit documented auth fields", async () => {
  const { actions, calls } = actionHarness({ nest: true });
  const email = "owner@example.test";
  const password = "StrongPass";
  const credentials = form({
    name: "Owner",
    email,
    password,
    confirmation: password,
    next: "//foreign.test",
  });
  await actions.signUpAction({}, credentials);
  await actions.signInAction({}, credentials);
  await actions.resendVerificationAction({}, credentials);
  await actions.verifyNestEmailAction({});
  await actions.forgotPasswordAction({}, credentials);
  await actions.updatePasswordAction({}, credentials);

  assert.deepEqual(
    calls.map(({ method, args }) => [method, args[0] ? { ...args[0] } : undefined]),
    [
      ["register", { name: "Owner", email, password }],
      ["login", { email, password }],
      ["resend-verification", { email }],
      ["verify-email", undefined],
      ["forgot-password", { email }],
      ["reset-password", { password }],
    ],
  );
  await assert.rejects(actions.googleSignInAction({}, credentials), { redirect: "/auth/google" });
});

test("landing page links signed-in users to their authorized entry point", async () => {
  async function landing({ mode, nestSession = null, localDestination, supabaseUser = null }) {
    const { default: HomePage } = compile("../app/(public)/page.tsx", {
      "react/jsx-runtime": { jsx: (_type, props) => props },
      "@/data/static/public-site": { publicProduct: { name: "Table Service" } },
      "@/components/public/public-home": { PublicHome: () => {} },
      "@/lib/deployment-mode": {
        localDemoMode: mode === "local",
        nestAuthMode: mode === "nest",
        previewMode: mode === "preview" || mode === "local",
      },
      "@/lib/auth/nest-session": { getNestSessionAccess: async () => nestSession },
      "@/lib/auth/nest-transport": { NestAuthError: Error },
      "@/lib/local-demo-session": {
        localDemoAllowed: async () => true,
        localDemoToken: async () => "test-session",
      },
      "@/lib/local-demo-store": { localDemoDestination: () => localDestination },
      "@/lib/supabase/server": { getVerifiedUser: async () => supabaseUser },
    });
    return (await HomePage()).workspaceHref;
  }

  assert.equal(
    await landing({ mode: "nest", nestSession: { user: { id: "owner" } } }),
    "/workspace",
  );
  assert.equal(await landing({ mode: "nest" }), undefined);
  assert.equal(await landing({ mode: "local", localDestination: "/kitchen" }), "/kitchen");
  assert.equal(await landing({ mode: "live", supabaseUser: { id: "owner" } }), "/workspace");
  assert.equal(await landing({ mode: "preview", supabaseUser: { id: "owner" } }), undefined);
});

test("the legacy team bookmark opens staff in preview and the team section in live mode", () => {
  for (const [previewMode, expected] of [
    [true, "/admin/staff"],
    [false, "/admin#team"],
  ]) {
    const { default: page } = compile("../app/(public)/workspace/team/page.tsx", {
      "next/navigation": {
        redirect(destination) {
          throw { redirect: destination };
        },
      },
      "@/lib/deployment-mode": { previewMode },
    });
    assert.throws(page, { redirect: expected });
  }
});

test("local auth opens onboarding for a new owner and resumes saved setup before an admin return path", async () => {
  const { actions } = actionHarness({
    local: {
      registerLocalOwner: async () => ({ token: "test-session", destination: "/onboarding" }),
      signInLocalAccount: async () => ({
        token: "test-session",
        destination: "/onboarding?step=contact",
        role: "owner",
      }),
    },
  });
  const credentials = { email: "owner@example.test", password: "ExamplePassword2026!" };
  const created = await actions.signUpAction(
    {},
    form({ ...credentials, name: "Demo Owner", confirmation: credentials.password }),
  );
  assert.equal(created.destination, "/onboarding");
  const signedIn = await actions.signInAction(
    {},
    form({ ...credentials, next: "/workspace/team" }),
  );
  assert.equal(signedIn.destination, "/onboarding?step=contact");
});

test("completed local owners can return to the team link while staff open their assigned panel", async () => {
  for (const [role, destination, expected] of [
    ["owner", "/admin", "/workspace/team"],
    ["kitchen", "/kitchen", "/kitchen"],
  ]) {
    const { actions } = actionHarness({
      local: {
        signInLocalAccount: async () => ({ token: "test-session", destination, role }),
      },
    });
    const signedIn = await actions.signInAction(
      {},
      form({
        email: "team@example.test",
        password: "ExamplePassword2026!",
        next: "/workspace/team",
      }),
    );
    assert.equal(signedIn.destination, expected);
  }
});

test("redeeming a local staff invite redirects before the consumed link can rerender", async () => {
  const { actions } = actionHarness({
    local: {
      redeemLocalLink: async () => ({ token: "test-session", destination: "/kitchen" }),
    },
  });
  const password = "ExamplePassword2026!";
  await assert.rejects(
    actions.updatePasswordAction(
      {},
      form({
        kind: "invite",
        token: "test-invite",
        password,
        confirmation: password,
      }),
    ),
    (error) => error.redirect === "/kitchen",
  );
});

test("live Google action starts provider PKCE and rejects unexpected provider origins", async () => {
  const success = actionHarness({
    auth: {
      signInWithOAuth: async () => ({
        data: { url: `${configuration.supabaseUrl}/auth/v1/authorize?provider=google` },
        error: null,
      }),
    },
  });
  await assert.rejects(
    success.actions.googleSignInAction({}, form({ next: "https://evil.example" })),
    (error) => error.redirect === `${configuration.supabaseUrl}/auth/v1/authorize?provider=google`,
  );
  const options = success.calls[0].args[0].options;
  assert.equal(options.skipBrowserRedirect, true);
  assert.equal(new URL(options.redirectTo).origin, configuration.appUrl);
  assert.equal(new URL(options.redirectTo).searchParams.get("next"), "/admin");
  const unsafe = actionHarness({
    auth: {
      signInWithOAuth: async () => ({
        data: { url: "https://evil.example/auth/v1/authorize" },
        error: null,
      }),
    },
  });
  assert.equal((await unsafe.actions.googleSignInAction({}, form({}))).success, false);
});

test("missing config and cross-origin forms never reach account services", async () => {
  for (const options of [
    { configured: false },
    { origin: "https://evil.example" },
    { origin: null },
  ]) {
    const harness = actionHarness(options);
    const response = await harness.actions.signInAction(
      {},
      form({ email: "owner@example.com", password: "LongPassword12!" }),
    );
    assert.equal(response.success, false);
    assert.deepEqual(harness.calls, []);
  }
});

test("sign-in and password changes require Auth-verified identity, never returned cookie user data", async () => {
  const invalid = actionHarness({
    auth: {
      signInWithPassword: async () => ({ error: null }),
      getUser: async () => ({ data: { user: null }, error: null }),
    },
  });
  assert.equal(
    (
      await invalid.actions.signInAction(
        {},
        form({ email: "owner@example.com", password: "LongPassword12!" }),
      )
    ).success,
    false,
  );
  const recovery = actionHarness({
    auth: { getUser: async () => ({ data: { user: null }, error: new Error("expired") }) },
  });
  assert.equal(
    (
      await recovery.actions.updatePasswordAction(
        {},
        form({ password: "LongPassword12!", confirmation: "LongPassword12!" }),
      )
    ).success,
    false,
  );
  assert.deepEqual(
    recovery.calls.map((call) => call.method),
    ["getUser"],
  );
  const signedIn = actionHarness({
    auth: {
      signInWithPassword: async () => ({ error: null }),
      getUser: async () => ({ data: { user: { id: "real-user" } }, error: null }),
    },
  });
  await assert.rejects(
    signedIn.actions.signInAction(
      {},
      form({
        email: "owner@example.com",
        password: "LongPassword12!",
        next: "/service?staff=aarav-owner",
      }),
    ),
    (error) => error.redirect === "/admin",
  );
});

test("signup without a confirmed session offers email confirmation and never creates local owner data", async () => {
  const harness = actionHarness({
    auth: { signUp: async () => ({ data: { session: null }, error: null }) },
  });
  const response = await harness.actions.signUpAction(
    {},
    form({
      email: "owner@example.com",
      name: "Owner",
      password: "LongPassword12!",
      confirmation: "LongPassword12!",
    }),
  );
  assert.equal(response.success, true);
  assert.match(response.message, /Check your email/);
  assert.deepEqual(
    harness.calls.map((call) => call.method),
    ["signUp"],
  );
  assert.equal(harness.calls[0].args[0].options.data.role, undefined);
  assert.equal(harness.calls[0].args[0].options.data.full_name, "Owner");
  assert.equal(harness.calls[0].args[0].options.data.country, undefined);
  assert.equal(harness.calls[0].args[0].options.data.currency, undefined);
});

test("recovery keeps generic account-matching copy and provider failures never pretend success", async () => {
  const harness = actionHarness({ auth: { resetPasswordForEmail: async () => ({ error: null }) } });
  assert.match(
    (await harness.actions.forgotPasswordAction({}, form({ email: "unknown@example.com" })))
      .message,
    /If an account matches/,
  );
  const failed = actionHarness({
    auth: { resetPasswordForEmail: async () => ({ error: { status: 503 } }) },
  });
  assert.equal(
    (await failed.actions.forgotPasswordAction({}, form({ email: "owner@example.com" }))).success,
    false,
  );
});

function cookieJar() {
  const values = new Map();
  return {
    getAll: () => [...values.values()],
    set(name, value, options = {}) {
      if (typeof name === "object") values.set(name.name, name);
      else values.set(name, { name, value, ...options });
    },
  };
}

class ResponseStub {
  constructor(body = null, options = {}) {
    this.body = body;
    this.status = options.status ?? 200;
    this.headers = new Headers(options.headers);
    this.cookies = cookieJar();
  }
  static redirect(url) {
    return new ResponseStub(null, { status: 307, headers: { location: String(url) } });
  }
  static next({ request }) {
    const response = new ResponseStub();
    response.request = request;
    return response;
  }
}

function request(href) {
  return { url: href, nextUrl: new URL(href), cookies: cookieJar() };
}

function callbackHarness(file, auth, { configured = true } = {}) {
  const calls = [];
  const route = compile(file, {
    "next/server": { NextResponse: ResponseStub },
    "@/lib/auth/config": {
      isLiveMode: () => true,
      authConfigurationStatus: () => ({ configured }),
      getAuthConfig: () => configuration,
    },
    "@/lib/auth/redirects": { safeAuthDestination },
    "@/lib/supabase/route": {
      createSupabaseRouteClient(_request, response) {
        response.cookies.set("session", "updated", { secure: true });
        return {
          auth: new Proxy(auth, {
            get:
              (target, key) =>
              (...args) => {
                calls.push({ method: key, args });
                return target[key](...args);
              },
          }),
        };
      },
    },
  });
  return { route, calls };
}

test("OAuth callback uses code exchange plus fresh identity and returns cookies on a no-store response", async () => {
  const harness = callbackHarness("../app/auth/callback/route.ts", {
    exchangeCodeForSession: async () => ({ error: null }),
    getUser: async () => ({ data: { user: { id: "real-user" } }, error: null }),
  });
  const response = await harness.route.GET(
    request(
      `${configuration.appUrl}/auth/callback?code=one-time-code&next=https%3A%2F%2Fevil.example`,
    ),
  );
  assert.equal(response.headers.get("location"), `${configuration.appUrl}/admin`);
  assert.match(response.headers.get("cache-control"), /no-store/);
  assert.equal(response.headers.get("referrer-policy"), "no-referrer");
  assert.equal(response.cookies.getAll()[0].value, "updated");
  assert.deepEqual(
    harness.calls.map((call) => call.method),
    ["exchangeCodeForSession", "getUser"],
  );
  const invalid = await harness.route.GET(
    request(`${configuration.appUrl}/auth/callback?code=one&code=two&next=%2Fworkspace`),
  );
  assert.equal(
    invalid.headers.get("location"),
    `${configuration.appUrl}/sign-in?error=auth-failed`,
  );
  assert.equal(harness.calls.length, 2);
});

test("email recovery verifies provider token hash; invalid or expired links never establish success", async () => {
  const harness = callbackHarness("../app/auth/confirm/route.ts", {
    verifyOtp: async () => ({ error: null }),
    getUser: async () => ({ data: { user: { id: "real-user" } }, error: null }),
  });
  const response = await harness.route.GET(
    request(
      `${configuration.appUrl}/auth/confirm?token_hash=abcdef0123456789abcdef0123456789&type=recovery&next=%2Fadmin`,
    ),
  );
  assert.equal(response.headers.get("location"), `${configuration.appUrl}/reset-password`);
  assert.equal(harness.calls[0].method, "verifyOtp");
  assert.equal(harness.calls[0].args[0].type, "recovery");
  const invalid = await harness.route.GET(
    request(`${configuration.appUrl}/auth/confirm?token_hash=abcdef0123456789&type=admin`),
  );
  assert.equal(
    invalid.headers.get("location"),
    `${configuration.appUrl}/sign-in?error=confirmation-failed`,
  );
  assert.equal(harness.calls.length, 2);
  const expired = callbackHarness("../app/auth/confirm/route.ts", {
    verifyOtp: async () => ({ error: new Error("expired secret details") }),
  });
  const denied = await expired.route.GET(
    request(`${configuration.appUrl}/auth/confirm?token_hash=abcdef0123456789&type=signup`),
  );
  assert.equal(
    denied.headers.get("location"),
    `${configuration.appUrl}/verify-email?error=link-unavailable`,
  );
  assert.equal(denied.headers.get("location").includes("secret"), false);
  const expiredRecovery = await expired.route.GET(
    request(`${configuration.appUrl}/auth/confirm?token_hash=abcdef0123456789&type=recovery`),
  );
  assert.equal(
    expiredRecovery.headers.get("location"),
    `${configuration.appUrl}/forgot-password?error=link-unavailable`,
  );
});

function proxyHarness({ user = null, configured = true, throws = false } = {}) {
  let cookieMethods;
  const calls = [];
  const proxy = compile("./supabase/proxy.ts", {
    "next/server": { NextResponse: ResponseStub },
    "@supabase/ssr": {
      createServerClient(_url, _key, options) {
        cookieMethods = options.cookies;
        return {
          auth: {
            async getClaims() {
              calls.push("getClaims");
              cookieMethods.setAll(
                [{ name: "refreshed", value: "verified-session", options: { secure: true } }],
                { "Cache-Control": "private, no-store" },
              );
              if (throws) throw new Error("network");
              return { data: { claims: user ? { sub: user } : null }, error: null };
            },
          },
        };
      },
    },
    "../auth/config": {
      isLiveMode: () => true,
      authConfigurationStatus: () => ({ configured }),
      getAuthConfig: () => configuration,
    },
    "../auth/redirects": {
      isProtectedAppPath,
      isPreviewOnlyPath,
      isDedicatedPreviewPath,
      safeAuthDestination,
    },
  });
  return { proxy, calls };
}

test("live proxy blocks seeded public previews and protects staff paths before rendering", async () => {
  const harness = proxyHarness();
  for (const path of ["/demo", "/design-system/auth", "/qr-preview/demo/7"])
    assert.equal(
      (await harness.proxy.updateSupabaseSession(request(configuration.appUrl + path))).status,
      404,
    );
  assert.equal(
    (await harness.proxy.updateSupabaseSession(request(`${configuration.appUrl}/r/spice-garden`)))
      .status,
    503,
  );
  assert.deepEqual(harness.calls, []);
  const protectedResponse = await harness.proxy.updateSupabaseSession(
    request(`${configuration.appUrl}/kitchen?staff=kiran-kitchen`),
  );
  assert.equal(
    protectedResponse.headers.get("location"),
    `${configuration.appUrl}/sign-in?next=%2Fadmin`,
  );
  assert.equal(protectedResponse.cookies.getAll()[0].value, "verified-session");
  assert.match(protectedResponse.headers.get("cache-control"), /no-store/);
  const verified = proxyHarness({ user: "real-user" });
  assert.equal(
    (
      await verified.proxy.updateSupabaseSession(
        request(`${configuration.appUrl}/cashier?preview=demo`),
      )
    ).headers.get("location"),
    `${configuration.appUrl}/admin`,
  );
});

test("provider outages fail closed for protected routes while public auth remains readable", async () => {
  const harness = proxyHarness({ throws: true });
  const denied = await harness.proxy.updateSupabaseSession(
    request(`${configuration.appUrl}/admin`),
  );
  assert.equal(
    denied.headers.get("location"),
    `${configuration.appUrl}/sign-in?error=auth-failed&next=%2Fadmin`,
  );
  const publicPage = await harness.proxy.updateSupabaseSession(
    request(`${configuration.appUrl}/sign-in`),
  );
  assert.equal(publicPage.status, 200);
  assert.match(publicPage.headers.get("cache-control"), /no-store/);
});

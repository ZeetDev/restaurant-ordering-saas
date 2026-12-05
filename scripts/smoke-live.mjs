import assert from "node:assert/strict";

// Read-only HTTP checks against a running live build, without a signed-in session.
// These prove route boundaries, not configured OAuth, email, RLS or payment behavior.
const base = new URL(process.argv[2] ?? "http://localhost:3000");
assert.ok(
  base.protocol === "https:" ||
    (base.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(base.hostname)),
  "Use an HTTPS origin or a local development origin.",
);
assert.equal(base.pathname, "/", "Pass the app origin without a path.");
assert.ok(!base.username && !base.password && !base.search && !base.hash);

const checks = [
  ["/", 200],
  ["/sign-in", 200],
  ["/sign-up", 200],
  ["/forgot-password", 200],
  ["/verify-email", 200],
  ["/session-expired", 200],
  ["/access-denied", 200],
  ["/accept-invite?token=preview-token", 200],
  ["/workspace", 307],
  ["/workspace/team", 307],
  ["/onboarding", 307],
  ["/reset-password", 307],
  ["/service?staff=aarav-owner", 404],
  ["/admin", 307],
  ["/admin/setup", 307],
  ["/admin/setup/checklist", 308],
  ["/kitchen", 307],
  ["/floor-staff", 307],
  ["/cashier", 307],
  ["/demo", 404],
  ["/design-system/checkout", 404],
  ["/qr-preview/spice-garden/1", 404],
  ["/r/spice-garden", 503],
  ["/r/spice-garden/checkout?step=paid", 503],
  ["/r/spice-garden/payment?preview=success", 503],
  ["/r/spice-garden/place-order", 503],
  ["/auth/callback", [307, 503]],
  ["/auth/confirm", [307, 503]],
  ["/images/auth/google-g.png", 200],
];

const results = await Promise.allSettled(
  checks.map(async ([path, expected]) => {
    const response = await fetch(new URL(path, base), {
      redirect: "manual",
      signal: AbortSignal.timeout(20000),
    });
    const statuses = Array.isArray(expected) ? expected : [expected];
    assert.ok(
      statuses.includes(response.status),
      `${path}: expected ${statuses}, got ${response.status}`,
    );
    if (response.status === 307) {
      const target = new URL(response.headers.get("location"), base);
      assert.equal(target.pathname, "/sign-in", `${path}: sign-in must precede private work`);
    }
    if (path === "/admin/setup/checklist")
      assert.equal(response.headers.get("location"), "/admin/setup");
    if (response.status === 307 || path.startsWith("/r/"))
      assert.match(response.headers.get("cache-control") ?? "", /no-store/, path);
    if (["/sign-in", "/sign-up", "/session-expired", "/access-denied"].includes(path)) {
      const html = await response.text();
      assert.doesNotMatch(html, /Design preview|Demo password|Choose a preview/, path);
      if (path === "/sign-in") assert.match(html, /Continue with Google/, path);
      if (path === "/sign-up") {
        assert.match(html, /Create your account/, path);
        assert.match(html, /name="email"/, path);
        assert.match(html, /name="confirmation"/, path);
      }
    }
    return `${path}: ${response.status}`;
  }),
);
let failures = 0;
for (const result of results) {
  if (result.status === "fulfilled") console.log(`PASS ${result.value}`);
  else {
    failures++;
    console.error(`FAIL ${result.reason.message}`);
  }
}
console.log(`${checks.length - failures}/${checks.length} live HTTP boundary checks passed.`);
process.exitCode = failures ? 1 : 0;

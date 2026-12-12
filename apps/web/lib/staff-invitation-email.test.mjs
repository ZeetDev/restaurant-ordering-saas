import assert from "node:assert/strict";
import test from "node:test";

import { staffEmailConfig } from "./staff-email.ts";
import { staffInvitationEmail } from "./staff-invitation-email.ts";

test("invitation emails escape restaurant and staff content and include accessible text and activation links", () => {
  const result = staffInvitationEmail({
    name: '<script>alert("x")</script>',
    restaurant: "Cafe & <b>Kitchen</b>\nDemo",
    panels: ["Kitchen", "Cashier"],
    activationUrl: "https://app.example.test/staff-activate#token=synthetic",
  });
  assert.ok(!result.html.includes("<script>"));
  assert.ok(result.html.includes("&lt;script&gt;"));
  assert.ok(result.html.includes("Cafe &amp; &lt;b&gt;Kitchen&lt;/b&gt;"));
  assert.ok(result.html.includes('role="presentation"'));
  assert.ok(result.html.includes('lang="en"'));
  assert.ok(result.text.includes("Kitchen, Cashier"));
  assert.ok(!/[\r\n]/.test(result.subject));
  assert.throws(
    () =>
      staffInvitationEmail({
        name: "Alex",
        restaurant: "Cafe",
        panels: ["Kitchen"],
        activationUrl: "javascript:alert(1)",
      }),
    /Invalid/,
  );
});

test("staff email rejects incomplete credentials and untrusted origins", () => {
  const original = { ...process.env };
  try {
    delete process.env.RESEND_API_KEY;
    assert.throws(() => staffEmailConfig(), /RESEND_API_KEY/);
    process.env.RESEND_API_KEY = "re_synthetic";
    process.env.STAFF_EMAIL_FROM = "Table Service <team@example.test>";
    for (const origin of [
      "http://example.test",
      "https://user:pass@example.test",
      "https://app.example.test/path",
    ]) {
      process.env.NEXT_PUBLIC_APP_URL = origin;
      assert.throws(() => staffEmailConfig());
    }
    process.env.NEXT_PUBLIC_APP_URL = "https://app.example.test";
    assert.equal(staffEmailConfig().origin, "https://app.example.test");
  } finally {
    for (const key of ["RESEND_API_KEY", "STAFF_EMAIL_FROM", "NEXT_PUBLIC_APP_URL"]) {
      if (original[key] === undefined) delete process.env[key];
      else process.env[key] = original[key];
    }
  }
});

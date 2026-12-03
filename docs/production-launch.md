# Production integration status

This application is **not ready for restaurant service or online payment collection**.
Real authentication and durable first-use restaurant setup have been implemented,
but they must be configured and verified against staging before public signup.
Live operational orders, guest visits, staff invitations, cashier settlement and
online UPI are not connected. The application blocks these preview surfaces in
live mode instead of treating sample actions as real operations.

## Configuration

1. Copy `apps/web/.env.example` into your local/private environment configuration.
   Use the same names in the deployment's build and runtime settings. Never commit
   secrets. `NEXT_PUBLIC_APP_MODE=live` is the default when omitted. `preview`
   belongs only to an isolated design deployment and requires a separate build.
2. Set `NEXT_PUBLIC_APP_URL` to the exact HTTPS production origin, and configure
   that origin and the exact `/auth/callback` and `/auth/confirm` URLs in Supabase
   Auth redirect settings. Avoid broad production wildcard redirects.
3. Set the Supabase URL and publishable key for the correct project. The app uses
   the signed-in user's session and row-level security, not a service-role key.
4. Apply the migration and run the disposable staging assertions described in
   [the database guide](../supabase/README.md). Back up before any real migration.
5. Enable email/password with email confirmation in Supabase. Configure your own
   SMTP sender, delivery domain, rate limits and abuse controls for public signup.
   Test real confirmation, resend and password recovery links on the target domain.
6. Enable Google in Supabase Auth. Configure your Google OAuth web client with the
   exact callback supplied by Supabase (normally
   `https://<project-ref>.supabase.co/auth/v1/callback`). Keep the Google client
   secret in Supabase, never a public browser environment variable. Configure the
   Google consent screen and publish/verify it as required for your real audience.

For cookie-based email authentication, set Supabase Auth's Site URL to the
canonical app origin. Update the **Confirm signup** email link to:

```html
<a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&amp;type=email">
  Confirm email address
</a>
```

Update the **Reset password** email link to:

```html
<a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&amp;type=recovery">
  Reset password
</a>
```

The confirmation endpoint verifies these hashes with Supabase before creating
the cookie session. Test both links on the originating browser and a second
device. Google continues to use the PKCE `/auth/callback` endpoint. This follows
Supabase's [SSR confirmation setup](https://supabase.com/docs/guides/getting-started/tutorials/with-nextjs)
and [email template variables](https://supabase.com/docs/guides/auth/auth-email-templates).

Google and email users reach the same authenticated workspace. Verified users
follow a guided business setup: country/currency and owner account, business
details, advanced menu, individual tables and review. Menu prices are stored in
integer minor units for the saved currency. Staff use separate role panels.
Accounts, membership and setup are read from the database; browser-local personas,
sample passwords and query parameters cannot authorize live work.

## Remaining service work

- Implement tenant/table/visit-scoped operational records and server commands for
  the existing customer, Kitchen, Floor, Cashier and Admin panels.
  Preserve every state and validation listed in `AGENTS.md` and
  `CUSTOMER_ORDERING_UI.md`, including unavailable items, visits, reconnects,
  immutable pricing, bill locks and visit privacy.
- Implement provider-backed staff invitations, membership changes and server-side
  responsibility checks. No preview link may grant live access.
- Connect Razorpay as the online payment provider. Online payment
  initiation must calculate amounts on the server and record unique provider
  order/payment identities. Verify signed webhooks, captured/settled status,
  retries, duplicate/out-of-order events, refunds and failure recovery. Browser
  redirects and client buttons cannot establish success.
- Complete real Cashier confirmation and visit closure, tenant-scoped live
  updates and server-persisted activity acknowledgements across devices.
- Test real desktop/mobile sessions, keyboard and screen-reader interactions,
  offline recovery, simultaneous staff devices, duplicate requests, and payment
  failures before removing the operational launch block.

### Razorpay development handoff

Step 7 records Razorpay planning in the preview billing draft. Credential entry
and activation are locked. The live implementation needs the following before
owners can connect an account.

1. Add an owner-authorized restaurant connection flow. Keep Key ID, Key Secret,
   and the separate webhook signing secret in server-only tenant-scoped storage.
   Return connection status and mode to the browser and pass only the public Key ID
   to checkout. Verify the connection with test credentials before enabling live mode.
2. Create Razorpay orders server-side from authoritative visit totals in currency
   minor units. Record the Razorpay order ID against a durable payment attempt and
   reuse the attempt on retry. Verify the checkout signature against the stored order ID.
3. Verify webhooks against the raw request body with the webhook signing secret.
   Deduplicate events and reconcile the restaurant, order ID, currency, amount and
   captured status before updating the bill. Preserve pending, failure, refund, and
   retry states through reconnects and delayed events.
4. Exercise test-mode checkout, cancellation, duplicate events, and refunds on
   staging. Enable guest online payments only after verified live merchant setup.

[Razorpay Standard Checkout](https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps/)
and [webhook validation](https://razorpay.com/docs/webhooks/validate-test/)
describe the provider-side requirements.

## Verification

`pnpm test:preview` runs automated source/model/component tests in an isolated
preview process. `pnpm check` verifies formatting, lint, unused code and TypeScript;
`pnpm build` builds live mode unless explicitly configured otherwise.
These commands do not prove Google credentials, email delivery, database policies
or payment processing work in the deployed project. Record staging evidence for:

- New email signup → provider confirmation → sign-in → saved restaurant setup →
  sign-out → sign-in on another browser. Google signup and repeat sign-in should
  resume the same provider identity/workspace.
- Two different owners cannot read/change each other's data using the API or RPCs.
  Unverified, expired and revoked users cannot mutate setup; stale edits cannot
  overwrite a newer save.
- Callback errors/expired links/open-redirect attempts fail safely. Secrets and
  authenticated responses are absent from public caches and application logs.

After starting a live build with `pnpm --filter web start`, run
`pnpm smoke:live http://localhost:3000` for read-only HTTP boundary checks. These
check public auth screens, unsigned private redirects, blocked preview/service
routes and callback failures. They do not exercise a real user's signed-in flow
or replace desktop/mobile browser checks.

No live Supabase project, Google OAuth account, SMTP service, approved UPI account
or deployment was configured or verified by this session. Supplying settings is
not a substitute for completing and testing operational integration.

Local verification on 13 November 2026: all 310 Node tests, `pnpm check`, and both
live and explicit-preview builds passed. The live build passed 25 HTTP boundary
checks; the preview build opened 10 representative design routes. Desktop sign-in
at 1440px and mobile signup at 390px were inspected in headless Chromium with
account services unconfigured. Authenticated workspace screens, real email/Google
round trips, database migration/RLS assertions, and real payments remain unverified.

Primary setup references: [Supabase Google OAuth](https://supabase.com/docs/guides/auth/social-sign-in/auth-google),
[Supabase server-side auth](https://supabase.com/docs/guides/auth/server-side/nextjs),
[production configuration](https://supabase.com/docs/guides/deployment/going-into-prod),
and [SMTP configuration](https://supabase.com/docs/guides/auth/auth-smtp).

14 November onboarding update: apply the additive global-business onboarding
migration after the initial workspace migration before using the new live setup
commands. The authenticated wizard saves business and contact details, menu items,
and tables, then opens the workspace. The isolated preview also walks through guest
services, ordering hours, billing, team planning, and a simulated order.
Country/currency selection is explicit;
menu creation supports descriptions, raster photos, dietary labels, ordering rules
and option groups; tables have independent numbers and capacities. Team setup is
available from the workspace after onboarding. Live service activation still needs
server-backed guest services, ordering hours, billing, and a verified test order.
Existing preview records migrate
without replacing staff identities, access links, saved prices or table capacities.
Fresh browser inspection and real Supabase migration/RLS execution still need to be
completed; automated model/action tests do not substitute for those checks.

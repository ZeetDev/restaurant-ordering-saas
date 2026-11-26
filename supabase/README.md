# Live workspace database

## Authentication emails

The account UI uses email links, with no code-entry step. Copy
`templates/confirmation.html` into Supabase Auth's **Confirm signup** email template
and `templates/recovery.html` into **Reset password**. These templates use the
existing `/auth/confirm` route to verify the token hash with Auth before creating a
session or continuing. They contain no numeric verification code. Template source
does not update a hosted project's settings automatically.

Enable **Confirm email** in the hosted project's email provider settings and set
its Site URL to the same HTTPS origin as `NEXT_PUBLIC_APP_URL`. Configure the app's
`/auth/callback` redirect URLs and Google provider credentials before testing Google
sign-in. Keep production and preview deployments separate; previews send no email
and never start Google sign-in. Test delivery, expired/reused links, opening a link
on another device, Google cancellation and provider errors in staging before launch.

Template variables and server confirmation follow the official
[Supabase email template guide](https://supabase.com/docs/guides/auth/auth-email-templates).
The templates and hosted delivery have not been exercised against a real mailbox
in this session.

## Workspace data

The first migration supports authenticated, durable restaurant onboarding only.
It creates no sample restaurants, menu items, staff, visits, orders or payments.
Google and email/password accounts use the same Supabase Auth user ID and RLS.

Apply `migrations/202611120001_live_workspaces.sql`, then
`migrations/202611140001_global_business_onboarding.sql`, to a staging Supabase project
using the SQL editor or your existing Supabase CLI migration pipeline. Run
`tests/workspace-rls.sql` against that disposable database with a database-owner
connection. It rolls back its synthetic auth users and asserts separate owners
cannot read or update each other's restaurant, an unverified/anonymous user cannot
bootstrap a restaurant, direct membership writes are rejected, stale saves fail,
prices retain their currency’s minor units, table numbers and capacities can differ,
UUIDs survive renumbering, and completing setup cannot enable ordering.
It also checks that an existing member whose email is no longer verified loses
restaurant reads and cannot change their workspace preference through a direct RPC.

The database migration and SQL assertions have not been executed against a real
Supabase project by this coding session; a staging run is a launch requirement.
The Node model tests validate bounded inputs and migration contracts, not deployed
database behavior. Never run these fixture assertions against a populated
production project merely because they use a transaction.

`bootstrap_restaurant_workspace()` is serialized per authenticated user and
idempotent. It reads the verified email from `auth.users`, rather than accepting a
caller-provided owner/user ID or a metadata role. The current MVP supports one
restaurant membership per user. All writes require server-verified identity and
their RPCs independently enforce ownership with `auth.uid()`. Read-only RLS policies
scope records to current active membership. User-facing APIs never use a service
role key. Definer functions pin an empty search path and expose only bounded,
explicit setup commands. Their default PUBLIC/anon execution privileges are revoked.

Owner setup commands lock the restaurant and compare its expected revision before
saving. Workspace display preference can be updated only by the current member.
There is no client-write policy for memberships, roles or live-service activation.
The `ordering_enabled = false` constraint is deliberate. Real tenant/visit-scoped
orders, service requests, staff invitations, QR privacy, cashier settlement,
payment provider verification/webhooks, idempotency and cross-device recovery need
their own reviewed server implementation before that restriction can be changed.

For rollback during initial staging setup, restore the pre-migration database
backup or drop these tables/functions in an isolated test project. Do not drop a
live database to roll back application code. Keep migrated workspace data when
rolling back the deployed application; these additions do not alter preview data.

## Global business onboarding

The 14 November migration adds country, currency, business type, owner/contact details,
advanced menu details and a saved onboarding draft/step. Food businesses choose their
currency explicitly. Menu amounts are integer minor units using that currency’s
fraction digits; they are never converted using exchange rates. Currency changes
are blocked while saved menu items exist.

The guided account flow uses `save_business_profile`, `save_business_menu_item`,
`save_business_table_layout`, `save_business_onboarding_progress` and
`complete_business_onboarding`. Every RPC derives ownership from the authenticated
user and compares the saved version. Incomplete drafts cannot create a saved menu
item or table. Per-table UUIDs stay stable when numbers or capacities change.

The original migration remains unchanged. Legacy INR menu writes remain available
for INR accounts only; legacy completion delegates to expanded validation. Legacy
uniform-table saving delegates to the new layout command. No endpoint activates
ordering or payments. For rollback, retain the additive schema and currency-aware
readers; an old fixed `/100` reader is unsafe for non-INR data.

The SQL assertions are prepared but have not been run in this environment. Apply
both migrations and run the rollback-only fixture checks on disposable staging
before enabling live signup against this schema.

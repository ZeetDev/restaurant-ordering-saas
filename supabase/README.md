# Live workspace database

The first migration supports authenticated, durable restaurant onboarding only.
It creates no sample restaurants, menu items, staff, visits, orders or payments.
Google and email/password accounts use the same Supabase Auth user ID and RLS.

Apply `migrations/202611120001_live_workspaces.sql` to a staging Supabase project
using the SQL editor or your existing Supabase CLI migration pipeline. Run
`tests/workspace-rls.sql` against that disposable database with a database-owner
connection. It rolls back its synthetic auth users and asserts separate owners
cannot read or update each other's restaurant, an unverified/anonymous user cannot
bootstrap a restaurant, direct membership writes are rejected, stale saves fail,
prices retain paise, and completing setup cannot enable ordering.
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

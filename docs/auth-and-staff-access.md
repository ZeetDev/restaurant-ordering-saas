# Authentication and staff access

## Local development

Start the web app on localhost with `NEXT_PUBLIC_APP_MODE=local`. Register at
`/sign-up` using synthetic details. The first registration creates
`apps/web/.local-demo/data.json`, an ignored file with password hashes, local
sessions, and account-scoped restaurant workspaces. Sign in with the same email and
password to reopen the same restaurant. Site-data clearing requires another sign-in;
it leaves the restaurant file on disk.

New owners start at Restaurant details. The local workspace stores the onboarding
draft, and the next sign-in resumes the first incomplete step. Finishing setup
opens the owner panel. Existing workspaces created before onboarding was required
keep their normal sign-in destination if they have no onboarding draft.

On **Your team**, enter the person's name, select their panels, and optionally
add an email. With no email, **Create staff access** generates a username and
strong password. The owner's team screen shows the current username and password
and supports copying the details privately. The details remain available after
refresh or returning later. Staff sign in normally with those credentials. The
same flow is available under **Admin → Staff → Access**.

With email, **Send invitation** sends a branded Resend email containing a single-use
activation link. The link expires after 24 hours. Opening it displays a confirmation
page. Pressing **Activate account** creates a random password, shows the username and
password on the activation screen, and establishes the staff session. **Go to dashboard** opens the
first assigned panel. Link previews and GET requests never activate an account.
Only token hashes are persisted. The fragment token is removed from browser history
after the activation page loads, and credential responses use private no-store caching.

**Reset staff access** replaces the password through the chosen sharing method,
revokes earlier invitations, and closes existing sessions. **Generate password to share**
provides manual delivery even when an email is entered. Failed email delivery is
reported accurately and can be retried with a new invitation. The same provider request
is retried using its Resend idempotency key. Credentials are never included in invitation
emails or workspace reads. The owner can retrieve the current password from the
team screen through a separate authenticated staff-access action.

Staff can open **Your account** to see their name and username and change their
password using their current password. Changing a password closes other sessions
and updates the owner's password view automatically. Staff are told that their
restaurant owner can view their current staff password.
Staff with several panels can switch between assigned panels, and subsequent sign-ins
open the last permitted panel. Owner registration remains independent of optional
staff emails. Earlier single-use codes at `/staff-setup` and email invitation links
remain compatible until replaced.

### Owner password visibility in local mode

At the user's request, local staff passwords are recoverable by their restaurant
owner. Sign-in still verifies a scrypt password hash. A separate AES-256-GCM
credential record is encrypted on disk, authenticated against the account,
restaurant, staff ID, and current password hash. The key is generated in the ignored
`apps/web/.local-demo/staff-credentials.key` file. Keep this key with any private
local-demo backup; losing it requires resetting passwords to restore owner viewing.
Never commit or send the key or local account store.

Only the authenticated restaurant owner can retrieve passwords, using a same-origin
POST with a private `no-store` response. Staff with any combination of panels,
including Manager, cannot retrieve passwords. Other restaurants are isolated.
Workspace snapshots contain neither passwords nor encrypted credential records.
Password revisions refresh the team screen after a staff password change; account
creation, email activation, legacy code/link redemption, and owner resets all update
the record. Owner account passwords remain hash-only. Existing staff accounts with
only a hash need one password change or reset before their password can be displayed.
These adapters remain isolated to the loopback local demo.

### Optional email configuration

Set the following server environment variables in `apps/web/.env.local` for local
testing. Keep `NEXT_PUBLIC_APP_MODE=local`.

- `RESEND_API_KEY` must be a Resend sending API key.
- `STAFF_EMAIL_FROM` must use a verified Resend sender, for example
  `Table Service <team@accounts.your-domain.com>`.
- `NEXT_PUBLIC_APP_URL` must be the trusted app origin. Local development uses
  `http://localhost:3000`.

Verify the sending domain's SPF/DKIM records in Resend and disable open/click
tracking for this transactional sender. The email template is
`apps/web/lib/staff-invitation-email.ts` and includes responsive HTML, accessible
content, and a plain-text version. Until credentials are configured, email attempts
show a configuration error and the manual-sharing flow stays available. Resend
acceptance confirms sending submission. Inbox delivery still depends on the provider
and recipient mail system.

Localhost links open on the same development PC and hostname. To use emailed links
on staff devices, integrate the database authentication adapter and deploy at a
reachable HTTPS origin. The local demo must remain loopback-only. Google, owner
email verification, and self-service owner recovery remain with the connected
authentication provider.

Local accounts apply only to development. Standalone design deployments keep
their sample previews, and live deployments continue to use Supabase. Move the
auth and restaurant adapters to the database when integration starts.

## Current UI handoff

The auth design screens in the explicit preview deployment are UI-only. They do not
read or write saved accounts, localStorage/sessionStorage, owner setup records,
seeded staff credentials, simulated tokens, verification state or authentication sessions.
An old saved owner setup no longer changes sign-in or registration.

- Sign in: email and password validation, Google alternative, forgot password and create account links.
- Registration: country/currency → owner details → email-link screen. Country suggests
  currency, with a manual currency override. Values exist only in component memory.
- Verification: email entry → check-email screen with a read-only address, pen action,
  provider dropdown and resend countdown. No sample verification message or local confirm action.
- Recovery: email entry → check-email screen with the same inbox/change-email/resend controls.
- Reset and invitation password forms: validate a password and confirmation without
  inspecting a browser journal, consuming a token or creating an account/session.

Email provider links use bundled Iconify SVG logos and open in new tabs. Helper text
is replaced by field errors, including aria-describedby. Native M3E defaults, the
shared validation/focus behavior, haptics preference and appearance preference remain.
Passwords are never saved. No account details persist across refresh or navigation.

## Backend integration

The existing live deployment branch remains isolated from the UI-only design flow.
Its Supabase server actions, verified-session guards, callback handling, and email
link templates remain available to the developer. See [Supabase setup](../supabase/README.md).
The design flow does not grant access to a workspace or report verified login/password
update success. Sign-in, Google and password updates show an accurate unavailable
message after interaction until connected. Email confirmation screens and their timers
are presentation only, not proof an email was sent or a server rate limit elapsed.

When wiring the UI, replace local step transitions with actual server results. Keep
email verification and password reset link-based (no OTP). Validate tokens, identity,
expiry, single use, return destinations and resend limits on the server. Preserve
pending locks, field errors, entered values on recoverable failures and accessible feedback.

Restaurant/admin operational prototypes still have their own isolated journals and
fixtures; authentication screens no longer use them. Country, currency and provider
catalogues are reference data, not saved accounts. Persisted theme/haptics preferences
remain intentional user settings.

Live mailbox delivery, Google OAuth, assistive technology and real-phone haptics must
be tested separately before a production release.

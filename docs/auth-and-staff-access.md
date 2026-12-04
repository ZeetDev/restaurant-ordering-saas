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

On **Your team**, enter each person's name, select their panels, and choose
**Create staff access**. Email is optional for restaurant-managed staff. Copy the
generated username and setup code privately. Staff open `/staff-setup`, enter
those details, and choose their own password. The code expires after 24 hours,
works once, and is stored only as a hash. Its plaintext is available only when
generated. Use **Admin → Staff → Access** to replace or revoke a code, or reset
staff access. Resetting immediately closes the staff member's existing sessions
and requires a new password setup. Login and setup attempts are limited.

Staff sign in using their username and password, independently of owner email
accounts. Staff with multiple panels can switch between them in the sidebar,
and later sign-ins return to their last permitted panel. Changes to panel access
are checked against the current staff record. Existing email invitation links
remain compatible until an owner moves that staff member to username access.
Email sending, email
verification, Google sign-in, and self-service recovery are available through the
connected authentication provider when it is configured.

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

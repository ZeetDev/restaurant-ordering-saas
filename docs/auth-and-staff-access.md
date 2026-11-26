# Authentication and staff access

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

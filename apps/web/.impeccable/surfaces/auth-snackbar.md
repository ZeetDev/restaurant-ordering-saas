# Authentication snackbar feedback

Targets: `apps/web/components/auth/` and the shared root snackbar host.
Mode: Established-system extension for authentication feedback.

## Direction

Replace authentication message banners and validation summaries with the installed
native M3E Snackbar/Sonner API. Keep the existing Material palette, Maple Mono,
control defaults, form composition, and shared haptics. The user's explicit Fluent
Color selection applies to snackbar status icons; native control icons retain
Material Symbols. Reuse the locally licensed SVG assets through `SnackbarIcon`.
No global visual-system or token changes are required.

## Implementation

`SnackbarHost` mounts once in `apps/web/app/layout.tsx`; auth and the showcase share
its native one-at-a-time queue. The shared host now uses the user's top-center
placement and padded Dismiss alignment for long text versus one- or two-line text; see the
shared host refinement in `snackbar-showcase.md` and `DESIGN.md`. Action errors, provider notices, Caps Lock, and
clipboard outcomes use snackbars with an icon and explicit message. Imperative
action feedback updates its own ID; mounted notices use unique emission IDs and
dismiss their own notice on cleanup.

`AuthValidationSummary` uses the shared `FormValidationSummary.onInvalid` hook to
publish a warning with current errors and a “Review fields” action. First-invalid
focus still runs after React commits the inline error descriptions. Active
validation notices update their content and field target as errors change, dismiss
when corrected or unmounted, and do not reappear after dismissal without another
invalid submission. Native inline field errors and their accessible descriptions
remain; an error replaces that field's helper text.

Submission locks, processing labels, resend cooldowns, persistent recovery/result
pages, and authoritative account outcomes remain part of the auth flow. Preview
provider feedback does not start a real provider session. Shared haptics acknowledge
submission taps without claiming account success.

## Verification

Source review accepted the implementation after all three reported findings were
resolved. The implementation run reports 16 passing auth tests and passing focused
lint/format checks. Final web and shared UI TypeScript checks passed.

Before the shared placement refinement, native Chrome inspection at a 960px browser
width verified empty signup submission: bottom snackbar, Fluent warning icon, current messages, Review fields, dismissal,
preserved inline errors, and focus on the country field. Full mobile/desktop, light/dark, keyboard and
screen-reader interaction, text zoom, reduced motion, and real-device haptics remain
unverified. Source checks and accessibility-tree inspection do not establish full
visual or device compliance.

The subsequent shared refinement passed web/shared UI TypeScript, focused ESLint,
Prettier, diff checks, and source review. Desktop Chrome inspection of the showcase
verified top-center multiline placement, padded top-right Dismiss, and an action
footer. Auth-specific top-placement, mobile, and single-line browser checks were
not completed; the earlier signup check does not verify the new geometry.

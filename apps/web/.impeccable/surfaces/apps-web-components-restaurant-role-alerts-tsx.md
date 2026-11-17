---
version: 1
slug: "apps-web-components-restaurant-role-alerts-tsx"
primary_target: "apps/web/components/restaurant-role-alerts.tsx"
related_targets:
  [
    "apps/web/components/admin/admin-settings-overview.tsx",
    "apps/web/components/admin/admin-options.tsx",
  ]
---

# Admin behavior alignment

Mode: Operate. Narrow code-led corrections within the existing Admin and role UI.

Keep the existing DM Sans, semantic colors, pill controls, flat surfaces and responsive shells. First viewport feedback must reflect operational state rather than saved-form state. Alerts belong beside the role's work; they never acknowledge unseen activity or mutate a queue.

Acceptance: role alert switches control real preview-change banners and optional browser sound/notifications without replaying fixtures on hydration; required modifier intent survives removal of its groups; dashboard and settings reflect actual readiness; bill requests immediately lock food while preserving service, preparation and recovery; manual payment references are optional; settled-visit counts exclude partial/open visits; staff activation is the sole offered visit-start rule; category copy describes published preview behavior.

Regression proof covers the reported reproductions, replay, cross-role prices and payment safeguards. Live operations stay disabled. Desktop/mobile capture is required for rendered approval; unavailable capture tools must be disclosed.

## Alert contract

`apps/web/lib/restaurant-alerts.ts` and this component derive optional role feedback from existing browser-local preview changes. The component is mounted in Kitchen, Floor and Cashier shells. Six saved event switches cover accepted Kitchen arrivals, independent Kitchen attention, Floor ready food, Floor service requests, Cashier bill handoffs and Cashier counter tokens. New-order sound means Accepted arrivals in Kitchen; turning it off must not mute Kitchen attention. Floor ready reminders use the saved interval.

Master sound, volume, event flags and station preferences govern delivery. Browser sound/notifications require the explicit Enable browser alerts action; in-app banners remain optional. Permission denial and audio failure preserve work. Hydrated baselines, remounts and duplicate revisions do not replay seeded events; disabled-event snapshots are consumed. Inactive/locked/offline station views suppress delivery. Resolved records leave the banner list. Banner dismissal never acknowledges shared New markers or changes a queue.

## Completion evidence and limits

The complete behavior increment passed 191 tests, including 12 new behavior cases, web TypeScript, scoped ESLint, Prettier and `git diff --check`. Twelve affected routes returned HTTP 200 without the route error boundary; three correction routes were rechecked. The detector ran once with `[]` in `apps/web/.impeccable/review/admin-behavior-detector.json` and was not rerun.

The reviewer returned **ship for three scored code/static fixes only**: published-visible-menu readiness, independently gated Kitchen attention sound, and the required-intent control's disabled/recovery behavior. All three findings are resolved; no code changed after that correction batch. This does not establish rendered approval of this component or the whole Admin surface.

Computer Use listed native surfaces, but active-URL confidence policy stopped local Chrome selection before browser input or permission actions. Its completion summary was sent. Current desktop/mobile captures, keyboard/interaction approval, physical sound and browser notification delivery remain unverified. The earlier Google Fonts network-blocked production build was not rerun. Preview mode remains enabled, and live authentication/sync/provider/public QR dependencies remain separate. Incumbent `DESIGN.md` and its pre-existing legacy-format/missing-sidecar drift remain untouched. Durable contracts and verification scope are in `docs/admin-behavior.md`.

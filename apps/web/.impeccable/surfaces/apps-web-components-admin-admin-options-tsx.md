---
version: 1
slug: "apps-web-components-admin-admin-options-tsx"
primary_target: "apps/web/components/admin/admin-options.tsx"
related_targets:
  ["apps/web/components/admin/admin-import.tsx", "apps/web/components/admin/admin-tables.tsx"]
---

# Admin menu setup and tables

Scope: Penpot Admin 04 Options & Add-ons, 05 Menu Import / Upload, 06 Tables & QR Setup. Operate mode. Extend the existing Admin shell. No identity changes or new raster assets.

## Direction contract

THESIS: Make restaurant configuration reviewable before changing the shared preview. Accepted orders and active visits retain their operational state.

OWN-WORLD: Inherit DESIGN.md, shared staff components, semantic themes, DM Sans, pill controls and flat panels.

STORY: Choose a dish, configure and test simple groups; upload CSV, fix rows and explicitly publish; search tables, edit seating/area, and inspect permanent table QR identity.

FIRST VIEWPORT: Options pairs an item/group rail with an editable group and selection preview. Import shows template, file and row review in task order. Tables places search/status/area controls above selectable table records and a QR detail panel. Mobile stacks panels and keeps controls at least 44px.

FORM: User-pinned Penpot compositions, code-led extension; seed key not applicable. Use actual shared fixture counts. Modifier configuration remains an Admin selection preview until guest modifier checkout is implemented. QR assets are explicitly local preview links, never active visit identifiers.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

Exit: three connected preview screens, validation and recovery, shared journal persistence, focused tests and source review; disclose unavailable visual evidence. Global design files stay unchanged.

## Completion evidence

- Implemented the three connected Admin preview screens plus QR print and isolated public preview routes. Options support group rules, option prices/defaults/order and selection testing. CSV supports bounded parsing, per-row correction/inclusion, explicit review and atomic confirmed publishing. Tables support filtering, seating/area setup, real PNG QR encoding, download and print.
- Shared revision-checked journal commands preserve accepted orders and operational visit/payment state. Unfinished option/import work remains in the Admin provider; it is not durable until saved/published. Modifier guest checkout remains deferred, and QR links contain restaurant/table identity only and cannot start an order or visit.
- Reused shared controls, surfaces, dialogs, notices, activity records and animated numbers. Added no static raster assets; runtime QR provenance is the `qrcode` encoder and displayed preview URL. Preserved global `DESIGN.md` and `.impeccable/design.json`.
- Passed 119 regression checks: Admin 28 (13 setup), shared restaurant preview 31, activity 14, Floor orders 5, Cashier 25 and Kitchen 16. Final web typecheck, scoped ESLint, Prettier and `git diff --check` passed. Five new routes returned HTTP 200 with one `h1`. Detector returned `[]`; finish review confirmed all three source findings resolved.
- Strict rendered verdict remains **recapture**, without whole-surface approval. Native fallback observed Options, Import empty state and Tables at 960px in the user's dark theme, with contained top layouts and visible route headers. No valid current screenshot files establish the 390px/1440px matrix. Modal/print visual, exact light-theme and full keyboard verification remain outstanding. Browser host was unavailable and native capture controls were unreliable.
- [Admin setup documentation](../../../../docs/admin-setup.md) records behavior, recovery, implementation boundaries and verification limits.

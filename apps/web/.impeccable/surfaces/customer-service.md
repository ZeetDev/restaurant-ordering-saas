---
version: 1
slug: "customer-service"
primary_target: "apps/web/components/customer/customer-service-screen.tsx"
related_targets: ["apps/web/data/static/customer-service.ts", "apps/web/lib/customer-service.ts"]
---

# Customer service

Scope: `/r/[restaurantSlug]/request-service`. Mode: Operate.

## Direction contract

THESIS: Help a guest choose what their table needs and communicate it clearly to staff.

OWN-WORLD: Preserve the established DM Sans, themed semantic colors, 20 px surfaces,
pill actions, and 820 px shell. Warm transparent object illustrations extend the
existing food artwork rather than creating a new brand system.

STORY: Choose assistance or a table essential, optionally add a short note, and show
the resulting request to a staff member. Online service requests are unavailable;
never imply delivery or staff notification. Keep drafts during client navigation.

FIRST VIEWPORT: Compact existing restaurant/table header; 24 px welcoming title;
concise availability explanation; illustrated full-width staff option followed by a
two-column essentials tray and a compact cleaning row. A fixed primary action sits
above the existing bottom navigation. The message field follows the choices with
visible labeling and a small counter.

FORM: Featured assistance plus illustrated essentials, chosen directly under the
user's explicit full creative freedom. Surface seed 92bfc8f2, grounded composition
4; no external catalog/quality-bar boards were available. Code-led implementation
uses generated assets, not a generated screen comp. Native radio selection has
restrained 200 ms feedback and respects reduced motion.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

Constraints: retain all six service IDs and incoming request links; use local image
assets; handle unavailable imagery; verify all customer viewport sizes, dark/light
themes, keyboard/focus, 200 percent text zoom, draft preservation, and the in-person
presentation path. Do not introduce a backend or claim a request was sent.

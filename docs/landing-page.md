# Landing page

Mode: Persuade. Route: `/`. Audience: food-business owners considering QR ordering
and coordinated restaurant service. Primary action: set up the business. Sample
restaurant navigation remains restricted to explicit preview deployments.

## Direction contract

THESIS: You make the food; Table Service connects the work around it. Explain the
product through a food-business story, with important capabilities visible as people scroll.

OWN-WORLD: Existing native Material 3 Expressive, semantic tonal surfaces, Roboto
Flex type roles, native rounded controls, and individually illustrated PNG stickers.
The global visual system in DESIGN.md remains authoritative and unchanged.

STORY: Guests scan and order; kitchen and floor serve; cashier settles. Owners can
inspect setup, ordering, service, billing and team features before creating an account.
Clearly distinguish preview workflows from activated operations.

FIRST VIEWPORT: Centered benefit headline, a one-sentence product explanation and
setup action. A standalone illustrated food
counter anchors the illustrative menu/team previews. On phones the counter leads
one full-width menu preview; the team sample appears at `sm` and wider. The full
guest → kitchen/floor → cashier workflow remains visible in the story below.

FORM: User-selected reference structure: the BizDine restaurant story and Bankyz’s
restrained, varied composition, translated into the established native M3E world.
Code-led; no approved raster comp. Native Material feedback, no entrance delay.
Scroll sequence: business → guest order → kitchen/floor → bill → owner controls → setup.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Implementation boundaries

- All reusable copy and illustrative restaurant data stay in `data/static/public-site.ts`.
- Native Button, Card, Badge, Accordion and Icon imports; no control restyling.
- Haptics: deliberate primary-action taps and selections through the shared adapter;
  persisted off preference, reduced-motion suppression, silent unsupported fallback.
  Safari switch overlays are not used because they redispatch untrusted clicks.
- The page sends no operational actions and does not enable live ordering or payment.

## Reference decisions

The user rejected the earlier dark split hero, dominant colored sample panel and
accordion-only feature presentation. Replace that entire composition. Use broad,
quiet surfaces and make feature coverage visible. Reserve disclosure for FAQs.
Keep individual stickers connected to the food business, ordering, preparation
and billing rather than placing one illustration inside an oversized demo panel.
Preserve saved light/dark/color choices; provide an explicit mode control.

Do not copy the references’ invented partner logos, testimonials, sales numbers,
pricing, bank imagery or claims. Current operations remain preview-only.

## Implementation and verification — 2026-11-15

The source implements a centered hero, standalone food-counter sticker, illustrative
menu/order samples, three visible service steps, six capability groups, setup steps,
FAQs and a closing setup action. FAQs alone use disclosure. Primary actions and FAQ
selection reuse the shared haptics adapter; the footer exposes a light/dark control.
Preview access stays deployment-gated; the FAQ and footer retain availability context.

User-requested cleanup: remove the hero preview note, the illustrative-visit caption
and the feature-section activation note. Keep those areas free of replacement
disclaimers. Haptics settings live in the design-system theme customizer at
`/design-system/m3e` and `/design-system/colors`, not on the landing page. Haptics
default to on; a saved off preference remains effective across routes and reloads.

Header navigation uses text links for the story, features, pricing and FAQs, with
Sign in as its only button. The hero pairs Set up your business with See how it
works, which opens the story section and animates its Material arrow on hover,
keyboard focus or press using native motion tokens, with reduced-motion support.
Pricing links to the visible Pricing coming soon note beside the FAQ, as selected
by the user. No plan names or prices have been invented.

At source level, the composition follows the existing M3E system: direct native
imports, supported variants, semantic surface/type roles, local food imagery and
page-level responsive placement. This surface introduces no new visual system.
`PRODUCT.md`, `DESIGN.md` and `.impeccable/design.json` were preserved.

- Full lint, typecheck, Knip, build, changed-file formatting and all five haptics
  tests passed before the final two source-review fixes. After adding the hero
  preview qualifier and removing redundant eyebrow labels, the final build,
  targeted lint and changed-file formatting passed.
- After the requested cleanup, the landing route returned HTTP 200 with the marked
  captions and landing haptics control absent. `/design-system/m3e` returned HTTP
  200 with the shared haptics toggle and tap-feedback sample present. Targeted lint,
  typecheck, formatting and five haptics tests passed, including the default-on
  preference check. All four landing sticker URLs previously returned HTTP 200.
- Four generated landing PNGs contain alpha, transparent padding and embedded
  generation prompts. The asset-only light/dark contact sheet was reviewed at
  `.impeccable/review/landing-stickers-light-dark.png`; numeric checks are in
  `.impeccable/review/landing-asset-report.json`. The three existing menu photos
  received origin metadata only; decoded-pixel SHA-256 values matched `HEAD`.
- The detector ran once on the rebuilt source and returned `[]`. Source review
  found no definite functional blocker, confirmed both requested fixes resolved
  and confirmed the phone composition adaptation in source.

Finish verdict: **recapture** solely because the browser host was unavailable and
rendered page captures could not be obtained. This is a limited source-review
verdict, not visual approval. Mobile/desktop rendering, page-level light/dark
appearance, contrast, keyboard focus, text zoom and real-phone haptics remain
unverified; the asset contact sheet does not establish those checks.

# Native shadcn M3E

Installed from [Crysta1221/shadcn-m3e](https://github.com/Crysta1221/shadcn-m3e/tree/98f011bc8e5932be4d5199419f69d224c936c3aa), commit `98f011bc8e5932be4d5199419f69d224c936c3aa`, 2026-11-14. Manual installation follows the [upstream guide](https://shadcn-m3e.crystaworld.dev/docs/installation). LICENSE and NOTICE remain alongside this file.

All installed library modules, including image-theme extraction, remain under `packages/ui/src/components/m3e/`. Import native components directly from `@workspace/ui/components/m3e/*`. There are no root Button, Badge, Tabs, Accordion, Carousel, Text, Notice, Surface, or sizing adapters.

The user explicitly requested native M3E dimensions, variants, typography, padding and spacing. Do not recreate the removed product token scale or override native control presentation. The global CSS only imports the system, scans workspace sources, establishes base colors and respects reduced motion.

Business behavior under `@workspace/ui/behavior/*` composes native controls for activity acknowledgements, numeric animation, form focus, password visibility, quantities, character counts, time and payment data. Application layouts under `apps/web/components/layout` retain route semantics and responsive placement without duplicating common primitives.

Local source adaptations include monorepo imports/exports, Next.js client boundaries, strict TypeScript correctness, reduced-motion behavior, calendar focus and long-dialog recovery. Native popup action sizes are restored. The existing next-themes appearance store handles light/dark/system; M3ThemeProvider persists the full color scheme and synchronizes browser tabs. The upstream node-vibrant image extension includes request ordering and object URL cleanup. The root boot script restores cached, validated color roles before hydration and migrates legacy preset selections.

The registry configurations point to the M3E namespace and class helper. Keep source updates pinned, preserve LICENSE/NOTICE, and review imports, Next.js boundaries, correctness fixes and required dependencies before updating. Reverting a migration must include callers, sources, config, manifests, lockfile and docs coherently; never clear carts, visits or payment/activity state to change appearance.

Validate with `pnpm check`, `pnpm test:preview`, `pnpm test:activity`, `pnpm build`, and the documented guest viewport/state matrix. Run `pnpm --filter @workspace/ui gen:icons` after adding Material symbol names and `check:icons` to verify. The icon scanner supports formatted TypeScript data.

The native gallery is `/design-system/m3e`; legacy product galleries redirect there. Checkout feedback previews remain under `/design-system/checkout`. Source checks do not establish visual or screen-reader correctness.

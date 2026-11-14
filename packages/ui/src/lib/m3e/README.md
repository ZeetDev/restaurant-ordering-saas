# shadcn M3E integration

This directory contains the locally installed Material 3 Expressive foundation for
`@workspace/ui`. The application uses it as its shared visual system. Product wrappers
preserve existing component APIs and business safeguards while using M3E presentation.

## Provenance

- Upstream: [Crysta1221/shadcn-m3e](https://github.com/Crysta1221/shadcn-m3e).
- Installation reference: [official installation guide](https://shadcn-m3e.crystaworld.dev/docs/installation).
- Installed: **2026-11-14**, from the upstream `main` snapshot.
- Snapshot commit: [`98f011bc8e5932be4d5199419f69d224c936c3aa`](https://github.com/Crysta1221/shadcn-m3e/tree/98f011bc8e5932be4d5199419f69d224c936c3aa),
  recovered from the downloaded GitHub ZIP archive comment.
- Upstream license and attribution files are retained alongside this README:
  [LICENSE](./LICENSE) and [NOTICE](./NOTICE). Preserve both when copying or updating
  the library, including the third-party attributions in NOTICE.

The component and shared foundation source was copied by the manual installation
approach into this monorepo's shared UI package. This is a source installation, not
an independently versioned npm package. The upstream docs site, demos, and reference
implementations are not application runtime dependencies.

The optional image-theme extraction feature was not installed. In particular, there is
no installed `vibrant.ts` image extractor or `node-vibrant` dependency. Color generation
still exposes the upstream scheme vocabulary; a type or comment mentioning an image
scheme does not mean the optional extraction feature is enabled.

## Local layout

| Source responsibility                                                            | Installed location                                                     |
| -------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| M3E component library                                                            | `packages/ui/src/components/m3e/`                                      |
| Color generation, baseline, shapes, and class utility                            | `packages/ui/src/lib/m3e/`                                             |
| M3E tokens and utilities                                                         | `packages/ui/src/lib/m3e/m3e.css`                                      |
| Generated baseline and spring tokens                                             | `packages/ui/src/lib/m3e/m3e.generated.css`                            |
| Product imports, aliases, fonts, operational colors, and reduced-motion override | `packages/ui/src/styles/globals.css`                                   |
| Existing product component adapters                                              | `packages/ui/src/components/`                                          |
| App appearance and color preference integration                                  | `apps/web/components/theme-provider.tsx`, `apps/web/components/theme/` |
| Icon bundling script                                                             | `packages/ui/scripts-m3e-icons.mjs`                                    |

The shared package exports `@workspace/ui/components/m3e/*` for explicit library
imports. Import library primitives directly from this namespace; redundant root
re-export files have been removed. Product paths such as
`@workspace/ui/components/button`, `tabs`, and `accordion` remain the preferred
entry points where an adapter adds loading locks, product sizing, or other behavior.
Activity, quantities, domain badges, and restaurant shells remain shared product
components. The complete installed M3E library remains available.

Both registry configurations target the M3E component namespace and its `cn` helper.
The Base UI/Maia foundation and `@m3e` registry settings are required by M3E; the
unused Hugeicons/menu-style settings, old font assets, and duplicate utility helper
are removed. Password visibility uses bundled Material Symbols.

The global stylesheet imports Tailwind CSS v4, the animation/shadcn styles, locally
installed Roboto Flex and JetBrains Mono variable fonts, and then the M3E stylesheet.
Do not import a second full theme into an individual route.

## Monorepo installation decisions

The manual installation placed the library in `packages/ui` so guest, staff,
administration, and design-system pages share one implementation. Dependencies belong
to that package and are recorded in its manifest and the workspace lockfile. They include
Base UI, Material color utilities, the variable fonts, and the libraries required by
the copied component set.

Local adaptations to retain during updates:

1. Imports were rewritten to the shared package's real relative paths rather than the
   upstream app's aliases.
2. Interactive modules and product adapters carry the client boundaries needed by
   Next.js React Server Components. Do not remove them by copying a source file blindly.
3. Strict array/index handling was hardened for this workspace's TypeScript settings.
4. Product wrappers retain their public variant/size APIs and action-processing behavior.
   Buttons use the product 40/44/48/52/56 px height scale, with 48 px as the default,
   and preserve loading width, disabled interaction, `aria-busy`, and loading labels.
   Imported compact M3E components still require at least a 44 px product hit target.
5. Existing semantic and restaurant CSS names map to M3 roles. Supplemental success and
   warning colors remain in the shared stylesheet with light and dark values.
   Native secondary/on-secondary stays distinct from the tonal
   secondary-container/on-secondary-container pair used by product selections.
6. Existing activity storage, record revisions, audience isolation, and explicit
   acknowledgement remain product behavior. M3 notification badges do not replace them.
7. The existing bottom navigation and role shells retain their routing and responsive
   behavior while using the shared theme. Guest ordering keeps its 820 px maximum shell.
   Tab triggers inherit the product list size, with xs/sm clamped to a 44 px minimum.
   Sidebar and retained motion aliases use M3 spring/easing tokens.

The application deliberately uses its existing `next-themes` integration for
light/dark/system appearance. Its storage key is `restaurant-color-mode`.
`M3ThemeProvider persist={false}` owns M3 scheme, motion, and shape values; the app's
`restaurant-color-theme` store owns the saved color choice. Do not add the library's
standalone `ColorModeProvider` or another persistent M3 provider around the same app.

Stored color IDs are maintained for compatibility. The existing `achromatic` ID
selects the purple baseline; other supported IDs select tonal-spot schemes from their
seed. The current mapping sets expressive motion and shape scale 1. Static baseline
CSS remains available before client theme synchronization.

## Updating or adding components

1. Read the current upstream installation guide and compare against the recorded commit.
   Record the new exact SHA and install date. Review LICENSE and NOTICE changes too.
2. Compare upstream changes with the local adapters and boundary/import changes above.
   Apply source changes in the shared package; preserve product loading, activity,
   accessibility, navigation, preview safety, and role-specific behavior.
3. Update required dependencies and the lockfile together. Keep the optional image-theme
   feature excluded unless it is intentionally adopted with its dependencies and UI.
4. Refresh `m3e.generated.css` from the matching upstream generation output when token
   inputs change. Its header identifies it as generated; do not hand-edit its values.
5. Run `pnpm --filter @workspace/ui gen:icons` after adding Material symbol names, then
   `pnpm --filter @workspace/ui check:icons`. Preserve the component/app icon data and
   registry relationship.
6. Refresh root `DESIGN.md`, `.impeccable/design.json`, and any affected visual wording
   in `CUSTOMER_ORDERING_UI.md` so the documented system and implementation agree.
7. Run the applicable checks below and review actual routes in both modes and at the
   documented mobile/desktop widths. Source extraction and HTTP checks do not establish
   visual correctness.

`packages/ui/components.json` currently registers
`@m3e` at `https://shadcn-m3e.crystaworld.dev/r/{name}.json`. A future registry install
must first check the guide, emitted file paths, `components.json` aliases, CSS imports,
dependencies, and client boundaries against this monorepo. Default registry destinations
may conflict with the deliberate `components/m3e` and `lib/m3e` placement or overwrite a
product wrapper. Do not run a bulk registry overwrite without reviewing its output.

Useful checks from the repository root:

```powershell
pnpm --filter @workspace/ui typecheck
pnpm --filter @workspace/ui check:icons
pnpm typecheck
pnpm lint
pnpm knip
pnpm test:preview
pnpm build
```

Use Node 22.18+ for the preview/activity test harness. Run `pnpm test:activity` when
activity behavior or its integration changes. For customer routes, use the full
viewport/state/accessibility matrix in `CUSTOMER_ORDERING_UI.md`. Keep the static
prototype flag and feedback routes accessible, and never verify by sending a real
order, request, bill handoff, or payment.

## Rollback

Keep a reviewable commit or patch of the installation before updating. To roll back a
theme installation or update, revert that complete change coherently: component source,
product wrappers, token imports, app provider wiring, package manifest, lockfile,
configuration, and documentation. Restore dependencies with the matching lockfile,
then repeat build, type, test, and route checks. Reverting only colors or a provider
can leave incompatible tokens and component APIs.

Preserve unrelated work and existing preference IDs. A rollback of presentation must
not alter carts, visits, accepted orders, payment state, activity acknowledgements,
role permissions, or any authoritative business data. No rollback step requires
sending operational commands or clearing user storage.

# Rounds

Started: 2026-12-08 23:58 IST

## Decisions
- Root cause: `linear-gradient` into CSS `transparent` interpolates through transparent black → muddy solid band.
- Fix: same-hue relative-color alpha stops (`rgb(from color r g b / α)`).
- Bleed (`-mx-*`) lives on `ScrollEdgeFade` so the veil sits on the real clip edge.
- Embla progress gates kill false start-edge bands.
- Default width 64px with long soft tip (0.8 → 0.36 → 0.08 → 0).

## Round 1
Focus: kill solid band; soft same-hue fade; correct edges.
Changed: `scroll-edge-fade.tsx`, `carousel.tsx`, home/menu `edgeFade`, `AGENTS.md`.
Measured: computed gradient alphas [0.88,0.42,0.12,0]; pageBg matches first stop `rgb(33,31,38)`; at-rest right-only; mid-scroll left+right.
Stills: `cook/stills/r01/S01-favourites-rest.png`, `S02-favourites-scrolled.png`, `S03-categories.png`.
Side-by-side: not measured (ffmpeg missing).
Critic (fresh): S02/S03 median **95**. Solid band? **No**.
Self score: 94 (not decisive).
Next: soften outer tip per critic.

## Round 2
Focus: critic weakest — outer tip snap.
Changed: width 64; alphas 0.8 / 0.36 / 0.08 / 0; longer soft tip.
Measured: width 64px; alphas [0.8,0.36,0.08,0]; at-rest right-only; mid-scroll both.
Stills: `cook/stills/r02/S01-favourites-rest.png`, `S02-favourites-scrolled.png`.
Side-by-side: not measured (ffmpeg missing).
Critic: round-1 median 95; round-2 tip polish (re-score not run).
Self score: 95 (not decisive).
Next: gate stills; await user approval before ship.

## Round 3
Focus: 64px veiled too much of each card mid-scroll — read as a band.
Changed: default/app width **44px** (same soft alpha curve).
Measured: width 44px; mid-scroll left+right present.
Stills: `cook/stills/r03/S02-favourites-scrolled.png`.
Side-by-side: not measured (ffmpeg missing).
Self score: 96 materials (not decisive).
Next: gate; user approval.

## Round 4 — user feedback
User: color not match bg; glow starts from container not full width.
Changed:
- Default `color="auto"` samples painted backdrop at screen edge (`elementFromPoint`); override via token/CSS.
- Home rails full gutter bleed `-mx-4 px-4` (was `-mx-1`) so veil is flush to shell edge.
- Root cause of mismatch: shell is `bg-surface` (20,18,24); forced `surface-container` (33,31,38) painted a lighter band.
Measured: shellBg==sampled delta≤2; rootLeft=0 rootRight=vw; at-rest right-only.
Next: user visual check.

# Brief: ScrollEdgeFade polish

Target: Make the shared left/right scroll edge fade soft, smooth, and invisible-as-a-band — cards should melt into the page surface instead of sitting under a hard grey strip. Stack: Next.js / React / `@workspace/ui` `ScrollEdgeFade` + `Carousel.edgeFade`.
References: cook/refs/R01.png (broken left band on favourites), R02.png (hard cut favourites), R03.png (hard cut categories) — quality floor to beat.
Bar: composition 94 | light/tonality 95 | color 96 | materials 94 | detail 92 | motion 8/10 (opacity/presence only). Soft multi-stop mask fade; no muddy transparent mix; correct show/hide at rest.
Calibration offset: none yet. User already rejected solid-band look.
Rules: Native M3E tokens for fill color. Mask-based fade (not `transparent` color stops). Match page `surface-container`. No second UI library. No fake scroll. Extra bans: solid slab overlays, purple costume gradients, eyebrow labels.
Time: hard cap 2h. Started: 2026-12-08 23:58 IST.
Usage: normal agent session.
Hardware: local browser screenshots at mobile width.
Deliverable: stills S01 favourites (at rest + scrolled), S02 categories — soft right fade at rest, soft left when scrolled; no video.
Permissions: download no, push no, publish no.
User's words: "take time and properly show the component undertsnd becasue currntly it's not properly seted ok so make it amazing and perfect"
Direction: Mask + soft ease falloff; widen ~52px; Embla progress gates.

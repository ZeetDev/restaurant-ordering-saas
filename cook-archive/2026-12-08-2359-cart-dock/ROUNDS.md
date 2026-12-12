# Cook ledger: Guest cart floating dock

Started: 2026-12-08 23:29 IST
Time: floor none | cap 1.5h
Bar: composition 92 | tonality 90 | color 90 | materials 92 | detail 90 | motion 8.5/10
Calibration offset: none yet
Usage: normal session
Gate: stills approved [no] | final render [not started]
Best so far: none

## Decisions

- [23:29] Archive sold-out cook to cook-archive/2026-12-08-sold-out-cards; start Direction A floating dock.
- [23:29] Defaults: 1.5h cap, cart strip only, stills deliverable, native M3E.
- [23:29] Pass cart preview dishes into CustomerBottomBar for AvatarGroup thumbs (max 3 + overflow).

## User feedback inbox

- [23:28] "make this bottom bar design amazing..." | round 1 | open
- [23:29] "ok go ahed and build it ok" | round 1 | open

---

## Round 01

Time: 23:29 to 23:37 IST | total elapsed ~8m
Focus: Direction A floating dock first build
Changes:
- Elevated dock with AvatarGroup thumbs, SlidingNumber count, View cart CTA
- Enter motion (reduced-motion safe)
- Wired previews from home + menu via getCustomerCartPreviews
Stills: cook/stills/r01/
Critic median (1 fresh critic): comp 88, tonality 84, color 87, materials 85, detail 86
Top gaps: weak elevation, serif +N, crowded 3-thumb stack
Stop check: bar no | stills approved no -> round 2

## Round 02

Time: 23:37 to 23:40 IST | total elapsed ~11m
Focus: tonality + materials + composition from critic
Changes:
- inverse-surface dock + elevation-3 (snackbar lift above nav)
- Max 2 thumbs + overflow badge in DM Sans / primary-container
- Stronger tonal CTA on inverse dock
Stills: cook/stills/r02/S02-overflow.png
Own score (logged): composition ~92, tonality ~91, materials ~90
Gate: send stills to user
Stop check: bar nearly | stills approved no -> wait approval while monitoring

## User feedback inbox

- [23:39] "could you pelase put this outsode of the bottom bar" | round 3 | open

## Round 03

Time: 23:39 IST
Focus: float cart dock above nav, outside footer chrome
Changes:
- Dock uses absolute bottom-full over the nav (not stacked inside footer)
- Footer overflow-visible so the dock is not clipped

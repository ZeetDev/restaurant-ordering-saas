# Cook ledger: Sold-out menu browse cards

Started: 2026-12-08 23:04 IST
Time: floor none | cap 1.5h
Bar: composition 90 | clarity 95 | color 90 | materials 90 | detail 90 | motion n/a
Calibration offset: none yet
Usage: normal session
Gate: stills approved [yes, 2026-12-08 23:11] | final render [not started]
Best so far: round 2, `cook/stills/r02/`

## Decisions

- [23:04] Skip intake Qs; brief already answered by chat. Small UI job, 1.5h cap.
- [23:04] No external refs; improve incumbent sold-out (red text only) with M3 Badge + muted image.
- [23:04] Color alone banned for meaning: destructive Badge with icon + muted photo.
- [23:07] Put Sold out Badge in the action slot (not meta) so layout matches plus/quantity and stays clear on grid.

## User feedback inbox

- [23:04] "make this sold out card design bit more good and clearer ok" | round 1 | open
- [23:08] "background color is not looks good and not match with theme pelase fix this and do something else ok" | round 2 | done, proof: cook/stills/r02/

---

## Round 02

Time: 23:08 to 23:10 IST | total elapsed ~6m
Focus: remove mismatching sold-out card fill, because user rejected the maroon/error tint.

Changes:
- Same `bg-surface-container-low` as available cards
- Quiet `border-outline-variant` only
- Stronger photo mute (opacity + grayscale)
- Keep destructive Sold out Badge in the action slot + muted title/price

Stills: `cook/stills/r02/S01-grid.png`
Stop check: stills approved [no] -> gate
Next focus: user approval

---

## Round 03 (ship into place-order)

Time: 23:11 IST
Focus: roll approved browse cards into live customer place-order surfaces.

Changes:
- Shared `customer-menu-browse-card` used by menu grid/list and home favourites
- Design-system showcase imports the same cards
- Cart / item detail / checkout keep their own compositions (not browse tiles)

---

## Round 01

Time: 23:04 to 23:08 IST | total elapsed ~4m
Usage: not readable
Focus: S01/S02 clarity, because plain red text was easy to miss and looked like a broken action.

Changes:
- Dim + slight grayscale on sold-out dish photos
- Soft `error-container` card tint
- Muted title and price
- M3 destructive Badge with block icon in the action slot (replaces plus)
- Accessible name includes “sold out”

Stills: `cook/stills/r01/` | Side by side: not measured (no prior approved ref)

Scores, eyeballed: own only (no fresh critic this round)

| Shot | Comp | Clarity | Color | Materials | Detail | Motion | vs last |
|---|---|---|---|---|---|---|---|
| S01 grid | 88 | 92 | 88 | 90 | 88 | n/a | first |
| S02 list | 88 | 93 | 88 | 90 | 88 | n/a | first |

Own score (logged, never decides): clarity ~92, still short of 95 bar
Measured: not measured
Not checked: side-by-side script, external critic
Top gaps:
1. Tint may read strong on some themes — watch if it feels alarming
2. Need user eye on stills before shipping

Progress note sent: 23:08
Stop check: bar [near] | floor n/a | stills approved [no] | final checked [no] -> gate
Next focus: user feedback on stills

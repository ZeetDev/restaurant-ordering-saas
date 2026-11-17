# Application review fixes

Addressed the three findings in the [11 November application review](../../application-review-2026-11-11.md). Login screens and the design-preview operating mode remain unchanged. Existing unrelated changes were preserved.

## Changes

- **Floor modifiers:** the shared Floor item renderer accepts structured accepted-order lines. Saved size and add-on labels now appear in Table Visit Detail, Ready to Serve, dashboard order views, bill review and manual-order success. Historical rows without structured lines retain their existing summary/image fallback. Accepted prices, quantities, line identities, notes and activity revisions are unchanged; no current-menu lookup reconstructs accepted options.
- **Large-text reflow:** Admin grids explicitly constrain their columns, metric content can stack, long controls wrap, and the totals section adapts to its available width. Cashier header badges wrap and grow; summary/main columns adapt to container space, including enlarged text. The shared staff heading allows its text column to shrink within the header. Content remains visible rather than being clipped to conceal overflow.
- **Completed-visit references:** View your orders is now the primary action beside Finish visit. It opens orders bound to that same completed visit without resetting it. Updated copy explains how to find the references. Finish visit retains its existing explicit privacy/reset behavior.

## Verification

- All **220 existing automated tests passed**, with no failures or skips. These cover synchronization, visit privacy, payments, activities and role commands. [Test log](tests.log).
- Production build passed, with fresh compilation and TypeScript checking. Workspace formatting, lint, Knip and TypeScript passed. An initial build exposed a malformed generated `.next/dev/types/validator.ts`; removing that generated artifact allowed regeneration/verification. No source file was removed. [Build log](build.log), [workspace checks](check.log).
- A real preview checkout with **Large + Cheese**, the note “Fix check: no onion” and a **₹460.50** total was submitted and advanced by Kitchen to Ready. Floor detail and the searched Ready to Serve board displayed the same saved options. Historical sample delivery rows still rendered. [Modifier evidence](modifier-proof.json), [mobile delivery screenshot](ready-options-mobile.png).
- The completed-visit action opened the original paid **₹397.50** order/reference. Keyboard activation worked, and Finish visit returned the guest to the unbound table state. Completion fit all six supported widths, 360–1440px, and the 390px enlarged-text sample. [Completion evidence](completion-proof.json), [viewport evidence](customer-viewports.json), [completion screenshot](completion-mobile.png).
- Checked affected staff/customer routes on desktop and mobile for load failures, page errors, broken loaded images and document overflow. Admin/Cashier enlarged-text reflow was checked at phone, tablet and desktop widths. [Final browser checks](final-checks.json).

These are preview UI fixes. No real restaurant operation, payment or hardware command was sent. Cross-device server synchronization, authentication, live recovery, payment-provider integration and physical-device accessibility remain outside this change.

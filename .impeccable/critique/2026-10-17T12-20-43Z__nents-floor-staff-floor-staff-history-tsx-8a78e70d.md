---
target: Floor History page
total_score: 27
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 2
target_identity: "file:D:\\PROJECTS\\PERSONAL\\restaurant-ordering-saas\\apps\\web\\components\\floor-staff\\floor-staff-history.tsx"
target_fingerprint: "sha256:4041efd74f501c9b40b4ecd1af334674db6a57fa30b2386af212fb3466b5de2b"
target_path: "D:\\PROJECTS\\PERSONAL\\restaurant-ordering-saas\\apps\\web\\components\\floor-staff\\floor-staff-history.tsx"
timestamp: 2026-10-17T12-20-43Z
slug: nents-floor-staff-floor-staff-history-tsx-8a78e70d
---
Method: dual-agent (A: /root/ux_assessment · B: /root/evidence_assessment)

## Design Health Score

| # | Heuristic | Score | Key issue |
|---|---|---:|---|
| 1 | Visibility of System Status | 2 | Counts and chips are clear, but loading, connection, and export feedback are absent. |
| 2 | Match System / Real World | 4 | Table, visit, request, handoff, and staff language match floor operations. |
| 3 | User Control and Freedom | 3 | Filters, removable chips, reset, pagination, and collapsible details are clear. |
| 4 | Consistency and Standards | 3 | Shared components are used well, with some terminology and outcome drift. |
| 5 | Error Prevention | 3 | Constrained inputs and invalid-range handling help, but export scope is implicit. |
| 6 | Recognition Rather Than Recall | 2 | Mobile hides the selected sort state after the user changes it. |
| 7 | Flexibility and Efficiency | 3 | Strong filtering and export, but no persisted/shareable query or direct page jump. |
| 8 | Aesthetic and Minimalist Design | 3 | Calm grouping, though the matching count is repeated too often. |
| 9 | Error Recovery | 2 | Date and no-match recovery exist; data, connection, and export failures do not. |
| 10 | Help and Documentation | 2 | Desktop guidance helps, but useful explanation disappears on mobile. |
| **Total** |  | **27/40** | **Acceptable; significant improvements remain.** |

## Design Specificity Verdict

The page feels authored for restaurant floor operations rather than copied from a generic SaaS dashboard. Its record types, table and visit identifiers, cashier handoffs, and expandable service context are credible and useful. The visual composition is still conventional admin UI, but the content model gives it product character.

The deterministic scan returned `[]`: zero findings in `apps/web/components/floor-staff/floor-staff-history.tsx`. This means the component avoids the detector's known mechanical anti-patterns; it does not invalidate the workflow, semantics, and accessibility issues found in the UX pass. No reliable visual overlay or screenshot is available because the session exposed no browser surface. The live route did return HTTP 200 and contained the expected Service record and Activity log content.

## Overall Impression

This is a strong static prototype with a trustworthy ledger concept, good progressive disclosure, and a deliberate responsive structure. The biggest opportunity is to make state and audit meaning unmistakable under service pressure: staff should always know the active sort, whether data is current, what an amount means, and whether an export succeeded.

## What's Working

- The read-only role boundary is correct: floor staff can inspect cashier/payment outcomes without being offered payment settlement or visit-closure commands.
- Desktop uses a dense table while mobile switches to readable divided records, preserving scanability rather than shrinking the table.
- Search, layered filters, removable chips, date validation, pagination, and expandable audit context form a coherent lookup workflow.
- Statuses pair text, icon, and semantic tone, and changing numeric values retain screen-reader-readable static values.

## Priority Issues

### P1 — Mobile sort state becomes invisible

**Why it matters:** After selecting Oldest first, the compact trigger still reads Sort, and sort is omitted from the active chips. A busy staff member can misread chronology and draw the wrong handoff conclusion.

**Fix:** Keep the selected sort label visible in the mobile trigger or expose it as explicit removable state near the result count.

**Suggested command:** `$impeccable adapt`

### P1 — Operational edge states are incomplete

**Why it matters:** The component handles invalid dates and filtered no-results, but not initial-empty history, loading, stale/offline data, retrieval failure, or export success/failure. An empty dataset would currently blame filters, and staff cannot tell whether the ledger is current.

**Fix:** Add distinct loading, true-empty, connection-recovery, data-error, and export feedback states while preserving the current filters and context.

**Suggested command:** `$impeccable harden`

### P2 — Amount and outcome semantics can mislead audit work

**Why it matters:** A canceled order shows ₹260 in the collapsed row even though its details say no charge was added. Recorded / accepted also combines accepted orders with visit-note updates. Those ambiguities are risky during shift handoff.

**Fix:** Label monetary values by meaning, suppress or qualify non-charged canceled amounts, and separate accepted-order outcomes from recorded visit-note outcomes.

**Suggested command:** `$impeccable clarify`

### P2 — Accessibility details miss the project contract

**Why it matters:** The route begins with an h2 instead of a page-level h1, the custom-date error is not programmatically associated with its fields, and the search-clear target is 40 px rather than the required 44 px.

**Fix:** Restore a logical heading hierarchy, connect error text with `aria-describedby`, and make every interactive target at least 44 by 44 px.

**Suggested command:** `$impeccable audit`

### P3 — Repeated result counts dilute hierarchy

**Why it matters:** Matching totals appear in the summary strip, filter state, activity header/range, and found badge. This delays the actual ledger and makes several regions compete as the authoritative status.

**Fix:** Keep one primary count near the ledger, retain only summary metrics that aid decisions, and let the first record enter the viewport sooner.

**Suggested command:** `$impeccable distill`

## Persona Red Flags

**Alex, power user:** The filtering and export path are efficient, but there is no persisted/shareable query, direct page jump, rows-per-page choice, or focus-search shortcut. Previous/next pagination will slow investigations at production scale.

**Sam, keyboard/screen-reader user:** Most controls are semantic and keyboard reachable. The heading hierarchy, unassociated date error, undersized clear target, and hidden mobile sort state create avoidable navigation and comprehension problems.

**Meera, busy floor staff:** She can find a table and scan the ledger quickly, but an invisible sort change or ambiguous canceled-order amount can produce a wrong handoff conclusion. Missing connection and export feedback leave her unsure whether the record is current or successfully shared.

## Minor Observations

- Service record, Find an activity, and Activity log name the same surface three different ways.
- Choosing Custom range with neither boundary creates an active filter that does not narrow results.
- The CSV filename is fixed to `floor-history-2026-10-17.csv` regardless of the selected range.
- Export correctly includes all filtered records rather than only the visible page, but the button does not explain that scope or confirm completion.
- The same matching total is repeated in several regions and could be consolidated.

## Questions to Consider

- Should chronology be the dominant mobile state, with the selected sort always visible beside the result range?
- Is history primarily for quick lookup during service or for shift-end audit/export? That choice should determine how much filter density appears immediately.
- Should canceled monetary values show attempted value, removed value, or no amount at all?

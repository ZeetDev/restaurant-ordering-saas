# Cashier Counter Tokens

Primary target: apps/web/components/cashier/cashier-counter-tokens.tsx
Mode: Operate. Extend the cashier workspace, DESIGN.md and C3 workflow in docs/cashier-payments.md.

Use the Bill Requests list-to-detail composition, tonal status tabs, local food imagery,
24px section gaps, theme-aware borders and payment method tiles with 14px corners.
Waiting, Paid / sent and Needs review separate workflow from unseen activity.
Review quantities, removed/unavailable items, preparation note and revised total with
the guest before explicit receipt verification and payment/order confirmation.
Payment and order creation complete together in preview; pending outcomes lock retry
and create no order until explicitly resolved. Paid tokens cannot be charged again.
The table visit stays open. No real payment, kitchen command or device operation.
Search by token/table/visit, oldest first. Desktop rows become stacked mobile records;
review and payment panels stack below desktop widths. Drafts survive workspace navigation.
Preview fixtures are static; server-authorized availability, atomic payment/order creation,
idempotency, privacy and cross-device activity persistence are required before live use.

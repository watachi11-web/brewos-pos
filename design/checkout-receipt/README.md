# Phase 04 — Checkout & receipt

Open preview.html directly in Chrome. This design demo has no dependencies, requests or persistence. The initial DEMO-001 basket totals ฿225 less ฿15. Reload resets everything. The print button opens the browser print dialog for a marked sample only.

## Mapping to pos.html

- Keep the existing shop colors #143D2B, #F7E9D6 and #F26C21. Use 24px outline icons with text. At ≤780px stack summary and payment, with two method columns. Keep controls in flow so a fixed footer cannot conceal keyboard focus. Test with the mobile bar from #29 present.
- Bind the summary to existing cart quantities, modifiers, discounts and getGrand(). Retain existing rounding, currencies and valid amounts. Whole baht, tender presets and all arithmetic here are fixture-only. Keep setPay, payment shortcut mappings, existing checkout shortcuts and protections. Use recv and change from the confirmed saved.receipt or recovered.receipt, and lastData for reprint. Never read current tender for a previous receipt or expect change from the backend response. Preserve getDisc() and getGrand(). Review fractional baht separately because calcChange uses Math.floor and showSuccess uses toFixed(0).
- Cash shows the amount still needed or change. On error retain inputs, associate the message and move focus to the affected field. Use pressed states on payment buttons. For QR, transfer and card the checkbox illustrates manual confirmation only. Confirm the workflow with the shop before adding a new step. No payment verification, QR generation or provider change is proposed.
- Keep doCheckout, saleBusy, duplicate protection and backend contracts intact. saleBusy prevents duplicate submission. Treat a full edit lock and progress announcement as additional UI work. Require verified, idempotent recovery of the same receipt ID. A definitive failure keeps the basket. On unknown status block new sales and duplicate tender, use refreshSalePending and existing recovery for the original receipt ID. The demo always resolves on the first check. Production must remain pending until confirmed, including reload and cross-tab recovery.
- Only confirmed success opens showSuccess. Preserve full receipt ID, Bangkok date/time, notes, variants, quantities, method and discounts. Include tender/change only for cash. Separate reprintLast from completion. Closing a copy by button or Escape must never call closeSuccess() or clearCart(). Restore focus to the trigger and retain bill B items, variants, member, discount, note, payment method and tender unchanged. Only the new-bill action following confirmed completion may reset this demo. Ctrl/Cmd+P must show only status text outside the confirmed receipt or its copy, including during pending, failure and editing. Do not copy fixture markup or IDs into production. Escape all dynamic text. Print receipt only. Check printer widths on shop hardware.
- Move focus to the outcome heading, restore it on close, preserve dialog semantics, keyboard trap and alerts from #29.

## QA

Chrome headless at 320×568, 390×850, 768×850 and 1280×850 passed the following demo checks.

1. Submit empty cash, verify input focus. Select ฿500 and verify ฿290 change.
2. Expand จำลองผลการบันทึก. Select failure and confirm the basket remains. Switch to unknown result and confirm no print option. Resolve the same demo bill and verify change and print media visibility.
3. Start a fresh sample for each noncash method. Unchecked submission stays on payment. Confirm and verify receipt without cash change.
4. Check horizontal bounds on checkout, pending and receipt, plus uncaught page errors.

5. Set note A before the cash sale. Start DEMO-002, enter note B and ฿1,000, open the last receipt twice. Verify the copy shows DEMO-001, A, ฿500 and ฿290 in print media. Close once with Escape and once with the return button. Verify B summary, note, tender and focus. Items, member and discount are static fixtures. Exercise actual edits during integration.
6. Emulate print media during entry, failure, pending and after closing a copy. Only the status may appear. Chrome print media was tested without a physical print job.

Before integration verify actual payment shortcuts, long localized data, fractional amounts, repeated input, offline and delayed responses, cancellation, recovery across tabs and reload, native zoom, keyboard visibility, VoiceOver/NVDA, Safari/Firefox and thermal print. Use isolated fixtures only. No real sale or device verification in this review. Related #23, #26, #28 and #29.

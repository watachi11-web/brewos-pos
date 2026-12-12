# Phase 04 — Checkout & receipt

Open preview.html directly in Chrome. This design demo has no dependencies, requests or persistence. The fixed DEMO-001 basket totals ฿225 less ฿15. Reload resets everything. The print button opens the browser print dialog for a marked sample only.

## Mapping to pos.html

- Keep the existing shop colors #143D2B, #F7E9D6 and #F26C21. Use 24px outline icons with text. At ≤780px stack summary and payment, with two method columns. Keep controls in flow so a fixed footer cannot conceal keyboard focus. Test with the mobile bar from #29 present.
- Bind the summary to existing cart quantities, modifiers, discounts and getGrand(). Retain existing rounding, currencies and valid amounts. Whole baht, tender presets and all arithmetic here are fixture-only. Keep setPay, payment shortcut mappings, existing checkout shortcuts and protections. Read change from the sale result.
- Cash shows the amount still needed or change. On error retain inputs, associate the message and move focus to the affected field. Use pressed states on payment buttons. For QR, transfer and card the checkbox illustrates manual confirmation only. Confirm the workflow with the shop before adding a new step. No payment verification, QR generation or provider change is proposed.
- Keep doCheckout, saleBusy, duplicate protection and backend contracts intact. While saving, lock edits and announce progress. A definitive failure keeps the basket. On unknown status block new sales and duplicate tender, use refreshSalePending and existing recovery for the original receipt ID. The demo always resolves on the first check. Production must remain pending until confirmed, including reload and cross-tab recovery.
- Only confirmed success opens showSuccess. Preserve full receipt ID, Bangkok date/time, notes, variants, quantities, method and discounts. Include tender/change only for cash. Keep reprintLast and existing new-bill behavior. Do not copy fixture markup or IDs into production. Escape all dynamic text. Print receipt only. Check printer widths on shop hardware.
- Move focus to the outcome heading, restore it on close, preserve dialog semantics, keyboard trap and alerts from #29.

## QA

Chrome headless at 320, 390, 768 and 1280px (height 850) passed the following demo checks.

1. Submit empty cash, verify input focus. Select ฿500 and verify ฿290 change.
2. Expand จำลองผลการบันทึก. Select failure and confirm the basket remains. Switch to unknown result and confirm no print option. Resolve the same demo bill and verify change and print media visibility.
3. Start a fresh sample for each noncash method. Unchecked submission stays on payment. Confirm and verify receipt without cash change.
4. Check horizontal bounds on checkout, pending and receipt, plus uncaught page errors.

Before integration verify actual payment shortcuts, long localized data, fractional amounts, repeated input, offline and delayed responses, cancellation, recovery across tabs and reload, native zoom, keyboard visibility, VoiceOver/NVDA, Safari/Firefox and thermal print. Use isolated fixtures only. No real sale or device verification in this review. Related #23, #26, #28 and #29.

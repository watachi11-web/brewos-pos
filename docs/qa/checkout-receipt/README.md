# Phase 04 checkout and receipts · 13 December 2026

Review branch based on #29 at 367634f. Design reference #30 at 03a3952. The prototype is not shipped. No deployment, live sale or physical printing was performed.

| Chrome viewport | Cash | Manual QR check | Pending | Receipt |
| --- | --- | --- | --- | --- |
| 320×568 | [Cash](payment-320.png) | [QR](qr-320.png) | [Pending](pending-320.png) | [Receipt](receipt-320.png) |
| 390×850 | [Cash](payment-390.png) | [QR](qr-390.png) | [Pending](pending-390.png) | [Receipt](receipt-390.png) |
| 768×850 | [Cash](payment-768.png) | [QR](qr-768.png) | [Pending](pending-768.png) | [Receipt](receipt-768.png) |
| 1280×850 | [Cash](payment-1280.png) | [QR](qr-1280.png) | [Pending](pending-1280.png) | [Receipt](receipt-1280.png) |

Screenshots show the relevant panel or dialog. The 320px receipt scrolls vertically. The print tests use Chrome print media and a simulated afterprint event.

## Results

- [Checkout](checkout.json) exercises the actual POS with intercepted requests. Cash ฿85.25 tendered ฿500 displays ฿414.75 in the panel, receipt and copy. Previously Math.floor displayed ฿414 and toFixed(0) printed ฿415. Two decimal places now display the existing numeric values. getDisc, getGrand, payment codes, request payload and backend arithmetic are unchanged.
- The copy of A was closed with the return button and Escape while B contained two lines, a modifier, edited quantity, linked member, ฿15 discount with reason, note and ฿1,000 tender. Both paths retained the full B snapshot and returned focus. QR, card and transfer use staff prompts without a required checkbox or bank verification.
- During delay, Enter did not duplicate checkout. A definitive failure retained B. A lost reply kept payment disabled across reload and a second tab. An unverified result did not resubmit. Verified recovery acknowledged the identical request and showed ฿779.75 change from the stored receipt. Print media showed only a notice outside confirmed receipts or copies.
- [36 regressions](regression.log), [sale interactions](pos-interactions.json), [variants](cart-readable.json), [layout](pos-experience.json) and [accessibility](pos-accessibility.json) passed. Keyboard navigation ran 41 steps each at [320×568](focus-320-568.json), [320×900](focus-320-900.json), [390×568](focus-390-568.json) and [390×900](focus-390-900.json) under CSS zoom 200%. Oversized cards use a center hit test only.

## Reproduction

Run from the repository root with Chrome and Playwright available. Set PLAYWRIGHT_MODULE to the Playwright module path if needed. Each runner writes to its own default output directory or QA_OUTPUT.

```sh
node --test tests/navigation.test.cjs tests/menu-insights.test.cjs tests/sale-client.test.cjs tests/qa-rendering.test.cjs tests/pos-category-icons.test.cjs
node tools/qa/checkout-receipt.cjs
node tools/qa/pos-accessibility.cjs
node tools/qa/cart-readable.cjs
node tools/qa/pos-interactions.cjs
node tools/qa/pos-experience.cjs
```

Pending checks include native zoom, VoiceOver/NVDA, physical Safari/Firefox, thermal printer width and pagination, and end-to-end verification with a separate staging backend. Synthetic receipts do not certify the live ledger.

## Independent carts in two tabs

[Four Chrome scenarios at 390×850](tabs.json) use two populated carts before A submits. Only A owns the submitted receipt ID. While the result is unknown, A blocks changes to the cart, tender and payment shortcuts. Both tabs block new checkout and can verify the pending ID. B keeps its own basket when A completes normally, when A or B recovers A, and when the original submission is definitively rejected.

The test compares all cart lines and modifiers, member, discount and reason, note, method, total and tender. B has an oat latte at ฿75 with ฿100 tendered, and a ฿5 discount in three scenarios. A stays at ฿85.25 after a pointer click on plus and attempted shortcuts. Unverified checks sent no extra order. The second submit in recovery is the identical request after verification. A becomes editable after resolution.

Cart ownership is held in page memory. Reload preserves the existing shared pending request, but does not restore an unrelated unsaved cart. The backend and sale-client protocol are unchanged.

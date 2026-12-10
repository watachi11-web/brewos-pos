# Cart names and variant controls — Design follow-up

Follow-up to #27: cancel the inherited nowrap/ellipsis rules so names wrap fully. Mobile rows place quantity controls beneath product details. Increment/decrement accessible labels include selected modifier names, with HTML escaping retained.

Validation: 36 selected regression tests passed, 0 failed/skipped. Synthetic Chrome at 320 and 390px: two similar names differing at the suffix, three cart rows including two modifier variants; full names not horizontally clipped, distinct accessible increment labels, Enter increments the focused variant only, no document horizontal overflow.

[320px](cart-readable-evidence/cart-320.png) · [390px](cart-readable-evidence/cart-390.png) · [Results](cart-readable-evidence/result.json)

Reproduce from repo root: `PLAYWRIGHT_MODULE=/path/to/playwright QA_OUTPUT=docs/qa/cart-readable-evidence node tools/qa/cart-readable.cjs`.

No backend or sale arithmetic changed. Safari/Firefox devices, zoom/assistive-technology audit and full ledger QA remain unverified. Draft review only; no merge/deploy requested.

# Phase 03 implementation draft — 8 December 2026

References: #23, #24, #25, #26. Source design commit 42651051c0b06a291ab83ec4aab1103a0124e3ca. Current shop palette preserved.

This first implementation slice adds decorative category SVGs with an unknown-category fallback, aria-pressed state, semantic product buttons, readable names and responsive catalogue/cart/payment layout. Existing category IDs, labels, menu click delegation, ranking and sale controller remain in place. No demo timeout/state model is imported. No merge or deployment approval is claimed.

Validation: 35 selected automated tests passed, 0 failed/skipped (navigation, menu insights, sale client, rendering). Synthetic browser before/after at 320/390/768/1024/1440; document-width overflow check passed, adding a product produces one cart unit at each width. This is not live payment or full E2E validation.

Evidence workspace: outputs/pos-integration-20261208/ (before/after PNGs, check.cjs, result.json). Images use synthetic products. They are not live store screenshots.

Remaining before acceptance: design review of all layouts, category mapping against real catalogue (unknown categories deliberately use generic icon), long cart/modifiers and modal keyboard/focus handling, cash errors, pending/recovery and cross-tab browser E2E, customer linkage and stock-ledger regression with reviewed private baseline, Safari/Firefox, physical iPhone, 200% zoom and assistive technology. Mobile sticky cart summary is not implemented in this slice. This draft is not a complete implementation of every Phase 03 requirement.

## Design review follow-up

Mobile summary now uses renderCart's real count/grand total and focuses the cart panel. It hides while an input or modal is active. Category lookup uses own-property checks with a final generic fallback; inherited-key regression passes. Expanded synthetic browser fixture includes the 9 named food categories plus All and 2 unknown names, 22 products, and 6 populated cart lines at each viewport. These runs do not yet cover distinct modifier variants or discount/note combinations.

Versioned runner: `PLAYWRIGHT_MODULE=/path/to/playwright node tools/qa/pos-experience.cjs` from repository root. Evidence: [mobile populated cart](pos-experience-evidence/populated-390.png), [desktop populated cart](pos-experience-evidence/populated-1440.png), [viewport results](pos-experience-evidence/result.json). The result JSON currently records viewport overflow only; runner assertions additionally check six units and mobile focus transfer. Payment writes are blocked by the fixture.

Previous remaining-work list still applies except that the initial mobile summary is implemented. Modal focus/required modifiers/quantity focus return, full checkout browser E2E and physical keyboard behavior are not certified. Keep Draft; no merge/deploy.

## Release verification — 9 December 2026
Owner explicitly requested merge/deploy. Added modal focus containment, Escape/focus return, quantity-change focus restoration and prevented global Enter checkout while activating a product button. Selected tests: 36 passed, zero failed/skipped. Five viewport checks passed. The real existing sale client was exercised against a synthetic transport: required modifiers and separate variants, discount/note, insufficient cash, definite rejection retaining cart, lost response, reload/second-tab pending protection, unverified recovery without resend and verified recovery using the original receipt all passed. Reproducible runner: tools/qa/pos-interactions.cjs; evidence: pos-experience-evidence/interactions.json. No live payment was submitted.

Release is the tested incremental POS change, not completion of all design roadmap requirements. Physical Safari/Firefox, zoom/assistive technology and a full live stock-ledger audit remain unverified. Source sale-client.js and backend are unchanged. Earlier no-deploy statements describe the draft stage and are superseded by the owner's explicit release instruction on 9 December.

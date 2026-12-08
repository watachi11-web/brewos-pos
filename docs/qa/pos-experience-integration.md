# Phase 03 implementation draft — 8 December 2026

References: #23, #24, #25, #26. Source design commit 42651051c0b06a291ab83ec4aab1103a0124e3ca. Current shop palette preserved.

This first implementation slice adds decorative category SVGs with an unknown-category fallback, aria-pressed state, semantic product buttons, readable names and responsive catalogue/cart/payment layout. Existing category IDs, labels, menu click delegation, ranking and sale controller remain in place. No demo timeout/state model is imported. No merge or deployment approval is claimed.

Validation: 35 selected automated tests passed, 0 failed/skipped (navigation, menu insights, sale client, rendering). Synthetic browser before/after at 320/390/768/1024/1440; document-width overflow check passed, adding a product produces one cart unit at each width. This is not live payment or full E2E validation.

Evidence workspace: outputs/pos-integration-20261208/ (before/after PNGs, check.cjs, result.json). Images use synthetic products. They are not live store screenshots.

Remaining before acceptance: design review of all layouts, category mapping against real catalogue (unknown categories deliberately use generic icon), long cart/modifiers and modal keyboard/focus handling, cash errors, pending/recovery and cross-tab browser E2E, customer linkage and stock-ledger regression with reviewed private baseline, Safari/Firefox, physical iPhone, 200% zoom and assistive technology. Mobile sticky cart summary is not implemented in this slice. This draft is not a complete implementation of every Phase 03 requirement.

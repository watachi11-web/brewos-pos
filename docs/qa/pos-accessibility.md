# POS accessibility follow-up — 10 December 2026

Draft follow-up to #28, based on main 59da1e230f99d14a74f94a2bbc63b52cd4e3ccfa. Not merged or deployed.

Cash received and discount fields have associated labels. Customer, menu search, member search and order notes have persistent accessible names. Payment and discount buttons expose their selected state. Close buttons name their dialog. Warning announcements use alert regions; other notifications use status regions. Each dialog has its own regions so background inert does not suppress its errors. Invalid cash, discount and required-modifier inputs reference their error region and clear the invalid state on input without moving focus. Visual toasts are hidden from the accessibility tree to avoid duplicate announcements.

Payment codes, calculation, validation decisions, API, backend and sale controller are unchanged.

## Verification

- 36 selected Node regression tests passed, 0 failed, 0 skipped; see regression.log.
- Chrome synthetic browser checks passed at 320/390/1280px: accessible names; initial/payment click/F6 selection; dynamic percent/baht label; required modifiers and cash/discount error associations; modal alert outside inert; input focus preserved; Tab/Shift+Tab traps and Escape; product-button focus return; zero page JS errors. No production traffic or sales.
- Existing synthetic sale-controller interaction runner passed: modifiers, discount/note, insufficient cash, definite rejection, lost response, reload, second tab, and verified retry with the same receipt ID. See interactions.json.
- JavaScript parsed and git diff checked.
- Screenshots are **CSS zoom 200% layout simulations**, not native browser-zoom/device/assistive-technology certification. The updated 390px screenshot was visually inspected: products reflow into one readable column and all four action buttons fit in two rows. Assertions at 320/390px verify button bounds, no button content clipping, minimum available card width, and opening/escaping Other with focus restored. At 320px actions stack vertically. Desktop 1280px zoom is a capture only (zoomReflow: null), not an asserted zoom pass. No full zoom acceptance is claimed.

## Reproduce

From repository root, with Playwright installed and Chrome available:

```sh
node --test tests/navigation.test.cjs tests/menu-insights.test.cjs tests/sale-client.test.cjs tests/qa-rendering.test.cjs tests/pos-category-icons.test.cjs
QA_OUTPUT=docs/qa/pos-accessibility-evidence node tools/qa/pos-accessibility.cjs
QA_OUTPUT=docs/qa/pos-accessibility-evidence node tools/qa/pos-interactions.cjs
```

Set PLAYWRIGHT_MODULE to an absolute Playwright module path if not installed in node_modules.

[Results](pos-accessibility-evidence/result.json), [sale-controller results](pos-accessibility-evidence/interactions.json), [320px simulation](pos-accessibility-evidence/css-zoom-200-320.png), [390px simulation](pos-accessibility-evidence/css-zoom-200-390.png).

VoiceOver/NVDA, native browser zoom, physical Safari/Firefox on this new revision, and full WCAG/ledger acceptance remain unverified. Prior owner-reported Safari/Firefox pass must not be assigned to this new revision.

The 1280px screenshot remains local because GitHub blob upload returned an internal error; 320/390px screenshots are included in the PR.

## Design follow-up: zoom reflow

Addressed review comment 7591739315 with available-width CSS grids for actions and mobile product cards. At 200% CSS zoom: cards measure 246px at a 320px viewport and 316px at 390px, replacing narrow columns; all action bounds remain inside the viewport. Existing semantic/keyboard checks and 36 regressions rerun successfully. Native browser zoom, full-page reflow, overlays and AT remain outside this limited result.

## Cart quantity follow-up, 12 December 2026

The mobile price and stepper now share the full row and wrap when needed. The keyboard outline stays inside each button. Chrome CSS zoom 200% was checked with two variants of the same product. The runner centers each stepper, verifies both buttons and the count are within the viewport, row and stepper, checks center hit targets and button size (at least 44 CSS px before zoom), then confirms Enter increments and Space decrements only the selected variant. Both widths passed. Normal zoom cart checks also passed at both widths. The underlying sale and payment code did not change.

[320px cart](pos-accessibility-evidence/cart-zoom-200-320.png) · [390px cart](pos-accessibility-evidence/cart-zoom-200-390.png) · [Measured bounds](pos-accessibility-evidence/result.json)

These viewport captures show the second variant after increment. The fixed summary partially covers lower actions at this scroll position. Reachability across all scroll positions, native browser zoom and assistive technology remain unverified.

## Keyboard focus above the mobile cart summary, 12 December 2026

Reproduced the hidden Clear button at 320×568. Before the fix its vertical bounds were 476–568px with the bar starting at 432px. After the fix they were 324–416px, leaving room for the 12px focus outline. The mobile view measures the fixed bar and scrolls only when the focused control needs space.

The accessibility runner centers the last stepper once per viewport and uses Tab through Pay, then Shift+Tab back to the stepper. It does not reposition targets between keys. At CSS zoom 200%, all four viewports passed 33 steps each. After 300ms the test checks the focused control against its expected selector, outline clearance, and hit tests at 5%, 50% and 95% of its height. At 568px height the two product cards exceed the usable height. Those eight forward/reverse observations check center visibility only. The remaining 124 observations passed all three hit tests and outline bounds.

- [320×568](pos-accessibility-evidence/focus-320-568.json) · [Clear](pos-accessibility-evidence/focus-320-568-Tab.png) · [Cash](pos-accessibility-evidence/focus-320-568-Shift+Tab.png)
- [320×900](pos-accessibility-evidence/focus-320-900.json)
- [390×568](pos-accessibility-evidence/focus-390-568.json)
- [390×900](pos-accessibility-evidence/focus-390-900.json)

The 36 selected regressions and simulated sale/recovery flow passed again. This test covers keyboard navigation with synthetic data. It does not certify native zoom, assistive technology or visibility of unfocused controls at arbitrary scroll positions.

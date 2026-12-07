# Phase 03 — QA evidence and implementation acceptance

Date: **2026-12-07 (Asia/Bangkok)**. Tested locally against the isolated design prototype. Application baseline: `a17dd7a5a398c90395fa81a0b3f805b2f18cacb3`. Owner confirmed current shop colors during this handoff; the final palette is green `#143D2B`, cream `#F7E9D6`, orange `#F26C21`.

## Verified prototype checks

Headless **Google Chrome 158.0.8127.108**, macOS; Playwright browser automation. `qa.cjs` passed the following assertions:

| Area | Verified outcome |
| --- | --- |
| Palette | Computed CSS tokens equal the three confirmed existing shop colors |
| Catalogue | 12 fictional products, 10 category controls, one active category; all categories have fixtures |
| Search | Thai, price, category intersection, no-match message and clear/reset filters |
| Product cards | Whole-card keyboard activation; unavailable fixture disabled; required modifier blocks submission; oat surcharge reflected |
| Cart | Increment/decrement, remove-at-zero, unit count, line totals, 10% discount, fixed discount clamped to subtotal, clear cancellation and confirmation |
| Safe text | A note containing literal script markup remains text; no injected script node |
| Cash | Insufficient cash disables confirmation; exact amount shortcut; ฿200 received on ฿171 total displays ฿29 change |
| Other methods | QR pending/recovery scenario; card and transfer success; cash fields hidden for non-cash selection |
| Checkout states | Busy disables duplicate confirmation; failure retains cart; pending locks edits and new checkout; reopening offers same-bill recovery; confirmed success resets only on new order/dismissal |
| Keyboard | Modal Tab containment, Escape cancellation and return to trigger; native controls and visible focus; focused quantity action restored after render |
| Responsive | No document horizontal overflow at 320, 390, 768, 1024 and 1440px; all visible buttons at least 44px high; long bilingual name; 390px checkout fits horizontally |
| Isolation | Zero page JavaScript errors, zero external network requests, zero localStorage entries in a fresh test context |

The SVG source matches PR #24's `icons.svg` byte-for-byte (SHA-256 `6c5d3126c81bb2fdeebf6d7a940a1762e6c3c78902fb8b0074f262f6f7d8a0eb`). `node build.cjs --check` verifies generated preview parity. `node --check prototype.js` and `git diff --check` pass. The PR changes only this design directory.

## Visual evidence

These are **prototype** screenshots, not before/after production screenshots. Captures use the confirmed current shop palette. Desktop/cart, tablet and mobile checkout captures were visually inspected for text wrapping, icon rendering, totals, modal layout and overlap.

![Desktop catalogue and order](evidence/desktop-cart.png)

![Mobile catalogue](evidence/mobile-catalogue.png)

![Mobile checkout](evidence/mobile-checkout.png)

## Existing application regression checks

Executed without changing application code:

```sh
node --test tests/sale-client.test.cjs tests/sale-commit.test.cjs \
  tests/recipe-sale-integration.test.cjs tests/menu-insights.test.cjs \
  tests/navigation.test.cjs
```

Result: **55 total, 40 passed, 15 skipped, 0 failed**. All 15 skips report **“Private reviewed baseline required”** from recipe/sale integration. These unit/fixture checks are useful baseline evidence, not proof of live integration. No live backend, payment, inventory or customer data was accessed.

## Reproduce browser checks

Use an existing external Playwright installation or install it in a scratch directory outside the app's dependency tree. No production package files are added by this handoff.

```sh
node design/pos-experience/build.cjs --check
NODE_PATH=/absolute/path/to/test-tools/node_modules \
BREW_CHROME_PATH='/absolute/path/to/chrome' \
BREW_QA_OUTPUT=/absolute/path/to/screenshots \
node design/pos-experience/qa.cjs
```

`BREW_CHROME_PATH` is optional if Playwright's Chromium is installed. `BREW_QA_OUTPUT` is optional. The script launches its own loopback static server and isolated headless browser; foreign requests are blocked and fail the check. Run on a machine allowed to launch a browser and listen on loopback. Review the script before running as with any repository tooling.

## Still required before production acceptance

- [ ] Safari/WebKit and Firefox, actual iPhone/iPad/Android touch and virtual keyboard; SVG `<use>` rendering in Safari remains unverified.
- [ ] Actual 200% browser zoom and text enlargement, short landscape screens, screen-reader announcement/focus review (VoiceOver/NVDA), comprehensive contrast audit. Responsive widths alone are not a zoom/accessibility certification.
- [ ] Developer's before/after screenshots of the real app at the same widths, keeping original navigation, shortcuts, member controls, reprint and void actions available.
- [ ] Real data adapters: unknown/dynamic category IDs, different brands, invalid/broken image URLs, long names, variable modifiers, required/default options, grouping, prices and discounts.
- [ ] Ranking async guard, menu API failure, customer-link readiness, authoritative unavailable products and stock-shortage warning. Demo availability does not implement new stock rules.
- [ ] Existing atomic sale and recovery contracts: readiness rejection, definite failure versus unknown result, duplicate clicks, pending intent across reload, blocked storage, cross-tab completion, unresolved/failed recovery, stock/discount/customer ledger and receipts. The demo only simulates success/failure/pending and successful recovery.
- [ ] Run the 15 skipped integration checks with the private reviewed backend baseline, then authorized staging end-to-end tests. No real sale or payment has been tested here.

No merge, deployment, production readiness claim or developer implementation approval is implied by this QA report.

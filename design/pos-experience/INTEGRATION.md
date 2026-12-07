# Integration specification — preserve the existing POS contract

Source inspected: [pos.html at a17dd7a](https://github.com/watachi11-web/brewos-pos/blob/a17dd7a5a398c90395fa81a0b3f805b2f18cacb3/pos.html), `sale-client.js`, `menu-insights.js`, existing test suites, #23, #24 (including developer response), and #25. Recheck these boundaries against the latest implementation branch before applying visual changes.

## Component mapping

| Proposed component | Existing source boundary | Integration requirement |
| --- | --- | --- |
| Catalogue / product card | `loadMenus`, `renderMenus`, `#menuGrid`, `MENUS` | Keep `product_id`, `category_id`, base/cost price, brand, image normalization and modifier groups supplied by `API.menuData()`. Render a semantic button and preserve the existing add handler. Escape dynamic text/attributes. Use existing safe image fallback, not fixture illustrations as real photos. |
| Category pills | `buildCatBar`, `filterCat`, `currentCat`, `CATS`, `#catBar` | Keep server category IDs, names and `brand_id`. Map a trusted SVG symbol separately from the ID; unknown categories use `food-all`. Do not derive canonical IDs from translated labels or the fixture slugs. Use `aria-pressed` on the active filter. |
| Search / stable order | `filterSearch`, `applyFilter`, `MenuInsights.rank`, `MENU_INTERACTED`, `MENU_STATS` | Preserve name/Thai-name/price matching and category intersection. Preserve featured-first and sales ranking within brand/category slots, including async no-reorder-after-interaction guard and fallback status. Prototype order is static and proves no ranking behavior. |
| Modifier picker | `addToCart`, `openModifierPicker`, `confirmModifiers` | Keep group IDs, option IDs, required/default selection and price deltas. Prototype has only one fictional sweetness/milk example; do not replace dynamic groups with it. Preserve `cartKeyFor` sorting option IDs and the separation of distinct variants. |
| Cart rows | `cart`, `addCartLine`, `chgQty`, `renderCart`, `getCartUnitPrice` | Keep quantities and remove-at-zero behavior, unit price including modifiers, `cartBadge` (units) versus `cartLineCount` (lines). Restore focus after re-render; distinct variants need descriptive names. |
| Notes / discount | `orderNote`, `applyNote`, `discType`, `discValue`, `discReasonTxt`, `getSub/getDisc/getGrand`, `applyDisc` | Preserve current amount clamp, percentage rounding and nonnegative grand total. The prototype illustrates existing rounding; it does not approve new validation, taxes, fees, discount caps or permissions. Carry reason and note through unchanged. |
| Customer | `selectedMember`, `pickMember`, `custNameInput`, `loadCustomers`, `searchMember` | Keep existing identity and fallback-name behavior; keep `customer_linking` readiness check. Prototype only displays Walk-in; the member lookup, caching and customer data are outside this demo. Do not remove them in integration. |
| Payment selection | `setPay`, `payMethod`, `calcChange`, `recvInput` | Retain exact codes `cash`, `qr`, `card`, `transfer`. Amount received is required for cash, never for other methods. Display labels do not imply payment-provider settlement. Preserve approved rounding and receipt values; prototype formats to two decimals. |
| Confirm / recovery | `doCheckout`, `getSaleClient`, `refreshSalePending`, `recoverSale`, `saleBusy`, `salePending`, `saleRecover`, `btnPay` | Wire visuals to these existing states. Keep readiness `ping`, `atomic_sales`, UUID, canonical request, discount/member payload and `BrewSaleClient` locking/idempotency. Never bind the demo's timeout or outcome selector to production. |
| Receipt / new order | `showSuccess`, `lastData`, `clearCart`, `closeSuccess`, `reprintLast` | Success comes only after authoritative confirmation. Preserve receipt data and stock-shortage warning. Keep reprint and void-order actions; the reduced prototype is not authority to delete existing features. |

Preserve navigation, keyboard shortcuts (and avoid collisions with typing), menu-ranking status, backend calculations, database schemas, authentication, permissions, refunds, inventory ledger and date/close rules. Keep `guardUnsavedCart` and the existing cross-tab storage/completed-sale behavior. The demo stores nothing; production pending-sale persistence must remain intact.

## State and interaction contract

| State / trigger | Visible behavior | Allowed next action |
| --- | --- | --- |
| Loading catalogue | Loading copy, no selectable placeholder items; `aria-busy=true` | Wait; existing order remains intact |
| Catalogue failed | Clear error with retry; no fabricated menu data | Retry read only; do not clear cart |
| Empty catalogue / no match | Distinct explanatory message / clear-filter action | Change search or category |
| Unavailable product | Readable name/price and explicit unavailable text | No add action **only if authoritative availability exists** |
| Empty cart | Empty hint, zero totals, disabled checkout | Add product |
| Invalid required modifier | Group remains visible and native validation blocks add | Choose required value; Escape cancels without adding |
| Cash insufficient or invalid | Associated field error; confirmation disabled | Correct amount; exact-cash shortcut; change payment method |
| Submitting | Busy message; duplicate confirm and close blocked; cart edits locked | Wait for the existing client result |
| Definite pre-submit failure | Retain cart/options/notes/discount and entered amount; no success message | Retry only when existing client confirms there is no pending intent |
| Unresolved / pending | High-priority “ห้ามรับเงินหรือบันทึกซ้ำ”; no new checkout or edits | Read/recover the original pending bill through the existing client |
| Recovery pending/fails | Keep unresolved warning and original intent | Offer safe recovery again; never automatically replay or discard |
| Confirmed success | Reviewable receipt/total and new-order action | Start fresh only after confirmed success; retain real receipt for reprint |

The demo's recovery always resolves successfully after a delay, and page reload discards its fixture cart. **Neither behavior is a production contract.** Implement recovery-still-pending, recovery-failed, multi-tab and reload states from `BrewSaleClient`; test them separately. Demo “หมดชั่วคราว” is an illustration only: current `loadMenus()` mapping does not expose a stock-availability flag, so do not infer availability from inventory counts or silently introduce stock gating.

## Accessibility and responsive implementation

- Use buttons for cards/pills/actions, actual labels for all fields, grouped payment radios, decorative `aria-hidden` SVGs and a single announced result/status. Do not announce the entire cart on every edit.
- Use native modal dialog or equivalent focus containment/inert background, descriptive title, initial focus, Escape dismissal, and focus return. Prevent dismissal only while a real request is being submitted; pending state can close while the warning and checkout lock remain discoverable.
- If quantity removal destroys the focused element, move to a neighboring row action or catalogue search. Clear-bill dialog initially focuses cancellation. On successful new order, return to search.
- Preserve 44px minimum targets, no page-level horizontal overflow at 320px, visible full product names and internally scrolling dialogs on short screens. Reserve space for the mobile bottom bar and safe area. Actual mobile keyboard/zoom testing is still required.
- The SVG is in a zero-sized, absolutely positioned root rather than a `hidden`/`display:none` parent, addressing the Safari concern in #24 without claiming Safari validation. CSS/JS stay opt-in under `.brew-pos`; merge individual visual rules into the existing app instead of loading the whole prototype.

## Developer handoff sequence

1. Review Phase 03 layout/interactions using the existing shop palette confirmed by the owner on 2026-12-07: green `#143D2B`, cream `#F7E9D6`, orange `#F26C21`. Retain the current brand tokens; no new palette approval is pending.
2. Start a separate implementation PR from the latest app baseline. Adopt visual components while retaining existing IDs, event handlers and contracts above. Link #23, #24, #25 and this design PR; do not close #23 merely because the prototype exists.
3. Return before/after screenshots at 320, 390, 768, 1024 and 1440px; keyboard/zoom/assistive-technology evidence; and regression results for modifiers, ranking, discounts, customer linking, atomic sale, failed/pending recovery, cross-tab behavior and stock ledger.
4. Design Lead reviews visuals; Developer owns integration and regression evidence; Product Owner has confirmed the existing palette and retains the release decision. This handoff does not authorize merge or deployment.

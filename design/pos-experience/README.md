# Phase 03 — POS Experience Redesign

Design-only developer handoff for [issue #23](https://github.com/watachi11-web/brewos-pos/issues/23), following [icon PR #24](https://github.com/watachi11-web/brewos-pos/pull/24) and [visual system PR #25](https://github.com/watachi11-web/brewos-pos/pull/25). This independent branch starts at `main` commit `a17dd7a5a398c90395fa81a0b3f805b2f18cacb3`. It adds only `design/pos-experience/`; no production files, dependencies, routes or deployment configuration change.

## Review the interactive prototype

From the repository root:

```sh
node design/pos-experience/build.cjs --check
python3 -m http.server 8765 --bind 127.0.0.1 --directory design/pos-experience
```

Open `http://127.0.0.1:8765/preview.html`. Use a local HTTP server rather than relying on browser-specific `file://` behavior. GitHub's HTML file view displays source, not a hosted demo. No preview is deployed by this PR.

Try: filter categories → search Thai or English → add Iced Latte → choose sweetness/milk → adjust quantity → add a discount/note → review → enter cash → simulate confirmation. All four current payment labels are represented. Expand **เครื่องมือทดสอบสถานะต้นแบบ** to inspect loading, error, empty catalogue, failed checkout and unresolved checkout. Pending checkout locks edits and offers recovery of the same simulated bill. All data disappears on reload.

## What is delivered

| File | Purpose |
| --- | --- |
| `preview.template.html` | Semantic layout and dialogs; source of the preview |
| `preview.html` | Generated, directly reviewable page |
| `prototype.css` | Scoped responsive layout, tokens, component and state styling |
| `prototype.js` | Fictional in-memory interaction model; never import into production |
| `icons.svg` | Exact snapshot of PR #24 icon source at `0d3ee43041337f4edd816c72bbd22ca3d41b18b7` |
| `build.cjs` | Inserts the single SVG source into the preview; `--check` detects drift |
| `INTEGRATION.md` | Mapping to actual POS boundaries, preservation requirements and state contracts |
| `QA.md` / `qa.cjs` | Evidence, reproducible browser checks and remaining acceptance work |

There is no network client, storage, service worker, analytics, live payment, customer lookup or order submission in the prototype. CSP sets `connect-src 'none'` and `form-action 'none'`. Local scripts and styles only; no CDN/fonts/photos. Product artwork is a labeled illustrative placeholder, not a product photograph. The static sidebar deliberately shows only POS context; navigation redesign is outside Phase 03.

## Design decisions and review gates

- **Existing shop palette — confirmed by the Product Owner on 2026-12-07.** Use green `#143D2B`, cream `#F7E9D6`, orange `#F26C21`, background `#FBF7EF`, card `#FFFDF9` and sage `#DCE5C7` from the current POS. This resolves the developer's palette question in #24 for Phase 03. The earlier #24/#25 palette is not adopted here. Muted text and semantic error/warning colors are supporting accessibility colors; orange remains decorative.
- **Fast selection:** one large semantic button per product, explicit price, separate descriptive text for modifier choices, stable fixture ordering, distinct toast/sandwich and iced/drinks icons. Search and category selections intersect; no category emojis.
- **Readable order:** product → modifiers → quantity → line total; subtotal/discount/net total stay explicit. Clear-bill confirmation, short status announcements, cash validation, no success receipt on a failed or unresolved payment.
- **Responsive:** desktop has a contextual rail + flexible catalogue + 360px cart (400px on very wide screens). At 768–1100px the rail is removed and cart is 320px. Below 768px the cart follows the catalogue with a fixed cart-summary anchor. Long Thai/English names wrap; controls are at least 44px high. The product's small plus is decoration within a full-card button, not a separate target.
- **Foundations:** system font with Thai fallback, 4px spacing, 8/12/16px component corners, 28/20/14/12px hierarchy with 10–11px nonessential captions; tabular money, visible forest focus rings, text plus color for status. Dialog shell is 20px radius. Orange is decorative, not small text on white.
- **Independent review:** #24/#25 remain separate proposals. The snapshot avoids a branch merge dependency. Update `icons.svg` deliberately if #24 changes, then regenerate; do not hand-edit the generated SVG.

This is design handoff completion for Phase 03, **not production implementation or QA approval**. Developer should review the specification and submit a separate implementation PR with baseline/candidate screenshots, regression evidence and the confirmed existing shop palette. Do not merge or deploy solely from this handoff.

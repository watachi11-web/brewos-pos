# BrewOS POS — Design System V1.0
Design handoff for #23. Contains 22 SVG symbols reproduced from approved design packs, scoped CSS and standalone interactive preview. No runtime code changed.

## Integration
Embed sprite once inline in Apps Script HTML (hide the container, not the individual icon instances). Render `<svg class="brew-icon" aria-hidden="true"><use href="#dashboard"></use></svg>` next to the existing visible label. Use only fixed trusted symbol IDs. Keep existing category identifiers and event handlers; map visual icons separately. Use aria-current for navigation and aria-pressed for filter state. Do not insert raw dynamic SVG markup from user data.

## QA
Open preview.html locally. Test all 22 symbols, keyboard focus, wrapping at 320px and desktop, all original category filters, order totals, payment, ranking and routing. Provide before/after screenshots and test evidence in implementation PR. This prototype has not been tested against the production app. No deployment or merge authorized by this handoff.

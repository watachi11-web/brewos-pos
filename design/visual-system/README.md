# BrewOS Visual Design System V1.0
Phase 02, following #23 and PR #24. Independent design-only proposal; no dependency on merging #24. Reuse the 22 SVG assets from #24 when integrated.

## Foundations
- System font with Thai fallback, no external CDN; 28/20/14/12 px hierarchy. Tabular numerals for monetary values, right-align numeric columns.
- 4px spacing grid: 4, 8, 12, 16, 24, 32 px; radii 8, 12, 16 px. Buttons and inputs minimum 44px height. Forest primary, cream/sage supporting surfaces, orange accent only, explicit text for statuses.
- Components: primary/secondary/destructive buttons, disabled/focus states, form fields/errors, status chips, KPI cards, responsive tables.

## Developer handoff
Open preview.html locally alongside components.css. Adopt scoped .brew-ds CSS selectively; do not globally override existing components. Keep the original IDs, event handlers, business calculations, routes, database and permissions. Use real validation messages, semantic labels, loading indicators and confirmation for destructive operations. On narrow screens wrap actions; keep table horizontal scroll inside its container. Example values are fictional, never use as actual metrics.

## QA before implementation approval
- Verify Thai/English line wrapping, keyboard tab order and visible focus, status meanings without color, accessible contrast, zoom 200%, widths 320/768/1440px.
- Test POS checkout, order editing, finance and inventory calculations unchanged.
- Provide screenshots and test evidence in a separate implementation PR.
- Prototype not browser-tested or integrated; no deployment requested.

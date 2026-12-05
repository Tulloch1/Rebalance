---
name: wcag-a11y-audit
description: >-
  Accessibility, contrast, keyboard navigation, and anti-vibe-coding audit
  workflow for Rebalance UI changes. Use this skill when modifying styles,
  markup, modals, SVG charts, or verifying WCAG 2.1 AA / ADA Title III
  compliance.
---

# WCAG 2.1 AA & Accessibility Audit Runbook

Based on [docs/legal_considerations.md](../../../docs/legal_considerations.md)
and [docs/devibecoding_implementation_plan.md](../../../docs/devibecoding_implementation_plan.md),
run this audit whenever changing `src/styles/`, `src/markup/`, or `src/js/ui/`.

## 1. Color Contrast Audit (`src/styles/01_tokens.css`)

Verify both `:root[data-theme="dark"]` and `:root[data-theme="light"]` in
[src/styles/01_tokens.css](../../../src/styles/01_tokens.css):

* Standard body, label, and tabular numeral tokens (`--text-primary`,
  `--text-secondary`, `--text-muted`) must achieve **$\ge 4.5:1$** contrast
  against `--bg-base`, `--surface-card`, and `--surface-input`.
* UI boundary controls and `:focus-visible` outlines must achieve
  **$\ge 3.0:1$** contrast.
* Confirm zero occurrences of `--accent-glow`, neon `#24DBA1` blurs, or
  `1px dashed` divider borders across `src/styles/`.

## 2. Keyboard & Focus Ergonomics

* **Global Focus Rings:** Confirm `:focus-visible` renders a visible high-contrast
  ring (`outline: 2px solid var(--accent)`) in
  [src/styles/02_base.css](../../../src/styles/02_base.css).
* **2D Table Grid:** Verify [src/js/ui/keyboard_grid.js](../../../src/js/ui/keyboard_grid.js)
  preserves arrow/Enter navigation and bypasses itself when a modal is open.
* **Modals & OTP Tiles:** Verify [src/js/ui/modal_view.js](../../../src/js/ui/modal_view.js)
  supports `Esc` dismissal, scroll locking, and focus restoration, and that
  discrete OTP inputs remain synced to hidden `#cleanSlateCode`.

## 3. Screen Reader & Non-Text Elements

* Every icon-only button (row remove `✕`, sort toggles, modal close, theme
  toggle) must have an explicit `aria-label` or `title`.
* Sortable headers in [src/js/ui/sort_headers.js](../../../src/js/ui/sort_headers.js)
  must keep `role="button"`, `tabindex="0"`, and accurate `aria-sort`.
* Donut SVGs in [src/js/ui/donut_view.js](../../../src/js/ui/donut_view.js)
  must be accompanied by readable text legends/breakdown values.

## 4. Verification

Rebuild and run the full test suite to confirm zero DOM ID regressions
(`#tableHeaders`, `#sortPillContainer`, `#sortFieldSelect`, `#sortDirBtn`,
`#cleanSlateCode`, `#meterFill`, `#meterLabel`):
```powershell
node scripts/build.js
node tests/run_all.js
```

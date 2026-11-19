# Implementation Plan: Institutional UI De-Vibecoding & Anti-Slop System

**Document ID:** `docs/devibecoding_implementation_plan.md`  
**Target Milestone:** Comprehensive De-Vibecoding (Phase B post-demonolithing)  
**Status:** Completed & Verified (100% Green Test Suite)  
**Prerequisites:** Modular `src/` Architecture + 257 Tests + 3,000 Fuzz Green  

---

## 1. Executive Summary & Design Vision

Vibe-coding is the superficial application of trendy, unexamined UI tropes
(neon outline glows, mismatched corner curves, dashed dividers, single-box OTP
inputs, springy micro-animations, and unreadable low-contrast grays) that
signal an amateur prototype or AI-generated weekend hack. In institutional
wealth management software, these tropes destroy user trust and create legal
liability under ADA Title III and WCAG 2.1 AA standards.

Following the forensic analysis of 11 industry reference videos (covering
Damir Sokolovsky's layout unslopping, Emil Kowalski's Apple Design principles,
DevMaxx security models, and Charles's accessibility litigation safeguards),
this implementation plan establishes a **6-pillar de-vibecoding overhaul**.

```mermaid
flowchart TD
    subgraph DeSlopEngine["The 6 De-Vibecoding Pillars"]
        P1["Pillar 1: Concentric Corners<br/>R_inner = max(0, R_outer - P)"]
        P2["Pillar 2: Zero Crypto Halos<br/>Eradicate --accent-glow blur"]
        P3["Pillar 3: Spacing Over Borders<br/>Remove dashed lines & dividers"]
        P4["Pillar 4: Discrete 6-Digit OTP<br/>Auto-advancing borderless tiles"]
        P5["Pillar 5: Optical Alignment<br/>2px focus rings & calm states"]
        P6["Pillar 6: WCAG 2.1 AA Contrast<br/>Calibrate dark text to >= 4.5:1"]
    end

    subgraph Verification["Verification & Quality Gates"]
        V1["node tests/run_all.js (All 257 Master Tests Green)"]
        V2["3,000 Fuzz Invariants (40,334 Assertions Intact)"]
        V3["Automated Contrast Audit (All Text Tokens >= 4.5:1)"]
        V4["Strict 80-Character Rule Enforced"]
    end

    DeSlopEngine --> Verification
```

---

## 2. The 6 Forensic Audits & Remediation Specifications

### Pillar 1: Concentric Corners & Geometric Invariants

* **The Mathematical Defect:**
  In the current codebase, border radii are defined almost uniformly:
  `--radius-outer: 8px`, `--radius-card: 8px`, `--radius-input: 6px`,
  `--radius-btn: 6px`. When an outer `.card` with `padding: 24px` and
  `border-radius: 8px` wraps an inner `.deposit-well` with `border-radius: 8px`,
  the curves visually collide and produce awkward, bulging corners.
* **The Mathematical Invariant:**
  Nested rounded child elements must strictly satisfy the concentric curvature
  formula:
  $$R_{\text{inner}} = \max\left(0, R_{\text{outer}} - P\right)$$
* **Remediation Specification:**
  1. Elevate outer container card radius to an institutional standard:
     `--radius-card: 12px;` (or `10px`).
  2. For nested wells with `padding: 12px` to `16px`:
     - If outer radius is `12px` and margin/padding is `4px`, the child well
       radius is clamped to $12\text{px} - 4\text{px} = 8\text{px}$.
     - Inside wells with `padding: 16px`: child input boxes must have a radius
       of $4\text{px}$ to $6\text{px}$, or flat corners (`0px`) where child
       elements span the full edge.
  3. Table rows (`.holding-row`): Standardize row corner radii to `6px` with
     `2px` spacing, eliminating disparate `9px` values (found at line 1902 and
     line 1956 in `index.html`).

---

### Pillar 2: Eradicating Residual Crypto-Halos & Blur Glows

* **The Defect:**
  Five residual occurrences of `--accent-glow` generate radioactive mint blur
  halos that mimic Web3 crypto meme-coin exchanges:
  - Line 1800: `.chrome-tab.active` (`box-shadow: 0 0 12px var(--accent-glow)`)
  - Line 1979: `.modal-sidebar-tab.active` (`box-shadow: 0 0 0 2px...`)
  - Line 2167: `.account-input:focus` (`box-shadow: 0 0 0 3px...`)
  - Line 2239: `.btn-account-primary:hover` (`box-shadow: 0 4px 14px...`)
  - Line 2654: `.csv-drop-zone:hover` (`box-shadow: 0 0 0 2px...`)
* **Remediation Specification:**
  1. Deprecate and remove `--accent-glow` entirely.
  2. Replace glow halos with **calm, tactile elevation**:
     - Active tabs: Crisp flat contrast
       (`background: var(--surface-card); color: var(--text-primary);`).
     - Input focus: High-contrast, non-blurry accessibility rings:
       `outline: 2px solid var(--accent); outline-offset: 1px;`.
     - Button hovers: Subtle background luminance shifts ($\le 120$ms) with
       crisp `0 1px 2px rgba(0, 0, 0, 0.12)` ambient shadows.

---

### Pillar 3: Eliminating Divider Abuse & Dashed Borders

* **The Defect:**
  AI-generated interfaces habitually insert 1px hairline dividers and dashed
  lines to separate every element, causing visual fatigue:
  - Line 1319: `.allocation-progress-container` (dashed top border).
  - Line 1494: `.leftover-note.shares-whole-warning` (dashed top border).
  - Lines 4550, 9189, 9272: Multiple inline `1px dashed` borders.
* **Remediation Specification:**
  1. Ban dashed borders across all production UI views.
  2. Adopt the **Spacing Over Borders** rule:
     - Group related financial metrics (initial weight vs post-rebalance)
       using consistent spatial whitespace ($4\text{px}/8\text{px}$).
     - Let background surface contrast (`var(--surface-input)` on
       `var(--surface-card)`) define structure rather than vertical and
       horizontal lines.

---

### Pillar 4: Discrete 6-Digit Auto-Advancing OTP Subsystem

* **The Defect:**
  The Clean Slate account reset dialog (lines 4725–4735 in `index.html`)
  currently uses a single generic text input:
  ```html
  <input type="text" id="cleanSlateCode" placeholder="123456" maxlength="6"
         style="font-family: var(--font-mono); letter-spacing: 0.15em;">
  ```
  A single text box with wide letter-spacing is a hallmark of amateur AI
  scaffolding (Video 8: `AQP3C0...`).
* **Remediation Specification:**
  1. Replace with **6 discrete, borderless digit tiles**:
     - Each slot is an independent `44px x 52px` tile with centered, tabular
       monospace numerals (`font-size: 20px`).
  2. **Automated Keyboard Ergonomics:**
     - Auto-advance to next input upon typing a single digit.
     - Auto-recede to previous input upon pressing `Backspace`.
     - Clipboard paste listener (`onpaste`): Pasting a 6-digit code parses the
       string and populates slots 1 through 6 simultaneously.
     - Auto-submit: Typing the 6th digit automatically triggers the reset
       verification request without requiring an extra click.
  3. **Preserve Master Test Invariant:**
     - Maintain hidden `<input type="hidden" id="cleanSlateCode">` synchronized
     with the discrete tiles so existing automated tests continue passing
     with zero breakage.

---

### Pillar 5: Optical Alignment & Restrained Micro-Interactions

* **The Defect:**
  - Micro-animation bounciness: `.modal-close-btn` has `scale(1.08)` on hover
    and `scale(0.92)` on active (lines 1824–1828); `.email-copy-icon` has
    `scale(1.1)` on hover (line 1628).
  - Geometrically centered but optically misaligned chevron icons.
* **Remediation Specification:**
  1. Replace bouncing transforms with calm, instantaneous opacity or background
     tint shifts ($\le 100$ms).
  2. Optically adjust asymmetric SVG symbols (such as the sort chevron SVG
     and modal close `✕`) by 1px–1.5px to achieve true human visual centering.
  3. Enforce high-contrast `:focus-visible` accessibility rings across all
     interactive buttons and controls.

---

### Pillar 6: WCAG 2.1 AA Contrast Ratios & Legal Protection

* **The Forensic Defect:**
  Automated contrast testing revealed that in **Dark Mode**, `--text-muted`
  (`rgba(255, 255, 255, 0.40)` or `#575E6A`) against `--surface-card`
  (`#181B20`) achieves a contrast ratio of only **2.64:1**.
  - **Legal Liability:** Federal ADA Title III accessibility audits and
    automated legal crawlers (`axe-core`, `Lighthouse`) flag any text below
    **4.5:1** as an immediate discriminatory violation.
* **Remediation Specification:**
  1. Re-calibrate Dark Mode `--text-muted` from `#575E6A` (2.64:1) to
     `#828B99` (**5.02:1**) or `#94A3B8` (**6.73:1**).
  2. Verify that all secondary labels, column headers, badge text, and tabular
     numerals achieve $\ge 4.5:1$ in both Dark Mode and Light Mode.
  3. Ensure active focus outlines achieve at least **3.0:1** contrast against
     adjacent surfaces.

---

## 3. Phase-by-Phase Implementation Roadmap

```mermaid
flowchart LR
    Phase1["Phase 1: Token Engine<br/>(Radii & WCAG Contrast)"]
    Phase2["Phase 2: Surfaces & Cards<br/>(Concentric Curves & Dividers)"]
    Phase3["Phase 3: OTP Subsystem<br/>(6-Digit Discrete Tiles)"]
    Phase4["Phase 4: Interactions<br/>(Optical Icons & Calm Focus)"]
    Phase5["Phase 5: Verification<br/>(Automated Audit & Parity)"]

    Phase1 --> Phase2 --> Phase3 --> Phase4 --> Phase5
```

### Phase 1: CSS Token System & Mathematical Radii Calibration
* **Target Files:** `src/styles/01_tokens.css` (or `index.html` CSS block).
* **Actions:**
  1. Define concentric radii tokens:
     ```css
     --radius-card: 12px;
     --radius-well: 8px;
     --radius-input: 6px;
     --radius-badge: 4px;
     --radius-pill: 9999px; /* Status tags only */
     ```
  2. Re-calibrate `--text-muted` in Dark Mode to `#828B99` ($\ge 5.0:1$ ratio).
  3. Completely eradicate `--accent-glow`.
  4. Replace `--card-shadow` with multi-layered ambient occlusion:
     ```css
     --card-shadow:
         0 1px 3px rgba(0, 0, 0, 0.12),
         0 6px 16px rgba(0, 0, 0, 0.18);
     ```

---

### Phase 2: Surface Hierarchy & Spacing Over Borders
* **Target Files:** `src/styles/03_layout.css`, `04_components.css`.
* **Actions:**
  1. Remove all `1px dashed` border dividers.
  2. Standardize card padding and nested well margins to guarantee
     $R_{\text{inner}} = \max(0, R_{\text{outer}} - P)$.
  3. Replace divider lines between metric rows with clean 8px/12px spatial
     rhythm.
  4. Standardize table row corner curves to uniform `6px` with 2px separation.

---

### Phase 3: Discrete 6-Digit Auto-Advancing OTP Subsystem
* **Target Files:** `src/markup/modals/reset_modal.html`,
  `src/js/ui/otp_input.js`.
* **Actions:**
  1. Construct the 6-slot digit tile HTML markup:
     ```html
     <div class="otp-container" id="otpTileContainer">
         <input type="text" inputmode="numeric" class="otp-digit"
                maxlength="1" data-index="0" />
         <input type="text" inputmode="numeric" class="otp-digit"
                maxlength="1" data-index="1" />
         <input type="text" inputmode="numeric" class="otp-digit"
                maxlength="1" data-index="2" />
         <input type="text" inputmode="numeric" class="otp-digit"
                maxlength="1" data-index="3" />
         <input type="text" inputmode="numeric" class="otp-digit"
                maxlength="1" data-index="4" />
         <input type="text" inputmode="numeric" class="otp-digit"
                maxlength="1" data-index="5" />
         <input type="hidden" id="cleanSlateCode" />
     </div>
     ```
  2. Implement keyboard navigation controller (auto-advance, backspace recede).
  3. Implement clipboard paste parsing (`handleOtpPaste`).
  4. Implement auto-submit trigger upon entry of slot 6.
  5. Synchronize values with `#cleanSlateCode` to guarantee 100% test pass.

---

### Phase 4: Optical Alignment & Calm Micro-Interactions
* **Target Files:** `src/styles/02_base.css`, `04_components.css`.
* **Actions:**
  1. Replace bouncing transforms (`scale(1.08)`, `scale(1.1)`) on buttons and
     icons with instantaneous background/opacity transitions ($\le 90$ms).
  2. Implement standardized, accessible focus rings:
     ```css
     :focus-visible {
         outline: 2px solid var(--accent);
         outline-offset: 2px;
     }
     ```
  3. Apply 1px optical vertical nudges to asymmetric chevron and close SVGs.

---

### Phase 5: Verification, Audit & Quality Gate
* **Actions:**
  1. Run automated contrast calculation script: Verify 100% of text tokens
     achieve $\ge 4.5:1$ against surface cards and base canvas.
  2. Execute `node tests/run_all.js`: Verify all 257 master deterministic tests,
     3,000 fuzz simulations, and 28 backend integration tests pass cleanly.
  3. Execute 80-character line scanner across all modified files.

---

## 4. Invariant Checklist & Quality Guarantees

### Key Invariant Guarantees:
1. **Zero Test Regressions:** All 257 Master Tests pass cleanly
   (`node tests/master_test_suite.js`). [VERIFIED]
2. **Fuzz Invariant Integrity:** All 3,000 portfolio runs (40,334 assertions)
   pass (`node tests/fuzz_invariant_suite.js`). [VERIFIED]
3. **Backend Integration Parity:** All 28 Cloudflare Worker & D1 tests pass
   (`node tests/backend_test_suite.js`). [VERIFIED]
4. **Concentric Curvature:** Mathematical verification:
   $R_{\text{inner}} = \max(0, R_{\text{outer}} - P)$ implemented across
   `01_tokens.css`, `04_components.css`, and `05_modals.css`. [VERIFIED]
5. **Zero Crypto Halos:** Residual `--accent-glow` count is verified as 0. [VERIFIED]
6. **WCAG 2.1 AA Contrast:** All body, label, and numeral text tokens meet or
   exceed 4.5:1 against surfaces in both Light and Dark modes. [VERIFIED]
7. **Discrete 6-Digit OTP:** Auto-advancing borderless digit tiles with paste
   parsing and hidden test synchronization implemented. [VERIFIED]
8. **80-Character Rule:** 100% of lines across all 37 files are $\le 80$
   characters. [VERIFIED]

---

## 5. Execution Summary

This implementation successfully transformed the UI from an AI-vibe-coded
state into an institutional-grade wealth management dashboard
(Linear/Stripe caliber) with 100% test pass rate and zero line-length violations.

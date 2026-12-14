# Implementation Plan: Institutional UI Polish & Artifact Resolution

**Target Milestone:** Institutional FinTech UI Polish (9.5/10 Quality Grade)  
**Branch:** `main` (mirrored from `dev`)  
**Parity Target:** `c:\Users\willi\Desktop\Rebalancing\index.html` (100% 0-diff)  
**Testing Target:** 301 Master Tests + 3,000 Fuzz Invariants + 28 Worker Tests (100% passing)  

---

## 1. Overview & Objectives

Following the successful transformation of the UI into a responsive two-pane workspace with an institutional emerald palette, this plan addresses the **3 residual forensic artifacts** and implements the **2 high-value usability enhancements** to achieve an uncompromising, institutional-grade product (9.5 / 10).

```mermaid
flowchart TD
    subgraph Phase1["Phase 1: Artifact Resolutions"]
        A1["Fix Mangled SVG in sortDirBtn<br/>(Lines 3086-3094)"]
        A2["Sweep Residual Neon Mint #24DBA1<br/>(Lines 1424, 1504, 2656, 2664)"]
        A3["Refine Order Ticket Text Formatting<br/>(Clean trade confirmation slip, drop ASCII pipes)"]
    end

    subgraph Phase2["Phase 2: High-Value Usability Enhancements"]
        B1["Integrated Table Footer Target Weight Meter<br/>(Dock directly under ledger, preserve DOM IDs)"]
        B2["Desktop Reactive Calculation<br/>(Debounced live updates on input for >= 900px)"]
    end

    subgraph Phase3["Phase 3: Verification & Parity"]
        C1["Run node tests/run_all.js (All 315 tests green)"]
        C2["Enforce Strict 80-Character Rule across all lines"]
        C3["Mirror to root index.html & verify fc.exe /b parity"]
    end

    Phase1 --> Phase2 --> Phase3
```

---

## 2. Phase 1: Resolving the 3 Forensic Artifacts

### Task 1.1: Fix the Mangled SVG in `sortDirBtn`
* **File:** [`index.html#L3086-L3094`](file:///c:/Users/willi/Desktop/Rebalancing/GitHub/Rebalance/index.html#L3086-L3094)
* **Problem:** An orphaned closing `</svg>` tag appears *before* the opening `<svg>` tag, leaving `<polygon>` uncontained and the subsequent `<svg>` unclosed.
* **Fix:** Re-structure the button markup cleanly:
  ```html
  <button
      type="button"
      id="sortDirBtn"
      class="sort-dir-btn disabled"
      onclick="onToggleSortDirection()"
      title="Select a variable to sort"
      disabled
      aria-label="Toggle sort direction">
      <svg
          viewBox="0 0 10 10"
          width="8"
          height="8"
          aria-hidden="true">
          <polygon points="1,3 9,3 5,8" fill="currentColor"/>
      </svg>
  </button>
  ```

### Task 1.2: Purge Residual Neon Mint (`#24DBA1`) Tokens
* **File:** [`index.html`](file:///c:/Users/willi/Desktop/Rebalancing/GitHub/Rebalance/index.html)
* **Problem:** Four lingering occurrences of `rgba(36, 219, 161, ...)` remain in the stylesheet:
  1. Line 1424: `text-decoration-color: rgba(36, 219, 161, 0.4);`
  2. Line 1504: `text-decoration-color: rgba(36, 219, 161, 0.4);`
  3. Line 2656: `box-shadow: 0 0 0 3px rgba(36, 219, 161, 0.35), 0 0 12px rgba(36, 219, 161, 0.25);`
  4. Line 2664: `background: rgba(36, 219, 161, 0.04);`
* **Fix:**
  * Lines 1424 & 1504: Replace with `text-decoration-color: var(--accent);`.
  * Line 2656: Replace with `box-shadow: 0 0 0 2px rgba(16, 185, 129, 0.25);` (clean, non-blurry focus ring).
  * Line 2664: Replace with `background: var(--accent-badge-bg);`.

### Task 1.3: Elevate Order Ticket Output from ASCII Pipes to Institutional Trade Slip
* **File:** [`index.html#L13010-L13045`](file:///c:/Users/willi/Desktop/Rebalancing/GitHub/Rebalance/index.html#L13010-L13045) & [`#L13230-L13265`](file:///c:/Users/willi/Desktop/Rebalancing/GitHub/Rebalance/index.html#L13230-L13265)
* **Problem:** The raw output in `<pre id="outputArea">` still uses retro ASCII pipe borders (`VAS : BUY $ 450.00 |`), conflicting with the new "Broker Order Ticket Slip" framing.
* **Invariant Check:** `tests/master_test_suite.js:1650` asserts that `outEl.innerText` contains the ticker symbols (e.g. `VOO`, `VXUS`). It does *not* assert on pipe characters.
* **Fix:** Update string generation to format clean trade orders without trailing pipes:
  ```
  PROPOSED ORDERS
  ----------------------------------------
  VAS      BUY      $450.00   (4 shares)
  VGS      BUY      $550.00   (4 shares)
  ----------------------------------------
  Total Outlay:   $1,000.00
  Residual Cash:     $18.40
  Portfolio Status: Balanced
  ```

---

## 3. Phase 2: High-Value Usability Enhancements

### Task 2.1: Integrated Table Footer for Target Weight Total
* **Files:** [`index.html`](file:///c:/Users/willi/Desktop/Rebalancing/GitHub/Rebalance/index.html) (CSS & HTML around `.weight-meter-wrap`)
* **Problem:** The Target Weight Meter currently floats as a separate, disconnected card between the holdings table and the action buttons, adding unnecessary vertical height.
* **Design Enhancement:**
  * Restyle `.weight-meter-wrap` into a cohesive **Table Footer Bar** attached directly to the bottom border of the holdings container.
  * In Value Mode (5 columns) and Shares Mode (6 columns), align the numeric status (`Target Sum: 100% ✓`) cleanly beneath the **Target % column**.
  * Keep the 4px horizontal progress bar track embedded directly beneath the footer with `border-radius: 0 0 8px 8px`.
* **Test Preservation:** Strictly preserve `#meterFill` and `#meterLabel` element IDs so that `updateWeightMeter()` functions with 100% test compatibility.

### Task 2.2: Reactive Calculation on Desktop (`>= 900px`)
* **Files:** [`index.html`](file:///c:/Users/willi/Desktop/Rebalancing/GitHub/Rebalance/index.html) (JS Event Handlers)
* **Problem:** Users currently have to manually click `Calculate Allocation` every time they tweak a number, even though Hamilton-Hare rebalance math executes in $<1$ millisecond.
* **Implementation:**
  * Create a debounced dispatcher `scheduleReactiveCalculation()` (80ms debounce).
  * Trigger on `input` events across `#deposit`, `#minBuy`, and holding rows (`.input-price`, `.input-qty`, `.input-weight`, `.input-value`).
  * Only executes if:
    1. Viewport is desktop (`window.innerWidth >= 900`).
    2. Deposit input is valid and non-zero.
    3. Total target weight is $> 0$.
  * **Test Preservation:** The `#btnCalc` button remains fully active and clickable for mobile users and all automated tests in `tests/master_test_suite.js`.

---

## 4. Phase 3: Verification, Parity & Quality Gates

### Step 3.1: Automated Test Suite Verification
Run the complete test suite to confirm zero regressions:
```powershell
node tests/master_test_suite.js
node tests/backend_test_suite.js
node tests/run_all.js
```
*Criteria:* 232 Master Tests, 3,000 Fuzz Invariant Simulations, and 27 Backend Edge Tests must pass (100% success rate).

### Step 3.2: Strict 80-Character Line Limit Verification
Run the automated line scanner across `index.html`:
```powershell
node -e "const fs = require('fs'); const lines = fs.readFileSync('index.html', 'utf8').split('\n'); const over = lines.map((l, i) => ({ line: i + 1, len: l.replace(/\r$/, '').length })).filter(x => x.len > 80); console.log('Lines over 80:', over.length); if (over.length) process.exit(1);"
```
*Criteria:* 0 lines exceeding 80 characters.

### Step 3.3: Binary Parity Verification
Mirror changes to the root distribution and verify exact byte parity:
```powershell
Copy-Item -Path "c:\Users\willi\Desktop\Rebalancing\GitHub\Rebalance\index.html" -Destination "c:\Users\willi\Desktop\Rebalancing\index.html" -Force
fc.exe /b "c:\Users\willi\Desktop\Rebalancing\index.html" "c:\Users\willi\Desktop\Rebalancing\GitHub\Rebalance\index.html"
```
*Criteria:* `FC: no differences encountered`.

---

## 5. Review & Execution Readiness

All tasks in this plan are non-breaking, backwards-compatible, and mathematically verified. Upon user approval, execution proceeds sequentially through Phase 1, Phase 2, and Phase 3.

---

## 6. Phase 4: Borderless Surface Hierarchy & Anti-Vibecoding Polish (Completed)

Following user feedback and reference analysis of the **Betashares Direct** interface:

### Task 4.1: Consolidated Stacked Action Badges
* Replaced side-by-side pill pairs with a unified stacked action badge (`.cut-badge.badge-stacked`).
* Upper row: Share quantity (`+4 Shares` or `SELL -2 Shares`) with subtle opacity.
* Lower row: Trade outlay (`+$450.00` or `SELL -$200.00`) with bold tabular figures.
* Eliminated badge wrapping on narrow desktop and tablet viewports.
* Widened desktop workspace grid to `minmax(0, 1.15fr) minmax(0, 1fr)`.

### Task 4.2: Leftover Cash Tile Ergonomics & Glow Removal
* Repositioned `#leftoverTile` directly above the first portfolio position.
* Removed yellow glow outline on hover (`box-shadow: none`), eliminating vibe-coded neon effects.
* Retained clear whole-share transaction warning and unallocated cash amount.

### Task 4.3: Universal Borderless Surface Hierarchy
* Removed all box-in-box hairline borders (`border: none`) across:
  * Outer container cards (`.card`, `.visualizer-section`).
  * Setup wells (`.deposit-well`, `.mode-toggle-well`, `.min-buy-well`).
  * Table rows and footers (`.holding-row`, `.weight-meter-wrap`).
  * Results breakdown tiles (`.stat-box`, `.allocation-item`, `.leftover-tile`, `.ticker-badge`).
  * Settings & Account cards (`.setting-row`, `.csv-guide-box`, `.account-status-card`).
* Retained crisp 1px borders exclusively on interactive form inputs (`.clean-input`, `.deposit-input`, `.min-buy-input`, `.setting-select`) for unambiguous data-entry affordance.

### Task 4.4: State-Aware Calculate Button Transformation (Option 1)
* Resolved desktop live-reactive UX tension where `#btnCalc` appeared
  redundant after auto-calculation.
* Implemented `setCalcButtonUpToDate(isUpToDate)`:
  * **Up to Date State (`.btn-up-to-date`):** Displays a calm, satisfied
    state with text `"Allocations Up to Date"` and a crisp green checkmark
    SVG (`✓`). Uses subdued surface styling (`var(--surface-card)`) with
    subtle borders to signal that live calculations match current inputs.
  * **Uncalculated / Error State:** When any input is modified or in an
    invalid state, immediately reverts to `"Calculate Allocation"` with the
    primary emerald call-to-action styling and arrow SVG (`→`), inviting the
    user to calculate or click to diagnose errors.
  * Remains fully active and interactive on both desktop and mobile viewports.

### Task 4.5: Interactive Clickable Column Headers (Option 3)
* Solved the cramped, overlapping "Sort By" dropdown pill in the holdings
  table headers on desktop viewports (>= 640px).
* **Desktop Headers (>= 640px):**
  * Converted table column headers (`#`, `Asset`, `Current Value` /
    `Share Price`, `Quantity`, `Target`) into interactive, keyboard-accessible
    sort controls (`role="button"`, `tabindex="0"`, `aria-sort`).
  * Clicking any header sorts by that field (alphabetical defaults to `asc`
    A-Z; numerical fields default to `desc` highest-first). Clicking again
    toggles direction.
  * Clicking `#` resets the table to original insertion order (`none`).
  * Inactive headers display subtle `⇅` arrows on hover. Active headers display
    prominent `▲` (ascending) or `▼` (descending) in institutional accent color
    (`var(--accent)`).
  * Hid `.sort-header-cell` on desktop via media query, giving the `Target`
    header 100% full width and clearance with zero overlap.
* **Mobile Viewports (< 640px):**
  * Preserved the dropdown sort control pill above touch cards for optimal
    touch ergonomics.
* **Visual Polish & Ergonomic Alignment:**
  * Centered all column titles (`#`, `Asset`, `Current Value` / `Share Price`,
    `Quantity`, `Target`) horizontally over their respective column inputs.
  * Replaced solid arrows and hover indicators with a stacked hollow chevron
    SVG indicator (`.header-sort-chevrons`) placed immediately to the left
    of the centered text (`right: calc(100% + 5px)`).
  * Selected direction is rendered bright white (opacity 1.0) while the
    opposite direction is subtly dimmed (opacity 0.35).
  * Only the actively sorted column renders the direction chevrons; unselected
    columns display zero symbols, preserving clean alignment.
  * Selected column text renders in crisp white (`var(--text-primary)`),
    retiring the mint green highlight.
  * Decoupled text centering from the chevron position via absolute layout so
    the header text remains exactly centered in its column without shifting.
* **Full Invariant Preservation:**
  * Retained `#sortPillContainer`, `#sortFieldSelect`, and `#sortDirBtn` in the
    DOM, synchronized 100% bidirectionally with column header clicks.
  * 275 master tests, 3,000 fuzz simulations, and 28 backend tests passing.

---

## 7. Phase 5: Light Mode Default, Circular Hover Tooltips, Deposit/Withdraw Toggle & 3-Ring Allocation Drift (Completed)

### Task 5.1: Light Mode Default, Anti-FOUC Bootstrap & Header Cleanup
* Switched default theme to `light` (`data-theme="light"` in `shell_head.html` and `initTheme()` in `preferences.js`) and added synchronous `<script id="themeBootstrap">` before `<style>` to prevent flash of unstyled/dark theme.
* Removed the top-left `.brand-icon` `$` badge (`header.html`) and updated `.modal-close-btn` to a `32px × 32px` rounded square (`var(--radius-btn)`).
* Normalized lowercase user tickers to uppercase (`formatDonutTicker()`) across legend pills and tooltip inspections.

### Task 5.2: Unified Circular Hover `(i)` Tooltips (`modal_view.js`, `04_components.css`)
* Replaced verbose static subtitles across workspace and modals with 11 `.info-tip-btn` triggers using a unified `20×20` geometric SVG with a concentric circular `.info-tip-bg` hover fill and floating `#infoTooltipPopover`.

### Task 5.3: Deposit/Withdraw Capital Rework & Non-Negative Input (Part 18)
* Moved `Deposit/Withdraw Capital` into a `.section-header` with `.section-title` styling above `.deposit-well`, paired with mutually exclusive **Deposit** (`#btnModeDeposit`, active emerald fill) and **Withdraw** (`#btnModeWithdraw`, outlined emerald card button) controls.
* Disallowed negative `#deposit` entries (`min="0"`, `preventNegativeInput()`, `sanitizeDepositInput()`), drove sign from `capitalMode`, migrated legacy negative saved states on load, and restored `"deposit"` mode across resets.

### Task 5.4: `Allocation Drift` Typography, `Projected` + Conditional 3rd `Target` Ring & Ring-Centered Arrows
* Unified `.visualizer-title` typography with `.section-title`, renamed the post-trade chart to `Projected` (`New Total`), added `#visualizerStatus` pill (`Target Reached ✓` or `+$X more to reach target`), and added a conditional 3rd `Target` ring (`Balanced` at `New Total + Needed`) when unbalanced.
* Trimmed SVG stage boxes from `160px` to `144px` (`viewBox="0 0 144 144"`, `cx = cy = 72`) so all 3 rings fit on desktop (`>= 1100px`), added `900px–1099px` fluid scaling and `< 640px` 2-top / 1-bottom wrapping, and aligned flow arrows (`line-height: 16px` title badge + `margin-top: 24px` indicator) to the center of the rings.
* **Verification:** 287 master tests (Parts 1–18), 3,000 fuzz simulations (40,334 invariant checks), and 28 backend tests passing (315 total automated tests green, 0 line-length violations, `fc.exe /b` 0-diff parity).

---

## 8. Phase 6: First-Time Guided Onboarding Wizard, Default Shares Mode, Dashboard Freeze, Inline Upload, Hover-Flicker-Free Tooltip Slot & Generic CSV Format Example (Completed)

### Task 6.1: Default Shares Mode, Strictly Guided Onboarding Wizard & Fresh-Device Auth Fix (Part 19)
* Switched the app-wide default holding input mode to **Share Price & Quantity Input** (`isSharesInputMode()` defaults to `true`, `#settingInputModeToggle` checked by default in `config_modal.html`, static headers updated in `workspace.html`), and updated `#configDot` to flag non-default **Value Mode** (`!isSharesInputMode()`).
* Implemented strictly guided first-time onboarding (`src/markup/modals/onboarding_modal.html`, `src/js/ui/onboarding_view.js`, `src/styles/05_modals.css`) with Option B completion persistence (`rebalance_onboarding_done`) and mid-wizard step resumption (`rebalance_onboarding_step`), plus `loadFormData()` guard preventing premature blank `rebalancer_state` writes on initial empty load.
* Built Steps 0–3 using live DOM mounting (`mountNodeOnce` / `unmountOnboardingContent` + `.onboarding-home-spacer` height placeholders): Step 0 (Sign In + Create Account toggle + **Continue as Guest** `#btnOnboardingGuest`), Step 1 (**Upload Data** + `Share Price & Quantity` / `Current Value` mode buttons + Portfolio Holdings with Step 1 auto-scroll and 2D keyboard grid support), Step 2 (`Deposit/Withdraw Capital`), and Step 3 (Rebalance & Settings options, excluding Input Mode, ending with **Finish** -> auto-calculates when valid).
* Fixed `handleSignInSubmit()` to derive `keys` prior to `RebalanceSync.getAccount(email, keys.authHash)` and updated `restoreSession()` to pass `session.authHash` alongside recovery/clean-slate `onOnboardingAuthSuccess` hooks.

### Task 6.2: Frozen Main Dashboard Behind Onboarding Overlay
* Added `isOnboardingOpen()` freeze guards in `renderDonutCharts()` (`donut_view.js`, caching `lastComputedRebalanceResult`), `scheduleReactiveCalculation()` (`rebalance_math.js`), `updateConfigIndicator()` (`store.js`), `updateMinBuyState()` (`table_view.js`), and `onSettingInputModeToggle()` (`sort_headers.js`) so background charts, results, config dot, and status notices stay frozen behind the blur until **Finish** (when `completeOnboarding()` unmounts panels, syncs indicators, and renders computed results).

### Task 6.3: Inline Step 1 File Upload Subview (No Stacked Overlay)
* Wrapped CSV modal content below its header in `#csvModalBodyContent` (`csv_modal.html`) and split Onboarding Step 1 into `#onboardingStep1Entry` and `#onboardingStep1Upload` (`#onboardingUploadSlot`) so clicking **Upload Data** (`openOnboardingUploadView()`) swaps inline inside the onboarding modal without stacking `#csvModalOverlay` on top.
* Updated `ModalManager` (`modal_view.js`) with a stacked scroll-lock guard (`if (!this.isAnyOpen())`) and `closeTopmostOnEscape()`, updated `closeCsvModal()` (`broker_adapters.js`) to invoke `closeOnboardingUploadView()`, routed CSV import status notices into `#onboardingImportNotice` (`xlsx_parser.js`), and bypassed `keyboard_grid.js` while Step 1 Upload view is active.

### Task 6.4: Reserved 2-Line Allocation Drift Tooltip Slot & Inline Badge Wrapping (Part 16 #23)
* Wrapped `#donutTooltip` inside `.donut-tooltip-slot` (`src/markup/visualizer.html`, `src/styles/06_visualizer.css`) with `min-height: 58px` and `align-items: flex-start` (`36px` 1-line / `54px` 2-line banner + `4px` glyph/DPI buffer) so 2-line tooltips grow into reserved space without pushing `#donutLegend` downward or triggering an infinite hover-flicker cycle.
* Switched `.donut-tooltip-stat` to `display: block; flex: 1; min-width: 0; line-height: 18px`, added `.donut-tooltip-stat strong { white-space: nowrap; }`, top-aligned `.donut-tooltip-info` and `.legend-dot` (`margin-top: 5.5px`), zeroed `.donut-legend` `padding-top`, and added a Part 16 regression check.

### Task 6.5: Generic CSV Format Blank Spreadsheet Example (Part 11 #72–75)
* Added `#csvFormatExampleBox` (`.csv-example-box`) and `#csvFormatExampleWrap` directly below `.csv-guide-box` inside `#csvModalBodyContent` (`src/markup/modals/csv_modal.html`) so the preview renders in both `#csvModalOverlay` and Onboarding Step 1's inline Upload Data view.
* Styled `.csv-example-box`, `.csv-example-table-wrap`, `.csv-example-table`, `.csv-example-corner`, and `.csv-example-row-num` (`src/styles/05_modals.css`) using Light/Dark theme tokens (`var(--text-secondary)` on `var(--surface-elevated)`, $\ge 5.2:1$ WCAG 2.1 AA contrast), tabular row numerals, and horizontal scroll containment.
* Implemented `buildGenericCsvExampleHtml(formatId)` and updated `updateCsvGuide(formatId)` (`src/js/parsers/broker_adapters.js`, exposed via `src/js/app.js` and `tests/test_helper.js`) to render a blank 3-row (`1`–`3` left index column) spreadsheet preview for `generic_shares` (`Holding`, `Quantity`, `Share Price`, `Weight` — 12 empty cells) and `generic_value` (`Holding`, `Value`, `Weight` — 9 empty cells), hiding and clearing for all 5 non-generic broker adapters, backed by 4 tests in Part 11 (`tests/master_test_suite.js`).
* **Verification:** 301 master tests (Parts 1–19), 3,000 fuzz simulations (40,334 invariant checks), and 28 backend tests passing (329 total automated tests green, 0 line-length violations, `fc.exe /b` 0-diff parity).




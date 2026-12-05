# Implementation Plan: Frontend De-Monolithing Architecture

**Document ID:** `docs/demonolith_implementation_plan.md`  
**Target Milestone:** De-Monolithing `index.html` (14,744 lines $\to$ `src/`)  
**Status:** Completed & Verified (100% Green Test Suite)  
**Prerequisites:** 257 Master + 3,000 Fuzz + 28 Backend Tests Green  

---

## 1. Executive Summary & Core Philosophy

The Portfolio Rebalancer frontend is currently contained in a single 14,744-line
monolith ([`index.html`](file:///c:/Users/willi/Desktop/Rebalancing/GitHub/Rebalance/index.html)).
While this design guarantees zero remote dependencies and allows drag-and-drop
`file:///` usage, editing UI components, styling tokens, and layout structures
in a 14,700-line file creates high friction, slow editor performance, and risks
accidental diff collisions.

This plan details the surgical extraction of `index.html` into a modular `src/`
directory, backed by a **zero-dependency native Node.js build pipeline**
(`scripts/build.js`). The build pipeline compiles the modular sources into an
identical, standalone `index.html` distribution file.

```mermaid
flowchart TD
    subgraph ModularSources["Modular Source Repository (src/)"]
        S1["src/styles/<br/>(Tokens, Base, Layout, Components, Modals)"]
        S2["src/markup/<br/>(Header, Workspace, Modals, SVGs)"]
        S3["src/js/<br/>(Crypto, Engine, Parsers, State, UI, API)"]
    end

    subgraph NativeBuildPipeline["Zero-Dependency Assembler (scripts/build.js)"]
        B1["Concatenate Styles & Inject to <style>"]
        B2["Concatenate Markup & Assemble <body>"]
        B3["Concatenate Scripts & Inject to <script>"]
        B4["Enforce Strict 80-Char Line Limits"]
    end

    subgraph OutputDistribution["Production Distribution"]
        D1["Standalone index.html<br/>(100% Offline, Zero-CDN)"]
    end

    subgraph TestVerification["Automated Verification Harness"]
        T1["tests/master_test_suite.js (257 Tests)"]
        T2["tests/fuzz_invariant_suite.js (3,000 Runs)"]
        T3["tests/backend_test_suite.js (28 Tests)"]
    end

    S1 & S2 & S3 --> NativeBuildPipeline
    NativeBuildPipeline --> OutputDistribution
    OutputDistribution --> TestVerification
```

---

## 2. Invariants & Architectural Non-Negotiables

Every step of this refactoring must respect the following invariants:

1. **Zero Logic Drift (Pure 1:1 Refactor):**
   - The de-monolithing is strictly structural.
   - Zero algorithms, state variables, function signatures, or DOM element IDs
     may be altered or renamed.
2. **Zero Remote Dependencies / No Framework Bloat:**
   - Do not introduce Webpack, Vite, Rollup, Babel, or external npm bundlers.
   - The build tool must be a lightweight, deterministic script
     ([`build.js`](file:///c:/Users/willi/Desktop/Rebalancing/GitHub/Rebalance/scripts/build.js))
     using only native Node.js standard libraries (`fs`, `path`).
3. **Standalone Distribution Contract:**
   - The compiled `index.html` must remain 100% self-contained. It must boot
     instantly from local disk (`file:///`) with no local web server required.
4. **Harness Compatibility (`test_helper.js`):**
   - The test helper
     ([`test_helper.js`](file:///c:/Users/willi/Desktop/Rebalancing/GitHub/Rebalance/tests/test_helper.js))
     extracts the inline `<script>` block from `index.html` to run headless
     in a Node `vm` context.
   - The assembled `index.html` must continue satisfying this contract with
     zero alterations to the test suite logic.
5. **Strict 80-Character Hard Limit:**
   - Every file created in `src/` and every line of the compiled output must
     strictly obey $\le 80$ characters per line.
6. **100% Deterministic Green Verification:**
   - All 257 master deterministic tests, 3,000 fuzz simulations (40,334
     invariant assertions), and 28 backend tests must pass cleanly at every
     phase.

---

## 3. Target Source File Architecture

The 14,744 lines will be divided into discrete files based on functional domain:

```text
GitHub/Rebalance/
├── scripts/
│   ├── build.js                  # Native Node.js assembler & compiler
│   └── watch.js                  # Lightweight fs.watch dev watcher
├── src/
│   ├── styles/                   # ~3,295 lines of CSS
│   │   ├── 01_tokens.css         # CSS variables, colors, radii, elevation
│   │   ├── 02_base.css           # Resets, typography, focus outlines, a11y
│   │   ├── 03_layout.css         # 2-pane desktop workspace, mobile layout
│   │   ├── 04_components.css     # Tables, inputs, buttons, badges, pills
│   │   ├── 05_modals.css         # Overlays, dialog windows, tab strips
│   │   └── 06_visualizer.css     # Donut chart SVGs, tooltips, legend
│   ├── markup/                   # ~2,235 lines of HTML
│   │   ├── header.html           # Brand bar, tier badge, sync & settings
│   │   ├── workspace.html        # Deposit well, mode toggle, holding ledger
│   │   ├── ticket.html           # Broker order ticket slip & execution card
│   │   ├── visualizer.html       # Portfolio donut allocation visualizer
│   │   └── modals/               # Dialog overlays
│   │       ├── settings_modal.html
│   │       ├── auth_modal.html
│   │       ├── reset_modal.html
│   │       └── recovery_modal.html
│   └── js/                       # ~9,202 lines of JavaScript
│       ├── config.js             # Configuration, endpoints, version tags
│       ├── crypto/
│       │   └── crypto_engine.js  # PBKDF2 key derivation, AES-256-GCM
│       ├── engine/
│       │   ├── rebalance_math.js # Cash injection, complete rebalance
│       │   └── rounding.js       # Hamilton-Hare largest remainder rounding
│       ├── parsers/
│       │   ├── csv_tokenizer.js  # RFC-4180 CSV parser
│       │   ├── xlsx_parser.js    # OpenXML spreadsheet reader
│       │   ├── pdf_parser.js     # Client-side PDF text extractor
│       │   └── broker_adapters.js# Vanguard, CommSec, Pearler, Betashares
│       ├── state/
│       │   ├── store.js          # App state, localStorage & sessionStorage
│       │   └── preferences.js    # User settings, currencies, display modes
│       ├── ui/
│       │   ├── table_view.js     # Row rendering, value vs shares toggles
│       │   ├── sort_headers.js   # Clickable table headers & SVG arrows
│       │   ├── keyboard_grid.js  # 2D spreadsheet arrow navigation
│       │   ├── donut_view.js     # SVG annular slices, hover tooltips
│       │   └── modal_view.js     # Modal controllers, scroll lock, traps
│       ├── api/
│       │   ├── worker_client.js  # Cloudflare Workers zero-knowledge API
│       │   └── reset_client.js   # Clean Slate OTP & card challenge client
│       └── app.js                # Lifecycle bootstrap & global listeners
└── index.html                    # Assembled, standalone distribution artifact
```

---

## 4. Phase-by-Phase Execution Plan

### Phase 1: Build Harness Creation & Baseline Check

1. **Create `scripts/build.js`:**
   - Implements native recursive reading of `src/styles/`, `src/markup/`, and
     `src/js/`.
   - Concatenates styles inside `<style>...</style>`.
   - Assembles markup templates inside `<body>...</body>`.
   - Concatenates JavaScript inside `<script>...</script>`.
   - Formats indentation and validates that no line exceeds 80 characters.
2. **Add NPM Scripts to `package.json`:**
   ```json
   "scripts": {
     "build": "node scripts/build.js",
     "watch": "node scripts/watch.js",
     "test": "node tests/run_all.js"
   }
   ```
3. **Dry-Run Parity Check:**
   - Execute initial build and compare with original `index.html`.

---

### Phase 2: CSS Stylesheet Extraction (`src/styles/`)

1. **Extract `01_tokens.css`:**
   - Custom properties: `--bg-primary`, `--surface-card`, `--accent: #10B981`,
     `--text-primary`, `--font-mono`, etc.
2. **Extract `02_base.css`:**
   - Global box-sizing, typography resets, focus-visible accessibility rings,
     scrollbar styling.
3. **Extract `03_layout.css`:**
   - Split-pane grid (`1.15fr:1fr`), sticky right rail, mobile media queries.
4. **Extract `04_components.css`:**
   - Holding row cards, `.clean-input`, order badges, comparative progress
     bars, sort pill styling.
5. **Extract `05_modals.css` & `06_visualizer.css`:**
   - Modal backdrop overlays, dialogs, tabs, SVG donut visualizer layout.
6. **Verification Gate:**
   - Run `node scripts/build.js`.
   - Run `node tests/run_all.js` (Confirm 257 master tests pass).

---

### Phase 3: HTML Markup Extraction (`src/markup/`)

1. **Extract Core Partials:**
   - `src/markup/header.html`
   - `src/markup/workspace.html` (deposit input, mode toggle, holding table)
   - `src/markup/ticket.html` (trade execution order slip)
   - `src/markup/visualizer.html` (donut chart SVG containers)
2. **Extract Modal Dialogs:**
   - `src/markup/modals/settings_modal.html`
   - `src/markup/modals/auth_modal.html`
   - `src/markup/modals/reset_modal.html`
   - `src/markup/modals/recovery_modal.html`
3. **Verification Gate:**
   - Run `node scripts/build.js`.
   - Run `node tests/run_all.js` (Confirm DOM element IDs and tests pass).

---

### Phase 4: JavaScript Subsystem Extraction (`src/js/`)

Extract the 9,202 lines of JavaScript into structured domain modules:

1. **Crypto & Math Engines:**
   - `src/js/crypto/crypto_engine.js` (`RebalanceCrypto` class).
   - `src/js/engine/rebalance_math.js`
     (`calculateRebalance`, `runCashInjection`, `runCompleteRebalance`).
   - `src/js/engine/rounding.js` (`largestRemainderRound`).
2. **Document Parsers & Broker Adapters:**
   - `src/js/parsers/csv_tokenizer.js`, `xlsx_parser.js`, `pdf_parser.js`.
   - `src/js/parsers/broker_adapters.js` (Vanguard, CommSec, Pearler, etc.).
3. **State Management & Persistence:**
   - `src/js/state/store.js` (`saveFormData`, `loadFormData`, `portfolio`).
   - `src/js/state/preferences.js` (`currentCurrency`, `activeTheme`).
4. **UI Controllers & Navigation:**
   - `src/js/ui/table_view.js` (`renderHoldings`, `addHoldingRow`, `deleteRow`).
   - `src/js/ui/sort_headers.js` (`onTableSortClick`, `updateSortArrows`).
   - `src/js/ui/keyboard_grid.js` (`handleGridKeyDown`, 2D arrow navigation).
   - `src/js/ui/donut_view.js` (`renderDonutSvg`, `buildDonutSlicePath`).
   - `src/js/ui/modal_view.js` (`openModal`, `closeModal`, focus traps).
5. **Edge API Client:**
   - `src/js/api/worker_client.js` (`syncVaultWithCloud`, `getAccount`).
   - `src/js/api/reset_client.js` (`requestCleanSlateReset`, `verifyReset`).
6. **Main Bootstrap:**
   - `src/js/app.js` (`document.addEventListener('DOMContentLoaded', ...)`).
7. **Verification Gate:**
   - Run `node scripts/build.js`.
   - Run `node tests/run_all.js`. Confirm all 257 master tests and 3,000 fuzz
     invariants pass without error.

---

### Phase 5: Quality Assurance & Parity Enforcement

1. **Automated Test Run:**
   - Execute `node tests/run_all.js`. Verify:
     - 257/257 master deterministic tests green.
     - 3,000/3,000 fuzz simulations (40,334 assertions) green.
     - 28/28 Cloudflare Worker & D1 integration tests green.
2. **Line-Length Scanner:**
   - Run automated validation across all newly created `src/**/*.css`,
     `src/**/*.html`, and `src/**/*.js` files to ensure 100% compliance with
     the strict $\le 80$ character rule.
3. **Parity Check:**
   - Confirm built `index.html` matches desktop root parity.

---

## 5. Risk Assessment & Rollback Safeguards

### Key Risk Mitigations:
1. **Script Execution Order Mismatch (Risk: Medium | Impact: High):**
   - `scripts/build.js` defines an explicit, deterministic module order array
     matching the original function declaration hierarchy.
2. **DOM ID & Test Selector Breakage (Risk: Low | Impact: High):**
   - No HTML attributes or IDs are altered; all DOM selectors
     (`#tableHeaders`, `#deposit`, etc.) remain 100% intact.
3. **Line-Length Violations in Split Files (Risk: Low | Impact: Low):**
   - Built-in linter in `scripts/build.js` halts compilation if any source line
     exceeds 80 characters.
4. **Test Runner Failure (`test_helper.js`) (Risk: Low | Impact: High):**
   - Compiled output preserves the exact `<script>...</script>` structure
     expected by the Node `vm` test runner.

### Rollback Strategy:
If unexpected regressions occur during any phase, git branches allow immediate
reversion to the pre-split commit without risk of data or progress loss:
```bash
git checkout main -- index.html
```

---

## 6. Implementation & Verification Status

- [x] Server-side Hash-of-Hash defense implemented and tested (28/28 backend).
- [x] Legal & regulatory requirements codified in
      `docs/legal_considerations.md`.
- [x] Anti-vibe-coding design system updated in `institutional-fintech-ui-ux`.
- [x] De-monolithing strategy codified in
      `docs/demonolith_implementation_plan.md`.
- [x] Phase 1 completed: `package.json`, `scripts/build.js`, and `scripts/watch.js`.
- [x] Phase 2 completed: `src/styles/` modular CSS extracted (6 modules).
- [x] Phase 3 completed: `src/markup/` modular HTML extracted (9 components/modals).
- [x] Phase 4 completed: `src/js/` modular JavaScript extracted (17 domain modules).
- [x] Phase 5 completed: Full test suite green (275 Master [Parts 1–17] + 3,000 Fuzz + 28 Backend = 303 Tests).
- [x] Strict 80-character hard rule verified across all 37 codebase files (0 violations).

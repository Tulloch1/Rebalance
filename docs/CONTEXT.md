# Project Context & Quick-Start Briefing

> **Purpose:** This file is a condensed, single-page executive summary of the
> entire project. When starting a fresh Antigravity session, prompt the agent
> to **"Read `docs/CONTEXT.md` and check `git status`"** to bring it up to speed
> instantly with zero context loss.

---

## 1. Product Identity & Core Philosophy
* **Product:** Portfolio Rebalancer (`v1.2.2`).
* **Architecture:** Privacy-first, local-first, zero-knowledge client-side
  application.
* **Tech Stack:**
  * **Frontend:** Vanilla HTML5, CSS Custom Properties, and modern JavaScript
    compiled from modular sources (`src/styles/`, `src/markup/`, `src/js/`)
    via a zero-dependency build pipeline (`scripts/build.js`) into a standalone,
    zero-dependency distribution file (`index.html`).
  * **Backend:** Cloudflare Workers (`backend/src/index.js`) + Cloudflare D1
    distributed SQLite (`backend/schema.sql`).
  * **Cryptography:** Client-side Web Crypto API using **PBKDF2** (100,000
    iterations, SHA-256) and **AES-256-GCM** (12-byte IV). Server never sees
    master passwords or decrypted portfolios.
* **The Golden Rule:** **Never paywall the arithmetic.** The calculator math
  (whole shares, fractional shares, dollar mode, price/qty mode, conserving
  rounding) is 100% free and un-neutered. We only monetize automation, external
  API costs, multi-portfolio management, and scale.

---

## 2. Current Implementation Status (v1.2.2)
* **Active Branches:** `main` and `dev` (synchronized 1:1).
* **Build & Validation:** Zero-dependency compiler (`node scripts/build.js`)
  assembles modular sources into `index.html` with automated enforcement of the
  strict hard $\le 80$ character line-length rule (0 violations).
* **Test Suite:** **304 / 304 automated tests passing (100%)** plus 3,000 fuzz
  simulations:
  * `tests/master_test_suite.js`: 276 tests (Parts 1–17).
  * `tests/backend_test_suite.js`: 28 tests (Worker API & D1 SQL).
  * `tests/fuzz_invariant_suite.js`: 3,000 simulations (40,334 assertions).
  * Runner: `node tests/run_all.js` executes all suites in ~9s.
* **Features Fully Completed:**
  1. **Dual Input Modes:** Toggle in Configurations (`#configBtn`) between:
     * **Value Mode (Default):** 5-column grid (`[Ticker] [Value] [Target %]`).
     * **Shares Mode:** 6-column grid (`[Ticker] [Price] [Qty] [Target %]`).
       Auto-calculates $\text{Value} = \text{Price} \times \text{Qty}$.
       Fractional shares and decimals supported.
  2. **Holdings Sorting Subsystem (`--sort by--`):**
     * Dynamic sorting dropdown anchored above the delete button (`✕`) with an
       ascending/descending directional toggle button.
     * Supports `Alphabetical`, `Target Weight`, and `Value`, plus dynamic
       `Share Price` and `Quantity` options in Shares Mode.
     * Restores exact manual input order via `_originalIndex` when set to
       `--sort by--`.
     * Harmonized column layout (`32px 1.2fr 1.15fr 0.95fr 1.15fr 36px`) and
       `8px 11px` header padding ensuring pixel-perfect alignment with input
       fields and over 30px clearance to the sort pill.
  3. **Spreadsheet 2D Keyboard Grid Navigation (Part 14):**
     * Seamless spreadsheet-style arrow navigation (`ArrowUp`, `ArrowDown`,
       `ArrowLeft`, `ArrowRight`, `Enter`, `Shift+Enter`).
     * Caret-aware horizontal traversal that only leaves an input when the
       cursor reaches the boundary.
     * Seamless vertical traversal directly between `#deposit` and holding rows
       (`ticker_1` and below).
     * Automatic bypass when any modal overlay is active.
  4. **Snappy UI Interaction & Hover Animation:**
     * Holding row hover effect optimized from a sluggish 250ms transition
       to an instant 70ms hardware-accelerated transform
       (`transform: scale(1.002)`) with `will-change: transform`.
       Completely eliminates cursor lag.
  5. **Architectural Consolidation & Codebase Health:**
     * Multi-phase refactoring reducing codebase debt by -413 lines.
     * Unified modal lifecycle controllers (scroll lock, escape key, backdrop
       clicks, focus restoration).
     * Consolidated declarative CSV broker adapters and DRY error handling.
  6. **Decoupled Configuration & Privacy Engine (`config.js`):**
     * All personal identifiers, support contacts
       (`rebalancecalculator@gmail.com`), version tags, and sync endpoints
       extracted into a standalone `config.js` module.
     * Graceful fallback defaults in `index.html` ensuring offline resilience.
  7. **Dual-Tier Session Persistence & UI Theming:**
     * "Stay signed in on this device" persistent authentication in
       `localStorage` vs ephemeral single-tab session in `sessionStorage`.
     * Styled checkbox accents using native CSS `--accent` (#10B981) emerald.
  8. **Rebalancing Engines:**
     * **Cash Injection:** Buys only, prioritizing underweight holdings,
       respecting `minBuy`.
     * **Complete Rebalance:** Buys and sells to hit exact target weights.
     * **Conserving Whole-Dollar Rounding:** Largest Remainder Method
       (Hamilton-Hare) guaranteeing zero cash leaks or created dollars
       ($\sum \text{Allocations} \equiv \text{Deposit}$).
  9. **Comparative Progress Bars:** Clean dual-bar layout displaying initial
     weight (`alloc-bar-start`), post-rebalance weight (`alloc-bar-new`), and
     target line (`alloc-target-marker`).
  10. **Client-Side Document Parsing & Extensible Broker Adapters:**
      * Native RFC-4180 CSV tokenizer, native OpenXML (.xlsx / .xlsm)
        decompressor, and native PDF text extractor.
      * Automated broker detection and aggregation adapters for Vanguard,
        CommSec, Pearler, Nabtrade, and Betashares Direct.
  11. **Option B Clean Slate Account Reset:**
      * Allows users who lost their password and recovery key to wipe
        unreadable vaults and reset credentials without losing their
        subscription.
      * **Free tier:** 6-digit email OTP.
      * **Pro tier:** 6-digit email OTP **+ Last 4 Digits of payment card on
        file** (defends against email takeover attacks).
      * Rate limited to 3 requests/hr; 3-attempt lockout.
  12. **Strict 80-Character Hard Rule:**
      * Every line of code across `index.html`, `config.js`,
        `backend/src/index.js`, and `backend/schema.sql` is strictly $\le 80$
        characters.
  13. **Universal Borderless Surface Hierarchy (Betashares Direct Paradigm):**
      * Strict anti-vibe-coding elevation model removing hairline borders and
        glow halos across cards, wells, rows, stat boxes, and ticker pills.
      * Surfaces communicate depth purely through disciplined background tones
        (`var(--surface-input)` on `var(--surface-card)`) and soft ambient
        shadows (`var(--card-shadow)`).
      * Form inputs (`.clean-input`, `.deposit-input`, `.min-buy-input`) retain
        crisp 1px borders for intuitive typing affordance.
  14. **Consolidated Stacked Action Badges & Leftover Cash Ergonomics:**
      * Rebalance Breakdown displays clean stacked action badges with exact
        share counts on top (`+X Shares`) and trade value below (`+$$$...`),
        eliminating badge text-wrapping and horizontal crowding.
      * Leftover Cash notice repositioned directly above the first portfolio
        position with borderless warning tint and hover glow removed.
      * Expandable precision toggle (`...`) for share quantities with $>2$
        decimal places.
      * Desktop 2-column workspace split widened to `1.15fr:1fr` for optimal
        breathing room.
      * Automated live reactive calculation on input across desktop viewports.
  15. **Interactive Clickable Table Headers & Decoupled Chevron System:**
      * Solved cramped sort dropdown pill and `Target` header overlap on
        desktop viewports ($\ge 640\text{px}$).
      * All column titles (`#`, `Asset`, `Current Value` / `Share Price`,
        `Quantity`, `Target`) are clickable sort buttons (`role="button"`,
        `tabindex="0"`, `aria-sort`, `Enter`/`Space`).
      * Titles are mathematically centered in each column.
      * Active sort direction uses an absolute-positioned dual stacked hollow
        chevron SVG to the left of the text (`right: calc(100% + 5px)`),
        guaranteeing true centering without shifting.
      * Selected direction renders in bright white (1.0 opacity); opposite
        direction renders dimmed (0.35 opacity).
      * Unselected columns display 0 arrows to eliminate visual noise; active
        column highlights in crisp white text (`var(--text-primary)`).
      * `#` resets table to original user insertion order (`none`).
      * Mobile viewports ($< 640\text{px}$) retain the right-aligned dropdown
        sort pill above touch cards for optimal touch ergonomics.
      * Full bidirectional synchronization with DOM fallback elements
        (`#sortPillContainer`, `#sortFieldSelect`, `#sortDirBtn`), maintaining
        100% passing test suites (275 master tests).
  16. **De-monolith Modular Architecture (`src/` & `scripts/build.js`):**
      * The monolithic distribution was surgically extracted into domain
        directories: `src/styles/` (6 CSS modules), `src/markup/` (5 core
        components + 4 modal dialogs), and `src/js/` (17 domain modules across
        config, crypto, state, engine, parsers, ui, and api).
      * Native zero-dependency Node.js compiler (`scripts/build.js`) and live dev
        watcher (`scripts/watch.js`).
      * Built-in linter halts builds and verifies $\le 80$ characters per line
        across all inputs and output.
  17. **Fractional Shares & Whole Shares Mode Rebalance (Part 15):**
      * Toggle between Fractional Shares (default) and Whole Shares in
        Preferences.
      * Shares calculation engine with `cleanShareQuantity()`,
        `formatShareQuantity()`, and integer floor allocation.
      * Leftover unallocated cash is tracked explicitly and displayed cleanly in
        the breakdown with zero cash leakage.
  18. **Portfolio Allocation Donut Visualizer Subsystem (Part 16):**
      * Interactive dual SVG donut visualizers ("Before Rebalance" vs "After
        Rebalance") generated via parametric annular SVG paths.
      * Cross-highlighting between donut slices, legend pills, and table rows.
      * Dynamic tooltip banner displaying asset ticker, target weight, current
        weight, dollar value, and action badge.
      * Slice click pinning persists inspection until explicitly cleared.
  19. **Duplicate Holdings Detection & 3-Way Resolution Subsystem (Part 17):**
      * Real-time duplicate ticker detection across portfolio entries.
      * Inline duplicate notice banner with targeted coral red input highlights
        (`var(--danger)`).
      * Dynamic per-duplicate resolution rows offering 3 clear actions:
        * **Merge:** Consolidates value or quantity (weighted average price) and
          sums target weights.
        * **Ignore:** Suppresses duplicate warnings for the current session.
        * **Allow Duplicates:** Global preference setting allowing duplicate
          holdings without warning banners.
  20. **Uniform Button Card Styling & Coral Red Reset Button:**
      * Consistent button design tokens across table actions, modal triggers,
        and duplicate resolutions (`.btn-add`, `.btn-dup-merge`,
        `.btn-dup-ignore`, `.btn-dup-allow`).
      * Clean slate reset button styled with a subtle coral red resting tone
        (`rgba(239, 68, 68, 0.12)`) and matching border/text for rapid recognition
        without aggressive neon distraction.
  21. **Zero-Dollar Blinded Ratio Drift Radar (Pro Tier Specification):**
      * Complete privacy-preserving architecture codified in
        `docs/PRO_TIER_SPEC.md`.
      * Enables daily background drift alerts without transmitting or storing
        user balances, net worth, portfolio sizes, or share quantities on the
        server.
      * Tracks only unitless holding ratios and latest saved states, ensuring
        paid subscribers retain strict zero-knowledge security guarantees.
  22. **Account Modal Backup & Recovery Button Polish:**
      * Corrected malformed SVG tag nesting in `account_modal.html`.
      * High-contrast, descriptive button labels restored for `#btnExportBackup`
        (`Export Backup`), `#btnImportBackup` (`Import Backup`),
        `#btnGenRecoveryKey` (`Generate Emergency Recovery Key`), and
        `#btnSignOut` (`Sign Out`).
  23. **Row-Sized Add Asset Cutout (`#btnAddAsset`):**
      * Relocated `#btnAddAsset` directly beneath `#portfolioContainer` (above
        `.weight-meter-wrap`) and styled it as a borderless holding-row cutout
        (`.btn-add-cutout`, `min-height: 50px` desktop / `112px` mobile `< 640px`)
        with high-contrast `--text-primary` label and cursor-locked auto-scroll.
  24. **Single-Pane Configurations Modal (`#configModalOverlay`):**
      * Added `src/markup/modals/config_modal.html` (no sidebar) triggered by
        a `28px × 28px` horizontal-sliders icon button (`#configBtn`) on the
        right side of the `Portfolio Holdings` header, with an emerald
        `.has-active` indicator dot when non-default rules are active.
      * Consolidated `Complete Rebalance` (`#completeRebalance`), `Minimum
        Transaction` (`#minBuy`), `Share Price & Quantity Input`
        (`#settingInputModeToggle`), `Fractional Shares`
        (`#settingFractionalSharesToggle`), and `Whole Dollar Rounding`
        (`#settingRoundingToggle`) into uniform `.setting-row` cards.
  25. **Antigravity Workspace Customisations:**
      * Added always-on `AGENTS.md` (and scoped `backend/AGENTS.md`,
        `src/js/parsers/AGENTS.md`), lifecycle hooks in `.agents/hooks.json`
        (`post-edit-build`, `stop-quality-gate`), and operational skills
        (`build-parity-release`, `broker-adapter-onboarding`, `wcag-a11y-audit`).

---

## 3. Business & Monetization Blueprint

### A. Pricing Structure
* **Launch / Founder Phase (First 500 Subscribers):**
  * **Annual Early Bird:** **\$48.00 / year** (framed as **"\$4.00 / month,
    locked in for life"**).
  * **Monthly Plan:** **\$5.00 / month** (serves as the low-friction test
    drive).
  * **Grandfathering Rule:** The \$48/yr rate remains active as long as the
    subscription is continuously maintained. If canceled, future
    resubscriptions are at standard market rates.
* **Mature Phase (Post-500 Subscribers):**
  * **Annual Plan:** **\$60.00 / year** (\$5.00 / month flat, "Save 38%").
  * **Monthly Plan:** **\$8.00 / month** (flexible, cancel anytime).

### B. Merchant of Record (MoR): Lemon Squeezy
* **Why an MoR:** Lemon Squeezy (owned by Stripe) acts as the legal reseller,
  assuming **100% legal liability for calculating, collecting, and remitting
  sales tax, EU VAT, UK VAT, and GST globally**.
* **Fee Structure:** **5.5% + \$0.50** per transaction.
  * **Annual (\$48):** \$3.14 total fee (**6.5% drag**). You net **\$44.86
    upfront on Day 1**.
  * **Monthly (\$5):** \$0.78 total fee (**15.6% drag**). You net **\$4.22 /
    month**.
* **No-Refund Policy / Abuse Prevention:**
  * For intermittent rebalancing tools, free trials and 14-day refund
    guarantees get exploited by hit-and-run users who rebalance once and cancel.
  * **Policy:** *"Cancel anytime with one click; access remains active until
    the end of the paid billing period. No partial refunds."* The \$5 monthly
    plan acts as the paid trial.

### C. Free vs. Pro Feature Boundaries
* **Free:** 1 Portfolio, up to 8 holdings, full mathematical precision, manual
  price entry, local/cloud vault.
* **Pro:** Unlimited Portfolios (Retirement, Taxable, Crypto), unlimited
  holdings, live market data feeds, daily automated drift monitoring crons with
  email alerts.

---

## 4. Technical Roadmap & Immediate Next Tasks

1. **Rebalance Breakdown for Shares Mode (Completed):**
   * Rebalance output features consolidated stacked action badges displaying
     exact share quantities on top and currency trade values below.
   * Whole-share leftover cash tile placed before first position without glow.
   * Expandable decimal precision pill for fractional shares.
2. **Lemon Squeezy Integration:**
   * Frontend: Add `lemon.js` overlay checkout modal to `index.html`.
   * Backend: Implement webhook endpoint `POST /api/webhooks/lemonsqueezy` in
     `backend/src/index.js` with HMAC-SHA256 signature verification.
   * D1 Database: Map webhooks to `tier = 'pro'`, `subscription_status`, and
     `subscription_expires_at` in the existing `accounts` table.
3. **Live Price Feeds & Automated Drift Alerts:**
   * Integrate financial data API (e.g. TwelveData / Finnhub / FMP) with
     Cloudflare KV caching.
   * Add Cloudflare Cron Trigger to monitor drift daily and trigger
     transactional emails via Resend.
   * Architecture: Strictly enforces the Zero-Dollar Blinded Ratio pattern
     specified in `docs/PRO_TIER_SPEC.md`, ensuring all balances, net worth,
     and share counts remain AES-256-GCM encrypted while monitoring unitless
     ratios of the user's latest saved entries.

---

## 5. Development Rules for AI Agents & Developers
1. **Never Push to Git:** Run commits locally on branch `dev` or `main`. The
   user pushes to GitHub.
2. **Preserve User Code:** Do not revert user edits, and strictly preserve
   version tags (currently **`v1.2.2`**).
3. **Strict Parity:** Always mirror changes between
   `c:\Users\willi\Desktop\Rebalancing\index.html` and
   `c:\Users\willi\Desktop\Rebalancing\GitHub\Rebalance\index.html`. Verify with
   `fc.exe /b`.
4. **All Tests Green:** Run `node tests/run_all.js` (or
   `node tests/master_test_suite.js` and `node tests/backend_test_suite.js`)
   before finishing any task. All 304 tests and 3,000 fuzz simulations must
   pass.
5. **Zero-Knowledge & Client-Side File Parsing:** CSV, Excel (.xlsx, .xlsm,
   .xls), and PDF (.pdf) parsing must remain 100% client-side and
   offline-capable without sending user financial files to any remote server.
6. **Maximum Line Length for Code (80 Characters):** A strict hard rule
   mandates that any line of code (HTML, JavaScript, CSS, SQL) must not exceed
   80 characters. Code lines exceeding 80 characters wrap to the next line while
   preserving full functionality, string invariants, and syntax integrity.
   Markdown documentation files (.md) are exempt and flow naturally.

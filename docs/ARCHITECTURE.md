# Architecture & Codebase Technical Guide

This document provides a comprehensive breakdown of the Portfolio Rebalancer
codebase, its architectural principles, cryptographic mechanisms, mathematical
algorithms, and testing invariants.

---

## 1. System Overview & Philosophy

The Portfolio Rebalancer is a **privacy-first, client-side, zero-knowledge
portfolio optimization platform**.

```mermaid
graph TD
    subgraph Client["Client Browser (index.html)"]
        UI["UI Layer (Vanilla HTML5 / CSS3)"]
        State["State Manager (localStorage & Session)"]
        Crypto["Web Crypto API (PBKDF2 + AES-256-GCM)"]
        Math["Rebalancing Engine (Cash & Complete)"]
        UI <--> State
        State <--> Crypto
        UI <--> Math
    end

    subgraph Edge["Cloudflare Edge Network"]
        Worker["Cloudflare Worker API (backend/src/index.js)"]
        D1[("Cloudflare D1 Database (SQLite at Edge)")]
        Worker <--> D1
    end

    Crypto -->|Encrypted Ciphertext Only| Worker
```

### Guiding Principles:
1. **Zero-Knowledge Privacy:** The server never receives raw financial data,
   holding tickers, quantities, or the user's master password. All portfolio
   data is encrypted client-side using AES-256-GCM before syncing to the cloud.
2. **Local-First Resilience:** The application is fully functional offline
   without an internet connection or backend account. Local storage mirrors
   cloud state.
3. **Deterministic Math:** Rebalance allocations strictly adhere to
   mathematical invariants (total funds conserved down to the exact cent,
   weights sum to 100%, zero negative purchases).
4. **Zero-Dependency Core:** The frontend runs on pure modern HTML5, CSS3, and
   Vanilla JavaScript without bloated frameworks (React, Vue, Webpack) or
   runtime dependencies.

---

## 2. Directory & File Breakdown

```
Rebalancing/
├── index.html              # Root distribution (100% parity with GitHub)
├── config.js               # Decoupled config (branding, support, version)
├── docs/
│   ├── ARCHITECTURE.md     # This technical specification
│   ├── CONTEXT.md          # Project executive context & briefing
│   ├── PRO_TIER_SPEC.md    # Monetization, pricing, and MoR specifications
│   ├── implementation_plan.md
│   └── sort_feature_plan.md
└── GitHub/Rebalance/
    ├── index.html          # Primary source Single-Page Application (SPA)
    ├── config.js           # Standalone config module (REBALANCE_CONFIG)
    ├── backend/
    │   ├── src/
    │   │   └── index.js    # Cloudflare Worker API edge handler
    │   ├── schema.sql      # Cloudflare D1 SQL schema (accounts, tokens)
    │   ├── wrangler.toml   # Cloudflare deployment configuration
    │   └── package.json    # Miniflare / Wrangler testing dependencies
    └── tests/
        ├── master_test_suite.js    # 212 unit & integration tests (1-14)
        ├── backend_test_suite.js   # 27 Cloudflare Worker & D1 SQL tests
        ├── fuzz_invariant_suite.js # 3,000 simulation fuzz invariant suite
        ├── test_helper.js          # Mock DOM & Web Crypto environment
        └── run_all.js              # Complete test runner
```

---

## 3. Frontend Architecture (`index.html`)

The frontend is a single monolithic file designed for high portability,
instant loading, and ease of deployment on static hosts (Cloudflare Pages,
GitHub Pages, or local `file:///`).

### A. Modular Structure of `index.html`:
1. **Embedded CSS Design System (`<style>`):**
   * Uses CSS Custom Properties (`--bg-primary`, `--surface-card`,
     `--accent: #10B981`, `--text-primary`, `--radius-pill`).
   * Seamless light/dark mode theming with smooth transitions
     (`data-theme="light"` / `data-theme="dark"`).
   * Fully responsive layouts utilizing CSS Grid and Flexbox with mobile
     media queries.
2. **Accessible HTML5 Markup (`<body>`):**
   * Header with brand tag (`v1.2.2`), account controls, and settings gear.
   * Portfolio Inputs: Total Deposit, Minimum Purchase threshold, and Mode
     toggles.
   * Holdings Table: Dynamic grid supporting both 5-column (Current Value)
     and 6-column (Share Price & Quantity) layouts.
   * Output Section: Summary cards, allocation lists, cash remainder alerts,
     and comparative progress bars.
   * Modals: Settings & Preferences, Authentication (Sign In / Register),
     Account Management, Emergency Recovery, and Financial Disclaimers.
3. **Embedded JavaScript Application Engine (`<script>`):**
   * Reactive state synchronization via `saveFormData()` and `loadFormData()`.
   * Input formatting, currency conversions, and DOM rendering.
   * Rebalancing mathematical algorithms.

### B. Dual Input Mode Architecture
Users can toggle between two primary holding input modes in **Settings ->
Preferences**:

```mermaid
flowchart LR
    Toggle{"Input Mode Setting"}
    Toggle -->|Value Mode| ModeVal["5-Col: [Ticker] [Value] [Target %]"]
    Toggle -->|Shares Mode| ModeShares["6-Col: [Ticker] [Price] [Qty] [Target]"]
    ModeShares --> Calc["Auto-Calculation: Value = Price × Quantity"]
    Calc --> Engine["Rebalancing Engine"]
    ModeVal --> Engine
```

* **Value Mode (Default):** Direct monetary value input (`#val-X`). Ideal for
  multi-asset funds, dollar-based accounts, or quick rebalancing.
* **Shares Mode:** Two separate fields: **Share Price** (`#price-X`) and
  **Quantity** (`#qty-X`).
  * Current value is automatically calculated: $\text{Current Value} =
    \text{Share Price} \times \text{Quantity}$.
  * Supports fractional shares and fractional prices (`step="any"`).
  * State transitions preserve calculated current values when toggling
    between modes.

### C. Rebalancing Calculation Engines
1. **Standard Cash-Injection Rebalance (Buys Only):**
   * Injects new cash deposit without selling existing holdings.
   * Iteratively allocates funds to the most underweight assets until
     targets are reached or funds are exhausted.
   * Enforces `minBuy` threshold: Any purchase smaller than `minBuy` is
     suppressed to avoid inefficient micro-trades.
2. **Complete Rebalance (Buys and Sells):**
   * Reallocates the entire portfolio plus deposit to match target percentages
     perfectly.
   * Calculates precise sell amounts for overweight assets and buys for
     underweight assets.
3. **Conserving Whole-Dollar Rounding (Hamilton-Hare / Largest Remainder):**
   * When whole-number rounding is enabled, normal rounding (`Math.round`)
     causes cash leaks or over-spending.
   * Our algorithm uses the **Largest Remainder Method**: Floors all
     allocations to integer values, sorts fractional remainders in descending
     order, and distributes remaining whole dollars one by one.
   * **Invariant:** $\sum \text{Allocations} \equiv \text{Deposit}$ (guarantees
     zero leaked or created pennies).

### D. Comparative Progress Bars
Located in the Rebalance Breakdown output:
* **Track:** A continuous 6px background track (`--track-bg`).
* **Initial Weight Bar (`alloc-bar-start`):** Represents pre-rebalance
  portfolio weighting.
* **New Weight Bar (`alloc-bar-new`):** Represents post-rebalance weighting in
  bright mint green (`--accent`).
* **Target Marker (`alloc-target-marker`):** A white vertical indicator
  positioned at `targetPct%`.

### E. Dynamic Holdings Sorting Subsystem
Located directly above the holding row remove buttons (`✕`) anchored to the
right of the Target column:
* **UI Structure:** A segmented pill (`.sort-pill-container`) containing:
  * A native styled dropdown (`#sortFieldSelect`) defaulting to `--sort by--`.
  * An integrated direction toggle button (`#sortDirBtn`) with directional
    arrow SVGs ($\blacktriangle$ ascending / $\blacktriangledown$ descending).
* **Mode-Aware Variable Selection:**
  * **Value Mode:** `--sort by--` (default insertion order), `Alphabetical`,
    `Target Weight`, and `Value`.
  * **Shares Mode:** Dynamically introduces `Share Price` and `Quantity`.
    Toggling back to Value mode safely resets sort if ordered by an inactive
    variable (`price` or `qty`).
* **Original Order Restoration:** Every holding tracks its user creation
  order through `_originalIndex: number`. Selecting `--sort by--` instantly
  restores manual input sequence and disables the direction arrow.
* **Column Alignment & Sizing:** Table headers use `padding: 8px 11px;` to match
  `.holding-row` card borders and inner padding (10px + 1px border), with a
  6-column grid (`32px 1.2fr 1.15fr 0.95fr 1.15fr 36px`) guaranteeing 30px+
  clearance before the sort pill.

### F. Spreadsheet 2D Keyboard Grid Navigation Subsystem
Spreadsheet-style navigation provides efficient keyboard workflows across the
holdings table and portfolio controls:
* **2D Coordinate Traversal:**
  * `ArrowDown` and `Enter`: Move focus down the same column.
  * `ArrowUp` and `Shift+Enter`: Move focus up the same column.
  * `ArrowRight` and `ArrowLeft`: Move horizontally across columns, wrapping
    at table borders.
* **Caret-Aware Horizontal Movement:** Arrow keys within text inputs only
  traverse cells when the caret is positioned at the start
  (`selectionStart === 0`) or end of the input text, preventing
  interference with editing.
* **Vertical Header Connectivity:** Moving up from row 1 automatically
  connects to `#minBuyInput`, and up from `#minBuyInput` connects to
  `#depositInput`.
* **Modal Overlay Suppression:** Keyboard grid navigation automatically
  bypasses itself when any modal overlay is active to avoid hijacking modal
  form inputs.

### G. UI Performance & Snappy Hover Response
Interaction responsiveness on the holding row elements (`.holding-row`) was
optimized to eliminate cursor lag:
* **Hardware Acceleration:** Replaced heavy, sluggish 250ms transitions on
  `background-color` and `border-color` with snappy 70ms hardware-accelerated
  transforms (`transform: scale(1.002)`).
* **Layer Hinting:** Applied `will-change: transform` to promote rows to
  dedicated compositor layers, guaranteeing zero hover stutter even with
  dozens of active holdings.

### H. Multi-Phase Architectural Consolidation
During active refactoring, the codebase underwent structural consolidation
that eliminated over 413 lines of redundant code:
* **Modal Lifecycle Standard:** Unified modal open/close lifecycles, background
  scroll locking (`document.body.style.overflow = "hidden"`), escape key
  dispatchers, and backdrop dismissal across settings, info, CSV import, and
  authentication dialogs.
* **Broker CSV Strategy Patterns:** Standardized declarative CSV and
  transaction ledger adapters into reusable inheritance structures:
  `DeclarativeCsvAdapter`, `SnapshotBrokerAdapter`, and
  `TransactionLedgerAdapter`.
* **CSS Token Deduplication:** Replaced duplicate button, input, and modal
  utility classes with shared custom properties.

### I. Decoupled Configuration & Identifier Engine (`config.js`)
Personal identifiers, contact information, operational branding, and backend
endpoints are decoupled from `index.html` into a standalone `config.js` file:
* **Global Accessor (`REBALANCE_CONFIG`):** Exposed on `window` and loaded
  prior to the main SPA script.
* **Fallback Resilience:** `index.html` contains non-destructive
  null-coalescing defaults if `config.js` is absent.
* **Centralized Fields:**
  * Support & Feedback contact (`rebalancecalculator@gmail.com`).
  * App branding, version tag (`v1.2.2`), and metadata.
  * Cloudflare Worker sync endpoints.
* **Test Isolation:** Decoupled config is natively inject-able and mockable in
  headless test runners.

### J. Universal Borderless Surface Hierarchy & Consolidated Badges
The frontend implements an institutional anti-vibe-coding surface hierarchy
inspired by modern wealth management platforms (such as Betashares Direct):
* **Zero Hairline Box Borders:** Outer container cards (`.card`,
  `.visualizer-section`), setup wells, holding rows, stat boxes, and ticker
  pills are borderless (`border: none;`).
* **Tactile Surface Elevation:** Depth and separation are communicated strictly
  through flat surface color steps and ambient drop shadows:
  * Canvas: `#0F1115` (dark) / `#F8F9FA` (light).
  * Card Slabs: `#181B20` (dark) / `#FFFFFF` (light) with `--card-shadow`.
  * Sunken Wells / Tiles: `#121418` (dark) / `#F8F9FA` (light).
* **Consolidated Stacked Action Badges:** In Shares Mode, trade actions are
  rendered as consolidated vertical stacked badges (`.cut-badge.badge-stacked`)
  with the share quantity on top (`+4 Shares`) and monetary amount below
  (`+$450.00`), completely eliminating horizontal text wrapping.
* **Input Affordance Protection:** Interactive text inputs (`.clean-input`,
  `.deposit-input`, `.min-buy-input`) retain crisp 1px borders with active
  focus rings so data entry points remain clear and accessible.

### K. Interactive Clickable Table Headers & Decoupled Chevron System
The holdings ledger replaces the legacy desktop dropdown sort control with an
institutional, Bloomberg-inspired interactive column header system:
* **Interactive Headers on Desktop ($\ge 640\text{px}$):**
  * Column headers (`#`, `Asset`, `Current Value` / `Share Price`, `Quantity`,
    `Target`) function as clickable sort controls (`role="button"`,
    `tabindex="0"`, `aria-sort`).
  * `Asset` defaults to ascending (A $\rightarrow$ Z); numerical fields default
    to descending (highest value first). Secondary clicks toggle direction.
  * Clicking `#` resets the sort to the original user insertion order (`none`).
* **Decoupled Centering & Stacked Chevron SVG:**
  * Column title text is horizontally centered over its respective column input
    via `.table-headers > .header-sortable`.
  * The sort indicator is a dual stacked hollow chevron SVG
    (`.header-sort-chevrons`, 8px $\times$ 11px) positioned absolutely to the
    left of the centered title (`right: calc(100% + 5px); top: 50%;`).
  * Because the chevron is taken out of document flow, its visibility does not
    shift or off-center the title text.
  * Selected direction renders in bright white (1.0 opacity); unselected
    direction is subtly dimmed (0.35 opacity).
  * Only the actively sorted column renders a symbol; unselected columns display
    zero symbols to eliminate visual clutter. Active column text highlights in
    crisp white (`var(--text-primary)`).
* **Responsive Architecture & Test Preservation:**
  * Desktop media query (`@media (min-width: 640px)`) suppresses
    `.sort-header-cell`, granting 100% width and clearance to the `Target`
    column without overlap.
  * Mobile viewports ($< 640\text{px}$) preserve the right-aligned dropdown sort
    pill above touch cards for optimal touch ergonomics.
  * `#tableHeaders`, `#sortPillContainer`, `#sortFieldSelect`, and `#sortDirBtn`
    remain in the DOM and are bidirectionally synchronized with header clicks,
    preserving 100% test suite compatibility.

---

## 4. Cryptographic & Security Architecture

```mermaid
sequenceDiagram
    autonumber
    actor User as User Browser
    participant PBKDF2 as Web Crypto PBKDF2
    participant AES as AES-256-GCM Engine
    participant Edge as Cloudflare Worker API
    participant D1 as D1 Database

    Note over User: User enters Email & Master Password
    User->>PBKDF2: Derive 256-bit Master Key (Salt = Email, 100k iterations)
    PBKDF2-->>User: Master CryptoKey
    User->>User: Compute authHash = SHA-256(MasterKeyHex)

    rect rgb(30, 40, 50)
        Note over User,AES: Local Vault Encryption
        User->>AES: Encrypt Portfolio JSON with MasterKey (12-byte IV)
        AES-->>User: vaultCiphertext (Base64)
    end

    User->>Edge: PUT /api/vault { email, authHash, vaultCiphertext }
    Edge->>D1: Verify authHash against accounts table
    alt Auth Valid
        Edge->>D1: UPDATE accounts SET vault_ciphertext = ?
        Edge-->>User: 200 OK (Sync Successful)
    else Auth Invalid
        Edge-->>User: 401 Unauthorized
    end
```

### Key Security Specifications:
* **Key Derivation:** PBKDF2 with **100,000 iterations of HMAC-SHA-256**. The
  salt is the normalized email address.
* **Symmetric Encryption:** **AES-256-GCM** with a cryptographically secure,
  randomized 12-byte initialization vector (IV) prepended to the ciphertext.
* **Zero-Knowledge Authentication:** The server never receives the Master
  Password or derived Master Key. The client transmits `authHash =
  SHA-256(rawKeyHex)`. Compromise of the server database reveals only auth
  hashes that cannot be reversed to decrypt vaults.
* **Emergency Recovery Key:** 24-character high-entropy Base32 recovery key
  (`rebalance-recover-XXXX-XXXX-XXXX`). Stored in an encrypted recovery
  envelope decryptable only by the recovery key.
* **Clean Slate Account Reset (Option B):**
  * When a user forgets their password and loses their recovery key, they can
    wipe their unreadable encrypted vault and reset credentials without losing
    their subscription.
  * **Free Tier:** Verified via 6-digit email OTP.
  * **Pro Tier:** Verified via **both** 6-digit email OTP **and** the **Last 4
    Digits of the Payment Card on File** (defends against email takeover
    attacks).
  * Rate limited to **3 requests per hour** with a maximum of **3 failed
    attempts** before token revocation.

---

## 5. Backend Architecture (`backend/`)

Hosted on **Cloudflare Workers** with **Cloudflare D1** (distributed SQLite at
the edge).

### Database Tables (`backend/schema.sql`):
1. **`accounts` Table:**
   * `email` (PRIMARY KEY)
   * `auth_hash` (Client-derived SHA-256 hash)
   * `schema_version` (Default 2)
   * `vault_version` (Monotonically incrementing sync counter)
   * `vault_ciphertext` (Base64-encoded encrypted vault)
   * `recovery_envelope` (Encrypted master key backup)
   * `tier` (`'free'` | `'pro'`)
   * `stripe_customer_id` (Customer ID from payment processor)
   * `subscription_status` (`'none'` | `'active'` | `'cancelled'` | `'expired'`)
   * `subscription_expires_at` (ISO timestamp)
2. **`password_reset_tokens` Table:**
   * Tracks temporary 6-digit OTP tokens for Clean Slate resets with 15-minute
     expiration and brute-force attempt counters.

### Security Defenses:
* **Anti-Enumeration:** Registration and reset requests return identical generic
  success messages regardless of whether the email exists in the database.
* **Prepared SQL Statements:** All queries use parameterized bindings
  (`env.DB.prepare().bind().run()`), eliminating SQL injection.
* **Payload Limits:** Rejects requests larger than 64KB with HTTP 413.

---

## 6. Automated Testing Architecture (`tests/`)

Testing is strictly deterministic and executes in Node.js using custom mock
environments without heavyweight browser drivers.

* **Master Suite (`tests/master_test_suite.js`):** **212** tests covering
  core math, DOM, whole-dollar rounding, CSV/PDF, sort, and 2D navigation.
* **Backend Suite (`tests/backend_test_suite.js`):** **27** tests covering
  edge API endpoints, D1 SQL queries, OTP rate limits, and security headers.
* **Fuzz Suite (`tests/fuzz_invariant_suite.js`):** **3,000** simulation runs
  verifying 40,334 invariant assertions.

### Running the Tests:
```powershell
node tests/master_test_suite.js    # Runs all 212 frontend & DOM unit tests
node tests/backend_test_suite.js   # Runs all 27 Cloudflare Worker edge tests
node tests/run_all.js              # Executes complete 239-test verification
```

---

## 7. Development Guidelines & Commitments

1. **Strict 0-Diff Parity:**
   Any change made to `GitHub/Rebalance/index.html` must be immediately
   mirrored to `c:\Users\willi\Desktop\Rebalancing\index.html` and verified via
   `fc.exe /b`.
2. **Git Workflow:**
   * All active development occurs on branch `dev` or `main`.
   * **NEVER push to remote git.** Local commits are made locally; the user
     controls when to push to GitHub.
3. **Testing Gate:**
   No feature or refactor is considered complete until all 239 automated tests
   and 3,000 property-based fuzz simulations pass with 100% success.
4. **Client-Side Privacy:**
   Document parsing (CSV, Excel, PDF) is executed entirely client-side using
   Web Streams and vanilla JS with zero external server dependencies.
5. **Maximum Line Length for Code (80 Characters):**
   A strict hard rule mandates that any line of code (HTML, JavaScript, CSS,
   SQL) must not exceed 80 characters. Any line of code exceeding 80 characters
   must wrap to the next line while ensuring full functionality, string
   invariants, and syntax integrity are preserved. Markdown documentation
   files (.md) are exempt and flow naturally.

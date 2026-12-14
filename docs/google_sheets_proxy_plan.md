# Implementation Plan: Google Sheets Headless Quote Proxy & Edge Cache

**Document ID:** `docs/google_sheets_proxy_plan.md`  
**Target Milestone:** Automated Core ETF & Equity Price Auto-Fill (Shares Mode)  
**Status:** Implemented (Feature-Flagged: `enableLiveQuotes: false`)  
**Prerequisites:** Modular `src/` build pipeline + Cloudflare Worker + D1 backend (`v1.2.2`)  
**Starter Templates:** [`backend/apps_script/core_quotes_proxy.gs`](file:///c:/Users/willi/Desktop/Rebalancing/GitHub/Rebalance/backend/apps_script/core_quotes_proxy.gs), [`backend/apps_script/core_quotes_starter.csv`](file:///c:/Users/willi/Desktop/Rebalancing/GitHub/Rebalance/backend/apps_script/core_quotes_starter.csv)

---

## 1. Executive Summary & Architecture

This plan details the implementation of a **Google Sheets Headless Proxy** decoupled by **Cloudflare Workers & KV Edge Caching** to power free, zero-friction price auto-fill for the top **150–200 benchmark ETFs and blue-chip equities** (ASX & US), while preserving **100% Zero-Knowledge privacy** and **offline `file:///` resilience**.

```mermaid
flowchart LR
    subgraph Upstream["1. Upstream Source (Google Workspace)"]
        GS["Private Google Sheet<br/>(150–200 Core ETFs via =GOOGLEFINANCE)"]
        GAS["Apps Script Web App<br/>doGet() + Shared Secret Token"]
        GS --> GAS
    end

    subgraph Edge["2. Cloudflare Edge Network (backend/)"]
        Cron["Cloudflare Cron Trigger<br/>(Every 30 mins: */30 * * * *)"]
        KV[("Cloudflare KV<br/>QUOTES_KV (core_quotes_v1)")]
        API["Worker Endpoint<br/>GET /api/quotes/core"]
        Cron -->|"Fetch + Merge Valid Quotes"| GAS
        Cron -->|"Write Single JSON Bundle"| KV
        API -->|"Edge Read (0ms, 0 Upstream Calls)"| KV
    end

    subgraph Client["3. Client Browser (src/ -> index.html)"]
        ClientCache["RebalanceSync.fetchCoreQuotes()<br/>(Memory + localStorage TTL Cache)"]
        UI["Shares Mode Auto-Fill &<br/>Explicit Refresh Button"]
        Fallback["Manual Price Entry /<br/>CSV-XLSX-PDF Import Fallback"]
        API -->|"Static Bundle (Zero User Leakage)"| ClientCache
        ClientCache --> UI
        UI -.->|"Unlisted Ticker / Offline"| Fallback
    end
```

### Core Architectural Invariants
1. **Zero-Knowledge Privacy:** Every browser downloads the **exact same** static Core Quote bundle from `GET /api/quotes/core`. The server never receives a user's ticker list, portfolio holdings, or balances.
2. **Swappable Upstream Adapter:** The Google Sheets fetcher lives inside a single isolated function (`fetchUpstreamQuotes(env)`) in `backend/src/index.js`. When revenue justifies upgrading to a commercial EOD/market-data API (e.g., Tiingo, EODHD, Twelve Data), only that backend function changes—zero frontend changes required.
3. **Feature-Flagged Rollout:** Controlled via `REBALANCE_CONFIG.features.enableLiveQuotes` in `config.js` (and `bootstrap_config.js`), defaulting to `false` until the Worker KV and Apps Script endpoint are deployed and verified.
4. **Non-Destructive UX:** Auto-fill only populates **blank** `#price-X` fields in Shares Mode or updates on an explicit **"Refresh Prices"** click; manually typed prices are never silently overwritten.
5. **Staged Commercial Graduation:** Use the Google Sheets Proxy (`fetchUpstreamQuotes(env)`) for free launch and initial paid-tier rollout; once paying Pro customers are onboard, negotiate a startup/indie commercial license with providers such as Twelve Data, Tiingo, or EODHD (specifically inquiring about EOD-only or server-side Drift Radar pricing)—or remain on the isolated adapter until recurring Pro revenue covers a standard commercial license (and swap before any asset sale/acquisition). Anchor Pro positioning on \$0-API-cost features (**Unlimited Portfolios**, **Household Consolidated View**, and **Multi-Device Cloud Sync**) rather than promising live quote SLAs.
6. **Neutral Attribution & Shutdown Resilience:** Never reference Google Finance or Google Sheets in public UI copy, tooltips, or marketing—label quotes neutrally (e.g., `"Core ETF Reference Prices (Delayed)"`). Preserve `stale: true` KV retention, manual price entry, and CSV/Excel/PDF import as first-class fallbacks so an overnight script suspension never breaks the calculator.

---

## 2. Phase 1: Google Sheet & Apps Script Endpoint

### A. Google Sheet Schema (`CoreQuotes`)
Keep the sheet strictly within **150–200 rows** (Google Sheets' `=GOOGLEFINANCE()` calculation engine begins lagging or returning `#N/A` above ~250 active formulas).

| Column | Header | Example Value | Notes |
| :---: | :--- | :--- | :--- |
| **A** | `ticker` | `VAS.AX` | Canonical lookup key (uppercase). |
| **B** | `google_symbol` | `ASX:VAS` | Exact `=GOOGLEFINANCE()` symbol syntax. |
| **C** | `exchange` | `ASX` | Exchange identifier (`ASX`, `NYSEARCA`, `NASDAQ`, `FX`). |
| **D** | `currency` | `AUD` | Quote currency (`AUD`, `USD`). |
| **E** | `price` | `=IFERROR(GOOGLEFINANCE(B2,"price"),"")` | Numeric price or empty string on error. |
| **F** | `updated_at` | `=IF(ISNUMBER(E2),NOW(),"")` | Formula evaluation timestamp. |

### B. Apps Script Web App (`doGet`)
Host the Google Sheet and Apps Script under a **dedicated, isolated Google account** (never a personal Gmail or `rebalancecalculator@gmail.com`). Deploy a read-only Google Apps Script bound to the sheet (`Execute as: Me`, `Who has access: Anyone`, gated by a shared secret token in query/header):
* Validates `e.parameter.token === PropertiesService.getScriptProperties().getProperty('PROXY_TOKEN')`.
* Iterates rows `2..N`, keeping only rows where `typeof price === 'number' && isFinite(price) && price > 0`.
* Separates `type === 'FX'` (e.g. `USDAUD`, `AUDUSD`) into `fx` and equities/ETFs into `quotes`.
* Returns compact JSON:
  ```json
  {
    "ok": true,
    "source": "sheets_proxy",
    "updatedAt": "2026-12-08T06:00:00.000Z",
    "count": 152,
    "fx": { "USDAUD": 1.54, "AUDUSD": 0.65 },
    "quotes": {
      "VAS.AX": { "p": 98.45, "c": "AUD", "ex": "ASX" },
      "VOO": { "p": 542.10, "c": "USD", "ex": "NYSEARCA" }
    }
  }
  ```

---

## 3. Phase 2: Cloudflare Worker Cache & Endpoint (`backend/`)

### A. Infrastructure Configuration ([`backend/wrangler.toml`](file:///c:/Users/willi/Desktop/Rebalancing/GitHub/Rebalance/backend/wrangler.toml))
Add a KV namespace binding and a **30-minute** scheduled Cron Trigger (`*/30 * * * *`, 48 runs/day — matching `=GOOGLEFINANCE()`'s ~15–20 min delay while staying well within Cloudflare KV's 1,000 writes/day free limit):
```toml
[[kv_namespaces]]
binding = "QUOTES_KV"
id = "<kv_namespace_id>"

[triggers]
crons = ["*/30 * * * *"]
```
Set Worker secrets via `wrangler secret put`:
* `SHEETS_PROXY_URL` — Deployed Apps Script `/exec` URL.
* `SHEETS_PROXY_TOKEN` — High-entropy shared secret.

### B. Worker Implementation ([`backend/src/index.js`](file:///c:/Users/willi/Desktop/Rebalancing/GitHub/Rebalance/backend/src/index.js))
All new code must strictly obey the **$\le 80$ character line-length limit** and existing security headers.

1. **Isolated Upstream Fetcher (`fetchUpstreamQuotes(env)`):**
   * Calls `${env.SHEETS_PROXY_URL}?token=${encodeURIComponent(env.SHEETS_PROXY_TOKEN)}` with `redirect: "follow"` (handling Google Apps Script `302` redirects) and an `AbortSignal.timeout(10000)` guard.
   * Validates JSON structure and numeric prices (`> 0`).
2. **Last-Known-Good Merge (`refreshCoreQuotesCache(env)`):**
   * Reads existing `core_quotes_v1` from `env.QUOTES_KV`.
   * For every ticker in the previous snapshot that is temporarily missing or `#N/A` in the latest sheet response, preserves the prior `{ p, c, ex }` with `stale: true` so transient Google Finance glitches never break user auto-fill.
   * Skips `env.QUOTES_KV.put()` when `quotes` and `fx` are unchanged (saving KV writes overnight and on weekends); otherwise writes the single updated JSON bundle to `core_quotes_v1`.
   * **Drift Radar Staleness Guard:** Any future Pro Drift Radar cron must **never** dispatch rebalance alert emails based on a quote marked `stale: true` or older than 24 hours.
3. **Cron Handler (`scheduled(event, env, ctx)`):**
   * Exported alongside `fetch(request, env, ctx)` in `backend/src/index.js`.
   * Invokes `ctx.waitUntil(refreshCoreQuotesCache(env))`.
4. **Public Read Route (`GET /api/quotes/core`):**
   * Reads `core_quotes_v1` from `env.QUOTES_KV`.
   * If missing (cold cache), optionally triggers one lazy `refreshCoreQuotesCache(env)` or returns `503` `{ error: "Quotes cache warming" }`.
   * Returns `200 OK` with `Cache-Control: public, max-age=900` and standard CORS headers (`getCorsHeaders(request)`).

---

## 4. Phase 3: Frontend Quote Client & UI Integration (`src/` & `config.js`)

### A. Configuration Flag ([`config.js`](file:///c:/Users/willi/Desktop/Rebalancing/GitHub/Rebalance/config.js) & [`src/js/config/bootstrap_config.js`](file:///c:/Users/willi/Desktop/Rebalancing/GitHub/Rebalance/src/js/config/bootstrap_config.js))
* Add `enableLiveQuotes: false` under `features` in both `config.js` and `bootstrap_config.js` fallback defaults.
* Mirror `config.js` to `c:\Users\willi\Desktop\Rebalancing\config.js` (`fc.exe /b`).

### B. Client Quote Service ([`src/js/api/worker_client.js`](file:///c:/Users/willi/Desktop/Rebalancing/GitHub/Rebalance/src/js/api/worker_client.js))
* Add `RebalanceSync.fetchCoreQuotes(forceRefresh = false)`:
  * Returns `null` immediately if `!getAppConfig().features?.enableLiveQuotes` or `!this.apiBaseUrl` (offline / `file:///` / Node test mode).
  * Caches the bundle in memory and `localStorage` (`rebalance_core_quotes`) with a 15-minute client TTL so repeated ticker edits make zero network calls.
* Add `lookupCoreQuote(ticker, quotesBundle, defaultMarket)`:
  * Normalizes input (`trim().toUpperCase()`).
  * Resolves explicit exchange suffixes (`VAS.AX`, `VOO`) directly; for bare tickers that collide across exchanges (e.g. `IVV` vs `IVV.AX`, `VAS` vs `VAS.AX`), disambiguates using a user-selected **Default Market / Exchange** preference (`ASX` vs `US` in Settings) rather than guessing silently.

### C. Non-Destructive UI Auto-Fill ([`src/js/ui/table_view.js`](file:///c:/Users/willi/Desktop/Rebalancing/GitHub/Rebalance/src/js/ui/table_view.js) & [`src/markup/workspace.html`](file:///c:/Users/willi/Desktop/Rebalancing/GitHub/Rebalance/src/markup/workspace.html))
1. **Explicit Refresh Control:**
   * Add a compact **"Refresh Prices"** icon button (`#btnRefreshQuotes`) next to `#csvUploadBtn` in the `Portfolio Holdings` `.section-header` (hidden when `!isSharesInputMode()` or `!enableLiveQuotes`).
2. **On-Blur / On-Ticker-Match Auto-Fill:**
   * In Shares Mode, when a user finishes typing a ticker (`onblur` or ticker change) and `#price-X` is currently **empty**, auto-fill `h.p` from `lookupCoreQuote()`, recalculate `h.v = p * q`, save state, and trigger `scheduleReactiveCalculation()`.
   * If the user has already typed a custom price (`h.p !== ""`), **do not overwrite** it automatically; only explicit `#btnRefreshQuotes` updates existing prices.
3. **Currency Clarity, Neutral Labels & Stale Status Note:**
   * Label price metadata neutrally (`"Core ETF Reference Prices (Delayed)"`, never referencing Google Finance). Because `#settingCurrencySelect` (`src/markup/modals/settings_modal.html`) groups `USD / AUD / CAD / NZD` under `$`, display the matched symbol and quote currency subtly in the refresh status toast (e.g., `"Updated 4 prices (IVV.AX · AUD, VOO · USD)"`) and indicate if any price is stale rather than silently converting across currencies.
4. **Preserved Guards:**
   * Do not alter `#tableHeaders`, `#portfolioContainer`, `#btnAddAsset`, `keyboard_grid.js` navigation, or `onboarding_view.js` freeze guards.

---

## 5. Phase 4: Ticker Curation Strategy (When & How to Choose)

| Milestone | Target Count | Selection Method | Purpose |
| :--- | :---: | :--- | :--- |
| **During Build (Phase 1–3)** | **20–30 tickers** | ~15 top ASX ETFs (`VAS.AX`, `VGS.AX`, `A200.AX`, `NDQ.AX`, `DHHF.AX`, `BGBL.AX`, `IOZ.AX`, `IVV.AX`) + ~15 top US ETFs (`VOO`, `VTI`, `VXUS`, `QQQ`, `SPY`, `VT`, `BND`) + `USDAUD`/`AUDUSD` | Validate symbol normalization, `.AX` vs US matching, `#N/A` resilience, and UI behavior without wasting setup time. |
| **Pre-Launch (Post-Verification)** | **150 static tickers** | Public market-cap / FUM rankings (top ~70 ASX ETFs & blue chips + top ~80 US ETFs & S&P 100 leaders) | Covers ~90%+ of passive index portfolios out of the box with zero code deploys. |
| **Post-Launch Hybrid (Pro Drift Radar)** | **+50 dynamic slots** *(200 total max)* | Anonymized single-ticker frequency counts from opt-in `drift_profiles` in D1 (excluding the 150 static tickers) | Expands coverage to popular community stocks without touching Zero-Knowledge free users. |

### Hybrid 150 + 50 Architecture & Guardrails
* **Zero-Knowledge Boundary:** Free and non-opted-in users remain 100% zero-knowledge (zero ticker telemetry). Only Pro users who explicitly enable Drift Radar (`drift_profiles`) contribute anonymized **single-ticker counts** (never linked to emails or portfolio groupings), disclosed in the Drift Radar opt-in copy.
* **200-Row Sheet Cap:** Keep `150` static + `50` dynamic = `200` total rows so `=GOOGLEFINANCE()` stays within its reliable latency ceiling.
* **Apps Script Pull-Sync (No OAuth in Worker):** Expose a token-protected Worker endpoint (`GET /api/internal/top-tickers`) returning the top 50 non-static tickers from `drift_profiles`. A daily/weekly Apps Script time-driven trigger inside Google Sheets fetches this list and writes rows `152–201`, avoiding Google Service Account OAuth2 signing in Cloudflare Workers.
* **Anti-Noise Rules:** Require a minimum holding count (`>= 2` or `>= 3` distinct `drift_profiles`) and refresh the dynamic 50 slots at most once per day/week so typos or single-user edge cases do not churn formulas.

---

## 6. Phase 5: Verification, Line-Length & Parity Gate

1. **Backend Tests ([`tests/backend_test_suite.js`](file:///c:/Users/willi/Desktop/Rebalancing/GitHub/Rebalance/tests/backend_test_suite.js)):**
   * `GET /api/quotes/core` returns `200` with cached KV JSON and `Cache-Control` header.
   * `GET /api/quotes/core` handles empty KV gracefully (`503` or lazy warm).
   * `refreshCoreQuotesCache()` preserves last-known-good price with `stale: true` when upstream returns `#N/A` or non-numeric values.
2. **Frontend Tests ([`tests/master_test_suite.js`](file:///c:/Users/willi/Desktop/Rebalancing/GitHub/Rebalance/tests/master_test_suite.js)):**
   * `lookupCoreQuote()` normalizes case/whitespace and resolves `.AX` / US tickers.
   * Auto-fill populates blank `#price-X` in Shares Mode and preserves manually entered prices.
   * Explicit refresh updates matched rows and leaves unlisted tickers untouched for manual entry.
   * Feature flag `enableLiveQuotes: false` cleanly disables network calls and keeps offline `file:///` 100% functional.
3. **Build, 80-Char Lint & Parity:**
   * Run `node scripts/build.js` (confirm `0 violations` of the 80-character hard limit).
   * Run `node tests/run_all.js` (confirm 100% pass across all master, fuzz, and backend tests).
   * Mirror `index.html` and `config.js` to `c:\Users\willi\Desktop\Rebalancing\` and verify `fc.exe /b` reports `no differences encountered`.

# Pro Tier Specification & Monetization Blueprint

This document defines the product tiering, pricing strategy, economic modeling,
and payment infrastructure for the Portfolio Rebalancer. It serves as the
single source of truth for all future development relating to paid accounts,
subscriptions, and billing.

---

## 1. Product Tiering Philosophy: "Never Paywall the Math"

### Core Principle
> **Never paywall arithmetic. Paywall convenience, ongoing compute, external
> API costs, and scale.**

Calculating fractional shares, rounding whole shares, or determining optimal
allocations costs \$0.00 in compute and runs entirely on the user's browser.
Artificially crippling the mathematical engine or forcing a cash remainder
behind a paywall creates immediate backlash, negative reviews, and prompts
users to revert to spreadsheets. 

Trust is our primary growth engine. The free tier must remain mathematically
complete, privacy-respecting, and exceptionally useful on its own.

### Feature Matrix

| Feature | Free | Pro | Rationale |
| :--- | :---: | :---: | :--- |
| **Math Engine** | Full | Full | Pure client math; builds trust. |
| **Input Modes** | Both | Both | Whole rounding & fractional division. |
| **Rebalance** | Both | Both | Core rebalance is unrestricted. |
| **Privacy** | PBKDF2/AES | PBKDF2/AES | Zero-knowledge security standard. |
| **Portfolios** | 1 | Unlimited | Multi-portfolio isolation. |
| **Holdings** | Up to 8 | Unlimited | Simple vs complex portfolios. |
| **Prices** | Core ETFs | Core + Manual | Free quotes build user trust. |
| **Drift Radar** | Manual | Daily 5 PM | Automated email alerts on drift. |
| **Cloud Sync** | 1 Portfolio | Unlimited | Syncs across all devices cleanly. |
| **Household** | None | Consolidated | Bird's-eye aggregated allocation. |

---

## 2. Pricing Structure & Anchor Economics

Rebalancing is an **intermittent activity** (conducted monthly, quarterly, or
bi-annually). Relying purely on month-to-month billing results in high seasonal
churn (subscribing for 1 month, rebalancing, and canceling). 

To solve this, we use **Price Anchoring**:

### Founder / Launch Phase (First 500 Subscribers)
* **Annual Early Bird:** **\$48.00 / year** (framed as **"\$4.00 / month, locked
  in for life"**).
* **Monthly Plan:** **\$5.00 / month** (low-friction test drive).
* **Grandfathering:** The \$48/yr rate remains active as long as the
  subscription is maintained continuously.

### Mature Phase (Post-500 Subscribers)

| Plan | Price | Framing Anchor | Effective Monthly |
| :--- | :--- | :--- | :--- |
| **Annual (Default)** | **\$60.00 / yr** | **"Save 38%"** | **\$5.00 / mo** |
| **Monthly** | **\$8.00 / mo** | **"Cancel anytime"** | **\$8.00 / mo** |

### Why This Pairing Works
1. **Clean Cognitive Math:** \$60 / 12 = **\$5.00/month flat**. Users instantly
   understand the value without cognitive friction.
2. **Portfolio Perspective:** On a modest \$20,000 to \$50,000 portfolio,
   \$60/year is only **0.12% to 0.30%** of assets—vastly cheaper than financial
   advisors (1.00%) or heavy tracking tools (\$100–\$150/year).
3. **High Upfront LTV:** The annual savings nudges 80%+ of converting users
   into the upfront plan, eliminating monthly churn and providing upfront cash
   flow.

---

## 3. Merchant of Record (MoR) Architecture: Lemon Squeezy

We use **Lemon Squeezy** (acquired by **Stripe** in July 2024) as our
**Merchant of Record (MoR)**.

### Why an MoR Instead of Standard Stripe?
* **Zero Tax Liability:** Standard Stripe is merely a payment processor; the
  developer is legally liable for registering, collecting, and filing sales
  tax/VAT across 50 US states, the EU (VAT OSS), the UK (HMRC), and Australia
  (GST).
* **Authorized Reseller:** Lemon Squeezy legally acts as the reseller. They
  calculate, collect, and remit all global taxes under their corporate entity.
  The developer receives clean, consolidated payouts with zero
  multi-jurisdiction tax filings.
* **Stripe Infrastructure:** Backed by Stripe's global banking rails, fraud
  prevention, and uptime.

### Transaction Fee Modeling

Lemon Squeezy charges **5.5% + \$0.50** per recurring subscription transaction
(+1.5% for international non-US cards):

```mermaid
flowchart LR
    subgraph AnnualPlan["Annual Plan ($60/yr)"]
        direction TB
        A1["Customer Pays: $60.00"] --> A2["Fixed Fee: $0.50 (1x)"]
        A1 --> A3["Percent Fee: $3.30 (5.5%)"]
        A2 & A3 --> A4["Total Fee: $3.80 (6.33%)"]
        A4 --> A5["Net Take-Home: $56.20 Upfront"]
    end

    subgraph MonthlyPlan["Monthly Plan ($8/mo)"]
        direction TB
        M1["Customer Pays: $8.00/mo"] --> M2["Fixed Fee: $0.50"]
        M1 --> M3["Percent Fee: $0.44 (5.5%)"]
        M2 & M3 --> M4["Total Fee: $0.94/mo (11.75%)"]
        M4 --> M5["Net Take-Home: $7.06/mo ($84.72/yr)"]
    end
```

### Key Fee Takeaways:
* **The Fixed \$0.50 Fee Punishes Monthly Billing:** On \$8/mo, the \$0.50 fixed
  charge eats 6.25% of revenue by itself, driving total fees to **11.75%**.
* **Annual Maximizes Margins:** On \$60/yr, the fixed fee is paid only once,
  keeping total fees down to **6.33%** and leaving **\$56.20 net** on Day 1.
* **The Spread is Justified:** Charging \$8/mo absorbs the \$0.90+ fee drag and
  covers monthly churn risk, while preserving healthy margins.

---

## 4. Technical Integration Architecture

### Database Schema (Cloudflare D1)
The `accounts` table in `backend/schema.sql` is configured for subscription
tracking:

```sql
CREATE TABLE accounts (
    email TEXT PRIMARY KEY,
    auth_hash TEXT NOT NULL,
    schema_version INTEGER NOT NULL DEFAULT 2,
    vault_version INTEGER NOT NULL DEFAULT 1,
    vault_ciphertext TEXT,
    recovery_envelope TEXT,
    tier TEXT NOT NULL DEFAULT 'free',                 -- 'free' | 'pro'
    stripe_customer_id TEXT,                          -- Customer ID
    subscription_status TEXT NOT NULL DEFAULT 'none', -- 'none' | 'active'
    subscription_expires_at TEXT,                     -- ISO timestamp
    preferences TEXT NOT NULL DEFAULT
        '{"currency":"USD","theme":"auto","autoSync":true}',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    last_login_at TEXT NOT NULL
);
```

### Frontend Checkout Flow (`index.html`)
1. User clicks **"Upgrade to Pro"**.
2. Lemon Squeezy's hosted overlay modal is triggered via `lemon.js`:
   ```javascript
   function openLemonCheckout(variantId) {
       const email = currentAccount?.email || '';
       const base = 'https://rebalance.lemonsqueezy.com/buy/' + variantId;
       const encEmail = encodeURIComponent(email);
       const checkoutUrl =
           `${base}?checkout[email]=${encEmail}` +
           `&checkout[custom][user_email]=${encEmail}`;
       LemonSqueezy.Url.Open(checkoutUrl);
   }
   ```
3. When checkout succeeds, `lemon.js` fires a `Checkout.Success` event in the
   browser, prompting the client to refresh its session and instantly reveal
   Pro features.

### Backend Webhook Handler (`backend/src/index.js`)
* **Endpoint:** `POST /api/webhooks/lemonsqueezy`
* **Security:** Verifies the `X-Signature` HMAC-SHA256 header using
  `crypto.subtle` against `env.LEMONSQUEEZY_WEBHOOK_SECRET`.
* **Events Handled:**
  * `subscription_created` / `order_created`:
    ```sql
    UPDATE accounts 
    SET tier = 'pro', subscription_status = 'active',
        subscription_expires_at = ? 
    WHERE email = ?;
    ```
  * `subscription_updated`: Updates renewal date or tier.
  * `subscription_cancelled`: Keeps `tier = 'pro'` until
    `subscription_expires_at`, sets `subscription_status = 'cancelled'`.
  * `subscription_expired`: Reverts `tier = 'free'`, sets
    `subscription_status = 'expired'`.

### Customer Billing Management (Self-Serve Portal)
* No custom billing management code or credit card update forms are needed in
  the application.
* Lemon Squeezy provides a hosted **Customer Portal**.
* A simple *"Manage Subscription"* link in Settings -> Account redirects the
  user to their authenticated Lemon Squeezy billing portal.

### Clean Slate Reset Security for Pro Accounts
* When a Pro user forgets their master password and loses their emergency
  recovery key, Option B allows wiping unreadable vaults to restore account
  access.
* To prevent email takeover attacks against paid subscriptions, Pro accounts
  require verifying **both** a 6-digit email OTP **and** the **Last 4 Digits of
  the Payment Card on File** (cross-checked against the payment processor
  customer record).

### Drift Radar Architecture: Zero-Dollar Blinded Ratios (Privacy by Design)

Automated drift alerts monitor a user's portfolio daily while they are offline.
To eliminate the "Pay-for-Less-Security Paradox" (where paid users have weaker
privacy than free users), the intended architecture strictly enforces the
**Zero-Dollar Blinded Ratio** pattern:

1. **Master Vault Remains 100% Zero-Knowledge Encrypted:**
   * All account balances, total portfolio net worth, uninvested cash deposits,
     individual holding dollar values, broker account names, rebalancing
     history, and notes remain encrypted client-side via AES-256-GCM.
   * The server never possesses the master key and can never decrypt the vault.

2. **Opt-In Only (Default OFF):**
   * Drift Radar is strictly opt-in via a user toggle in Settings.
   * Disabling the toggle instantly deletes the drift profile record from the
     database, leaving zero unencrypted data on the server.

3. **Latest State Tracking via Unitless Ratios:**
   * Whenever a Pro user modifies their portfolio (adding assets, adjusting
     weights, or executing a rebalance) and performs a cloud sync, the client
     browser calculates unitless mathematical ratios directly from the
     **latest state of the active holdings table**:
     * **Value Mode:** The browser divides each holding's dollar value by the
       total portfolio value to produce unitless baseline weights:
       `Ratio_i = Value_i / TotalValue` (e.g. `[0.60, 0.40]`). Zero dollar
       amounts are ever transmitted.
     * **Shares Mode:** The browser normalizes share quantities into relative
       unit ratios: `Ratio_i = Quantity_i / min(Q)` (e.g. `[3.0, 7.0]`). Exact
       share counts and account balances are completely blinded.

4. **What the Server Stores in D1 (`drift_profiles`):**
   * `email`: User account identifier for dispatching alert emails.
   * `tickers`: Target ticker symbols (e.g. `["VTI", "BND"]`).
   * `latest_ratios`: The unitless share or weight ratios from latest sync.
   * `target_weights`: The user's target percentages (e.g. `[0.60, 0.40]`).
   * `threshold`: The user's trigger band (e.g. `0.05` for 5% drift).
   * `updated_at`: Timestamp of the latest ratio update.

5. **Daily Background Cron Execution (Cloudflare Cron Triggers):**
   * Daily at 5:00 PM market close, a Cloudflare Worker Cron Trigger wakes up.
   * It fetches closing market prices for active tickers (cached in Cloudflare
     KV via financial market APIs like Finnhub or TwelveData).
   * It applies current prices to the user's latest ratios to evaluate drift:
     $$\text{Weight}_i = \frac{P_i \times R_i}{\sum (P_j \times R_j)}$$
     $$\text{Drift}_i = |\text{Weight}_i - \text{Target}_i|$$
   * If any asset's drift exceeds the user's threshold, it dispatches an email
     via Resend: *"Your portfolio has drifted on VTI. Open your encrypted vault
     to rebalance."*

6. **Breach Immunity & Privacy Guarantee:**
   * Even in a catastrophic database compromise, an attacker only sees unitless
     ratios of public tickers.
   * An investor with \$1,000 has the exact same drift profile as an investor
     with \$10,000,000. No attacker can determine wealth, net worth, cash
     balances, or account numbers.

---

## 5. Support & Feedback Infrastructure

* **Decoupled Support Routing:** All customer support, dispute inquiries, and
  feedback communications route through the decoupled configuration module
  defined in [`config.js`][config-file] via `REBALANCE_CONFIG.supportEmail`:
  ```javascript
  supportEmail: 'rebalancecalculator@gmail.com'
  ```
* **Privacy & Decoupling:** Eliminates personal identifier exposure across
  public, documentation, and client-facing interfaces while providing users
  with a dedicated contact channel for billing and application feedback.

[config-file]:
  file:///c:/Users/willi/Desktop/Rebalancing/GitHub/Rebalance/config.js

# Legal, Regulatory & Infrastructure Risk Considerations

This document codifies the essential legal, accessibility, regulatory, and
cloud infrastructure safeguards for the **Rebalance** application. It
synthesizes industry compliance frameworks, lessons from consumer-facing SaaS
litigation trends (ADA Title III, TCPA, FTC dark pattern enforcement), and edge
serverless "Denial of Wallet" risk mitigation.

---

## 1. Web Accessibility & ADA Title III Compliance

Over 5,000 web accessibility lawsuits are filed annually under Title III of the
Americans with Disabilities Act (ADA), with more than 60% targeting startups and
small-to-medium businesses. In the FinTech space, inaccessible mathematical or
tabular data creates immediate legal liability.

### Key Mandates & Implementation Standards:
1. **Full Keyboard-Only Navigability (WCAG 2.1 Principle 2 - Operable):**
   - Every interactive control (inputs, buttons, modal triggers, table row
     removers) must be reachable and actionable via `Tab`, `Shift+Tab`, `Enter`,
     and `Space`.
   - Modals and dialogs must trap focus when active and close cleanly on `Esc`.
   - Visible, high-contrast focus rings (`outline: 2px solid var(--accent)`)
     must be rendered on `:focus-visible`. Never strip outlines with
     `outline: none` without providing an accessible equivalent.
2. **Color Contrast Ratios (WCAG 2.1 AA/AAA - Contrast Minimum):**
   - Standard body and tabular numeral text must achieve a contrast ratio of at
     least **4.5:1** against its background in both Light Mode and Dark Mode.
   - Large text ($\ge 18$pt or bold $\ge 14$pt) and UI boundary controls must
     achieve at least **3.0:1**.
   - Subordinate text (labels, hints) must never drop below **3.5:1**; avoid
     faint low-contrast gray text on dark backgrounds.
3. **Screen Reader Semantics & Non-Text Elements (WCAG 1.1 - Text Alternatives):**
   - All icon-only buttons (e.g. delete row trash icons, sort chevrons, theme
     toggles) must include explicit `aria-label` or `title` attributes.
   - Interactive SVG charts (such as the Donut Allocation chart) must provide an
     accessible text summary or fallback table representing the underlying
     percentages.

---

## 2. Infrastructure Protection & "Denial of Wallet" Mitigation

Modern serverless architectures (Cloudflare Workers, Netlify, Supabase, AWS
Lambda) bill on bandwidth, invocations, or database row operations. Uncapped
endpoints and unauthenticated scrapers can trigger catastrophic financial bills
or service termination.

### Core Protections Implemented:
1. **Edge Request & Bandwidth Caps:**
   - Strict body size limit of **100 KB** on all incoming Worker POST/PUT
     requests (`413 Payload Too Large`), preventing memory exhaustion and large
     payload flooding.
   - Single-file zero-dependency architecture eliminates external CDN runtime
     dependencies (SheetJS, Google Fonts, font-awesome), reducing bandwidth drag
     to near zero.
2. **Rate Limiting & Anti-Brute-Force Safeguards:**
   - Clean Slate reset OTP endpoints (`/api/account/request-reset`) enforce a
     strict limit of **3 requests per hour per email address**.
   - OTP code verification enforces a maximum of **5 failed attempts** before
     the reset token is permanently revoked.
3. **No Direct Database Exposure (No Public Anon Keys):**
   - Unlike common Firebase or Supabase configurations where row-level security
     (RLS) is accidentally left disabled, Cloudflare D1 is strictly inaccessible
     from the public web.
   - All database reads and writes execute through authenticated Cloudflare
     Worker endpoints behind verified cryptographic Bearer tokens.
4. **Recursive Execution & Loop Prevention:**
   - Client calculations and reactive UI loops are strictly debounced
     (100ms–200ms) with calculation lock guards to prevent runaway browser
     CPU cycles or infinite sync API loops.

---

## 3. Financial Regulatory Boundaries & Disclaimers

Rebalance provides deterministic mathematical calculation and target weight
rebalancing for self-directed portfolios. It is **not** a licensed financial
advisor or registered broker-dealer.

### Legal Requirements:
1. **"Not Financial Advice" Statutory Disclaimer:**
   - The application must prominently display an educational disclaimer:
     > *"Rebalance is a portfolio allocation calculator designed for informational and mathematical organization purposes only. It does not provide financial, tax, or investment advice, nor does it recommend the purchase or sale of any specific security or asset class. Users are solely responsible for executing their own investment decisions."*
2. **No Deceptive Marketing or Guaranteed Return Claims:**
   - Ban unsubstantiated performance claims (e.g. "Rebalance beats the market",
     "Guaranteed 12% alpha", "Eliminates investment risk").
   - Framing must remain purely objective: portfolio organization, drift
     reduction, and value-conserving rounding.
3. **Regulatory Jurisdiction Boundaries:**
   - Australian Financial Services License (AFSL) under ASIC: The tool provides
     factual information and mathematical calculation tools only. It does not
     provide general or personal financial product advice under s766B of the
     Corporations Act 2001 (Cth).
   - United States SEC / FINRA: The tool operates within the publisher's
     exemption (bona fide publication of regular calculations without personal
     tailoring).

---

## 4. Merchant of Record (MoR) & Consumer Billing Compliance

For Pro tier subscription billing (via Lemon Squeezy or Stripe), consumer
protection laws mandate transparency to prevent chargebacks and FTC enforcement
actions.

### Requirements:
1. **Clear, Explicit Recurring Billing Disclosures:**
   - Subscription pricing (e.g. $4.99/mo or $49/yr) must state clearly whether
     it auto-renews and the exact date of upcoming billing.
2. **Zero Dark Patterns in Cancellation:**
   - Unsubscribing or canceling must be as simple as subscribing (one-click
     access to the Lemon Squeezy/Stripe customer management portal).
   - No forced telephone calls, hidden cancellation buttons, or deceptive
     opt-out flows.
3. **Transparent Refund Terms:**
   - Document a clear 14-day or 30-day refund policy for annual purchases to
     mitigate chargebacks and Merchant of Record fee penalties.

---

## 5. Privacy, Data Minimization & Consent

Under GDPR (Europe), CCPA/CPRA (California), and the Australian Privacy Act
1988, handling user financial information carries stringent liability.

### Requirements:
1. **True Zero-Knowledge Privacy Standard:**
   - Portfolio asset holdings, share counts, and balances are encrypted client-
     side via AES-256-GCM prior to transmission.
   - The edge server and D1 database store only opaque ciphertext. The server
     never possesses the encryption keys.
   - Marketing statements regarding privacy must match the technical reality
     (never state "military-grade 1024-bit" or inaccurate marketing jargon).
2. **Right to Erasure & Clean Slate Reset (GDPR Article 17):**
   - The Clean Slate reset workflow allows complete, irreversible purging of
     encrypted cloud vaults and recovery keys.
   - A dedicated account deletion mechanism must exist to remove email and
     subscription records from D1 upon request.
3. **No Marketing Telemetry on Financial Data:**
   - Zero third-party ad pixels (Facebook Pixel, TikTok pixel) or behavioral
     tracking cookies.
   - Local storage is restricted exclusively to essential application state and
     user-selected preferences.


# Rebalance Project Rules

Always-on engineering rules for the **Portfolio Rebalancer** (`v1.2.2`)
repository. For architecture details and product context, see
`docs/CONTEXT.md` and `docs/ARCHITECTURE.md`.

## 1. Source Structure & Build Pipeline
* **Never edit `index.html` directly.** Edit modular sources under `src/`
  (`src/styles/`, `src/markup/`, `src/js/`) and compile via
  `node scripts/build.js` (or `npm run build`).
* **Zero-Dependency Core:** Do not add runtime frameworks, bundlers, or external
  CDN dependencies. `index.html` must work offline over `file:///`.
* **Build Parity:** After modifying `src/` or `config.js`, rebuild
  `index.html`, mirror changes to `c:\Users\willi\Desktop\Rebalancing\index.html`
  (and `config.js` if changed), and verify byte parity with `fc.exe /b`.

## 2. Strict Code Constraints
* **80-Character Hard Limit:** Every line of code in `src/` (`.css`, `.html`,
  `.js`), `config.js`, `index.html`, `backend/src/index.js`, and
  `backend/schema.sql` must be $\le 80$ characters. Markdown (`.md`) is exempt.
* **Preserve Test Contracts & Identifiers:** Never rename or alter the DOM
  hierarchy of elements tested in `tests/master_test_suite.js` (including
  `#tableHeaders`, `#sortPillContainer`, `#sortFieldSelect`, `#sortDirBtn`,
  `#cleanSlateCode`, `#meterFill`, `#meterLabel`).
* **Preserve Version & Crypto Salts:** Keep `v1.2.2` version tags unless
  explicitly bumping releases. Never alter `defaultGuestSalt`
  (`guest_backup@rebalance.local`) or `defaultBackupSalt`
  (`backup@rebalance.local`) in `config.js` without a migration plan.

## 3. Privacy, Security & Product Invariants
* **Never Paywall the Math:** All rebalancing math (Value/Shares modes,
  Fractional/Whole shares, Hamilton-Hare rounding) remains 100% free and
  client-side.
* **Zero-Knowledge Architecture:** Never send plaintext portfolios, balances,
  quantities, or master passwords to any server. CSV, Excel, and PDF parsing
  must stay 100% client-side.

## 4. Verification & Git Workflow
* **Testing Gate:** Run `node tests/run_all.js` (275 master tests, 3,000 fuzz
  simulations, 28 backend tests) and confirm 100% pass before finishing any
  code task.
* **Never Push to Remote Git:** Only create local commits on `dev` or `main`
  when asked. Pushing to GitHub is strictly user-controlled.

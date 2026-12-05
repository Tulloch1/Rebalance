# Backend Rules (Cloudflare Workers & D1)

Scoped rules for `backend/` (`backend/src/index.js`, `backend/schema.sql`,
`backend/wrangler.toml`). See `docs/ARCHITECTURE.md` and `docs/PRO_TIER_SPEC.md`.

1. **Parameterized SQL Only:** Every D1 query must use prepared bindings
   (`env.DB.prepare(...).bind(...)`). Never interpolate user input into SQL.
2. **Zero-Knowledge & Drift Radar Privacy:** Never store or log plaintext
   portfolios, dollar balances, share counts, or master passwords. Any future
   Pro-tier Drift Radar (`drift_profiles`) must follow the **Zero-Dollar Blinded
   Ratio** design in `docs/PRO_TIER_SPEC.md`.
3. **Abuse & Enumeration Defenses:**
   * Keep payload size limits enforced (HTTP 413 on oversized bodies).
   * Return identical generic messages for registration/reset anti-enumeration.
   * Preserve OTP rate limiting (3 requests/hr) and 3-attempt revocation.
   * Keep Pro-tier Clean Slate reset card-last-4 challenge intact.
4. **80-Character Limit:** Every line in `backend/src/index.js` and
   `backend/schema.sql` must be $\le 80$ characters.
5. **Test Gate:** Run `node tests/backend_test_suite.js` and
   `node tests/run_all.js` after any backend change.

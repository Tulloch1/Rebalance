const assert = require('assert');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

console.log("=================================================");
console.log("   RUNNING CLOUDFLARE WORKER & D1 TEST SUITE     ");
console.log("=================================================\n");

let passedTests = 0;
let totalTests = 0;

async function runTest(description, fn) {
    totalTests++;
    try {
        await fn();
        console.log(`  ✓ ${description}`);
        passedTests++;
    } catch (err) {
        console.error(`  ✗ ${description}`);
        console.error(`    ${err.stack || err}`);
        throw err;
    }
}

function createMockKV() {
    const store = new Map();
    const kv = {
        putCount: 0,
        async get(key) {
            return store.has(key) ? store.get(key) : null;
        },
        async put(key, value) {
            kv.putCount++;
            store.set(key, String(value));
        },
        async delete(key) {
            store.delete(key);
        }
    };
    return kv;
}

function createMockD1() {
    const db = new DatabaseSync(':memory:');
    const schemaPath = path.resolve(__dirname, '..', 'backend', 'schema.sql');
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    db.exec(schemaSql);

    return {
        _rawDb: db,
        prepare(sql) {
            return {
                _params: [],
                bind(...params) {
                    this._params = params;
                    return this;
                },
                async first() {
                    const stmt = db.prepare(sql);
                    const row = stmt.get(...this._params);
                    return row || null;
                },
                async all() {
                    const stmt = db.prepare(sql);
                    const rows = stmt.all(...this._params);
                    return { results: rows };
                },
                async run() {
                    const stmt = db.prepare(sql);
                    const info = stmt.run(...this._params);
                    return { success: true, meta: info };
                }
            };
        }
    };
}

async function runAllBackendTests() {
    const workerModule = await import('../backend/src/index.js');
    const worker = workerModule.default;
    const d1 = createMockD1();
    const env = { DB: d1 };

    // Helper to make mock fetch calls to the worker
    async function request(path, options = {}) {
        const url = `https://rebalance.local${path}`;
        const headers = new Headers(options.headers || {});
        if (options.body && !headers.has("Content-Type")) {
            headers.set("Content-Type", "application/json");
        }
        const req = new Request(url, {
            method: options.method || "GET",
            headers,
            body: options.body ? (typeof options.body === 'string' ? options.body : JSON.stringify(options.body)) : null
        });
        return await worker.fetch(req, env, {});
    }

    // --- 1. CORS & Security Headers ---
    await runTest("OPTIONS preflight returns 204 with required CORS headers", async () => {
        const res = await request("/api/account", {
            method: "OPTIONS",
            headers: { "Origin": "https://rebalancer.pages.dev" }
        });
        assert.strictEqual(res.status, 204);
        assert.strictEqual(res.headers.get("Access-Control-Allow-Origin"), "https://rebalancer.pages.dev");
        assert.ok(res.headers.get("Access-Control-Allow-Methods").includes("POST"));
    });

    // --- 2. Health Endpoint ---
    await runTest("GET /api/health confirms API status and D1 connectivity", async () => {
        const res = await request("/api/health");
        assert.strictEqual(res.status, 200);
        const data = await res.json();
        assert.strictEqual(data.status, "ok");
        assert.strictEqual(data.d1, "connected");
        assert.ok(data.timestamp);
    });

    // --- 3. Registration: POST /api/account ---
    await runTest("POST /api/account validates email format and authHash", async () => {
        // Missing email
        const res1 = await request("/api/account", {
            method: "POST",
            body: { authHash: "a".repeat(64) }
        });
        assert.strictEqual(res1.status, 400);

        // Invalid email format
        const res2 = await request("/api/account", {
            method: "POST",
            body: { email: "not-an-email", authHash: "a".repeat(64) }
        });
        assert.strictEqual(res2.status, 400);

        // Short authHash
        const res3 = await request("/api/account", {
            method: "POST",
            body: { email: "valid@example.com", authHash: "short" }
        });
        assert.strictEqual(res3.status, 400);
    });

    const testUser = {
        email: "investor@example.com",
        authHash: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
        vault: { v: 1, iv: "iv_base64", data: "data_base64" },
        tier: "free",
        preferences: { currency: "USD", theme: "dark", autoSync: true }
    };

    await runTest("POST /api/account successfully registers new account with schema v2", async () => {
        const res = await request("/api/account", {
            method: "POST",
            body: testUser
        });
        assert.strictEqual(res.status, 201);
        const data = await res.json();
        assert.strictEqual(data.email, "investor@example.com");
        assert.strictEqual(data.schemaVersion, 2);
        assert.strictEqual(data.vaultVersion, 1);
        assert.strictEqual(data.tier, "free");
        assert.deepStrictEqual(data.vault, testUser.vault);
        assert.strictEqual(data.subscriptionStatus, "none");
        assert.ok(data.createdAt && data.updatedAt && data.lastLoginAt);
    });

    await runTest("POST /api/account rejects duplicate registration with 409 Conflict", async () => {
        const res = await request("/api/account", {
            method: "POST",
            body: testUser
        });
        assert.strictEqual(res.status, 409);
        const data = await res.json();
        assert.ok(data.error.includes("already exists"));
    });

    await runTest(
        "D1 stores SHA-256 hash-of-hash (replay immunity)",
        async () => {
        const stmt = d1._rawDb.prepare(
            "SELECT auth_hash FROM accounts WHERE email = ?"
        );
        const row = stmt.get(testUser.email);
        const expectedHashed = crypto.createHash('sha256')
            .update(testUser.authHash)
            .digest('hex');
        assert.ok(row, "Account row must exist in D1");
        assert.strictEqual(row.auth_hash, expectedHashed);
        assert.notStrictEqual(row.auth_hash, testUser.authHash);
    });

    // --- 4. Account Lookup: GET /api/account ---
    await runTest("GET /api/account redacts authHash for unauthenticated callers (Broken Access Control fix)", async () => {
        const res = await request(`/api/account?email=${encodeURIComponent(testUser.email)}`);
        assert.strictEqual(res.status, 200);
        const data = await res.json();
        assert.strictEqual(data.email, testUser.email);
        assert.strictEqual(data.authHash, undefined, "authHash must be redacted for unauthenticated callers");
        assert.deepStrictEqual(data.vault, testUser.vault);
        assert.strictEqual(data.schemaVersion, 2);
    });

    await runTest("GET /api/account returns authHash for authenticated callers with Bearer token", async () => {
        const res = await request(`/api/account?email=${encodeURIComponent(testUser.email)}`, {
            headers: { "Authorization": `Bearer ${testUser.authHash}` }
        });
        assert.strictEqual(res.status, 200);
        const data = await res.json();
        assert.strictEqual(data.email, testUser.email);
        assert.strictEqual(data.authHash, testUser.authHash);
    });

    await runTest("GET /api/account returns 404 for unknown user", async () => {
        const res = await request(`/api/account?email=unknown@example.com`);
        assert.strictEqual(res.status, 404);
    });

    // --- 5. Vault Auto-Sync: PUT /api/vault ---
    await runTest("PUT /api/vault rejects unauthenticated request with 401 Unauthorized", async () => {
        const res = await request("/api/vault", {
            method: "PUT",
            body: {
                email: testUser.email,
                vault: { v: 1, iv: "iv_unauth", data: "data_unauth" }
            }
        });
        assert.strictEqual(res.status, 401);
        const data = await res.json();
        assert.ok(data.error.includes("Unauthorized"));
    });

    await runTest("PUT /api/vault rejects invalid authentication token with 401 Unauthorized", async () => {
        const res = await request("/api/vault", {
            method: "PUT",
            headers: { "Authorization": "Bearer wrong_token_123456789012345678901234567890" },
            body: {
                email: testUser.email,
                vault: { v: 1, iv: "iv_unauth", data: "data_unauth" }
            }
        });
        assert.strictEqual(res.status, 401);
    });

    await runTest("PUT /api/vault updates encrypted vault with valid Bearer token and increments vaultVersion", async () => {
        const newVault = { v: 1, iv: "iv_updated", data: "data_updated" };
        const res = await request("/api/vault", {
            method: "PUT",
            headers: { "Authorization": `Bearer ${testUser.authHash}` },
            body: {
                email: testUser.email,
                vault: newVault
            }
        });
        assert.strictEqual(res.status, 200);
        const data = await res.json();
        assert.strictEqual(data.vaultVersion, 2);
        assert.deepStrictEqual(data.vault, newVault);
    });

    const mockRecoveryProof = "mock_sha256_recovery_proof_hex_value";
    const recoveryEnvelope = { v: 1, iv: "rec_iv", data: "rec_data", recoveryProof: mockRecoveryProof };

    await runTest("PUT /api/vault updates recovery envelope with recovery proof when authorized", async () => {
        const res = await request("/api/vault", {
            method: "PUT",
            body: {
                email: testUser.email,
                authHash: testUser.authHash,
                recoveryEnvelope: recoveryEnvelope
            }
        });
        assert.strictEqual(res.status, 200);
        const data = await res.json();
        assert.deepStrictEqual(data.recoveryEnvelope, recoveryEnvelope);
    });

    // --- 6. Account Recovery: POST /api/recover ---
    await runTest("POST /api/recover rejects recovery attempt with invalid or missing recovery proof (401)", async () => {
        const res = await request("/api/recover", {
            method: "POST",
            body: {
                email: testUser.email,
                authHash: "f".repeat(64),
                vault: { v: 1, iv: "hacked_iv", data: "hacked_data" },
                recoveryProof: "wrong_recovery_proof"
            }
        });
        assert.strictEqual(res.status, 401);
        const data = await res.json();
        assert.ok(data.error.includes("Invalid recovery key proof"));
    });

    await runTest("POST /api/recover resets credentials and updates vault with valid recovery proof", async () => {
        const newAuthHash = "f".repeat(64);
        const restoredVault = { v: 1, iv: "restored_iv", data: "restored_data" };

        const res = await request("/api/recover", {
            method: "POST",
            body: {
                email: testUser.email,
                authHash: newAuthHash,
                vault: restoredVault,
                recoveryProof: mockRecoveryProof
            }
        });
        assert.strictEqual(res.status, 200);
        const data = await res.json();
        assert.strictEqual(data.authHash, newAuthHash);
        assert.deepStrictEqual(data.vault, restoredVault);
        assert.strictEqual(data.vaultVersion, 4);
    });

    await runTest("POST /api/recover rejects account without configured recovery key", async () => {
        // Register user without recovery envelope
        await request("/api/account", {
            method: "POST",
            body: { email: "norecovery@example.com", authHash: "b".repeat(64) }
        });

        const res = await request("/api/recover", {
            method: "POST",
            body: { email: "norecovery@example.com", authHash: "c".repeat(64) }
        });
        assert.strictEqual(res.status, 400);
        const data = await res.json();
        assert.ok(data.error.includes("No emergency recovery key configured"));
    });

    // --- 7. Security Guardrails & Edge Cases ---
    await runTest("Worker rejects oversized payload with 413", async () => {
        const res = await request("/api/account", {
            method: "POST",
            headers: { "Content-Length": String(600 * 1024) },
            body: { email: "huge@example.com" }
        });
        assert.strictEqual(res.status, 413);
    });

    await runTest("Worker rejects malformed JSON with 400", async () => {
        const res = await request("/api/account", {
            method: "POST",
            body: "{ broken-json"
        });
        assert.strictEqual(res.status, 400);
    });

    await runTest("Worker returns 404 for nonexistent route", async () => {
        const res = await request("/api/nonexistent");
        assert.strictEqual(res.status, 404);
    });

    await runTest("SQL injection in email query parameter is neutralized by prepared statement", async () => {
        const injection = "investor@example.com' OR '1'='1";
        const res = await request(`/api/account?email=${encodeURIComponent(injection)}`);
        assert.strictEqual(res.status, 400); // Invalid email format rejects safely
    });

    // --- 8. Clean Slate Account Reset & Billing Challenge (Option B) ---
    env.STRIPE_MOCK_CARDS = { "cus_pro_test_123": "4242" };

    await runTest("POST /api/account/request-reset returns success for nonexistent account (anti-enumeration)", async () => {
        const res = await request("/api/account/request-reset", {
            method: "POST",
            body: { email: "ghost@example.com" }
        });
        assert.strictEqual(res.status, 200);
        const data = await res.json();
        assert.strictEqual(data.success, true);
        assert.strictEqual(data.requiresBillingChallenge, false);
    });

    await runTest("POST /api/account/request-reset generates OTP and sets requiresBillingChallenge: false for Free account", async () => {
        const res = await request("/api/account/request-reset", {
            method: "POST",
            body: { email: "investor@example.com" }
        });
        assert.strictEqual(res.status, 200);
        const data = await res.json();
        assert.strictEqual(data.success, true);
        assert.strictEqual(data.requiresBillingChallenge, false);
        assert.ok(env._sentEmails && env._sentEmails.length > 0);
        const lastSent = env._sentEmails[env._sentEmails.length - 1];
        assert.strictEqual(lastSent.email, "investor@example.com");
        assert.match(lastSent.code, /^\d{6}$/);
    });

    await runTest("POST /api/account/request-reset sets requiresBillingChallenge: true for Pro account", async () => {
        // Register and set pro account
        await request("/api/account", {
            method: "POST",
            body: {
                email: "pro_user@example.com",
                authHash: "p".repeat(32)
            }
        });
        await d1._rawDb.prepare(`
            UPDATE accounts 
            SET tier = 'pro', 
                stripe_customer_id = 'cus_pro_test_123',
                vault_ciphertext = '{"holdings":["VTI"]}',
                recovery_envelope = '{"ciphertext":"enc_recovery"}'
            WHERE email = 'pro_user@example.com'
        `).run();

        const res = await request("/api/account/request-reset", {
            method: "POST",
            body: { email: "pro_user@example.com" }
        });
        assert.strictEqual(res.status, 200);
        const data = await res.json();
        assert.strictEqual(data.success, true);
        assert.strictEqual(data.requiresBillingChallenge, true);
    });

    await runTest("POST /api/account/request-reset enforces rate limiting (max 3 requests per hour)", async () => {
        // pro_user has made 1 request so far. Make 2nd and 3rd requests.
        const res2 = await request("/api/account/request-reset", {
            method: "POST",
            body: { email: "pro_user@example.com" }
        });
        assert.strictEqual(res2.status, 200);

        const res3 = await request("/api/account/request-reset", {
            method: "POST",
            body: { email: "pro_user@example.com" }
        });
        assert.strictEqual(res3.status, 200);

        // 4th request within 1 hour must be rejected with 429
        const res4 = await request("/api/account/request-reset", {
            method: "POST",
            body: { email: "pro_user@example.com" }
        });
        assert.strictEqual(res4.status, 429);
        const data4 = await res4.json();
        assert.strictEqual(data4.success, false);
        assert.ok(data4.error.includes("3 reset codes per hour"));
    });

    await runTest("POST /api/account/clean-slate-reset resets free account without billing challenge and wipes vault", async () => {
        // Put some vault and recovery envelope on investor@example.com
        await d1._rawDb.prepare(`
            UPDATE accounts 
            SET vault_ciphertext = '{"holdings":["BND"]}',
                recovery_envelope = '{"ciphertext":"env123"}'
            WHERE email = 'investor@example.com'
        `).run();

        // Get latest OTP from sent emails
        const sent = env._sentEmails.filter(e => e.email === "investor@example.com");
        const activeOtp = sent[sent.length - 1].code;

        const newHash = "new_auth_hash_free_account_123456789";
        const res = await request("/api/account/clean-slate-reset", {
            method: "POST",
            body: {
                email: "investor@example.com",
                code: activeOtp,
                newAuthHash: newHash
            }
        });
        assert.strictEqual(res.status, 200);
        const acc = await res.json();
        assert.strictEqual(acc.authHash, newHash);
        assert.strictEqual(acc.vault, null);
        assert.strictEqual(acc.recoveryEnvelope, null);
        assert.strictEqual(acc.vaultVersion, 1);
        assert.strictEqual(acc.tier, "free");
    });

    await runTest("POST /api/account/clean-slate-reset rejects invalid card last-4 for Pro account and tracks attempts", async () => {
        // Create fresh reset token for a new pro user to avoid rate limit
        await request("/api/account", {
            method: "POST",
            body: {
                email: "pro_challenge@example.com",
                authHash: "c".repeat(32)
            }
        });
        await d1._rawDb.prepare(`
            UPDATE accounts 
            SET tier = 'pro', 
                stripe_customer_id = 'cus_pro_test_123',
                vault_ciphertext = '{"holdings":["SPY"]}',
                recovery_envelope = '{"ciphertext":"rec456"}'
            WHERE email = 'pro_challenge@example.com'
        `).run();

        await request("/api/account/request-reset", {
            method: "POST",
            body: { email: "pro_challenge@example.com" }
        });
        const sent = env._sentEmails.filter(e => e.email === "pro_challenge@example.com");
        const activeOtp = sent[sent.length - 1].code;

        // Attempt 1 with wrong card last-4 "9999" (expect 2 attempts remaining)
        const res1 = await request("/api/account/clean-slate-reset", {
            method: "POST",
            body: {
                email: "pro_challenge@example.com",
                code: activeOtp,
                newAuthHash: "n".repeat(32),
                cardLast4: "9999"
            }
        });
        assert.strictEqual(res1.status, 401);
        const data1 = await res1.json();
        assert.strictEqual(data1.attemptsRemaining, 2);

        // Attempt 2 with wrong card last-4 "8888" (expect 1 attempt remaining)
        const res2 = await request("/api/account/clean-slate-reset", {
            method: "POST",
            body: {
                email: "pro_challenge@example.com",
                code: activeOtp,
                newAuthHash: "n".repeat(32),
                cardLast4: "8888"
            }
        });
        assert.strictEqual(res2.status, 401);
        const data2 = await res2.json();
        assert.strictEqual(data2.attemptsRemaining, 1);

        // Attempt 3 with wrong card last-4 "7777" (expect 403 Forbidden & token revocation)
        const res3 = await request("/api/account/clean-slate-reset", {
            method: "POST",
            body: {
                email: "pro_challenge@example.com",
                code: activeOtp,
                newAuthHash: "n".repeat(32),
                cardLast4: "7777"
            }
        });
        assert.strictEqual(res3.status, 403);
        const data3 = await res3.json();
        assert.strictEqual(data3.revoked, true);
        assert.ok(data3.error.includes("code has been revoked"));

        // Attempt 4 even with correct card last-4 "4242" must fail because token is revoked
        const res4 = await request("/api/account/clean-slate-reset", {
            method: "POST",
            body: {
                email: "pro_challenge@example.com",
                code: activeOtp,
                newAuthHash: "n".repeat(32),
                cardLast4: "4242"
            }
        });
        assert.strictEqual(res4.status, 400); // No active reset request found
    });

    await runTest("POST /api/account/clean-slate-reset succeeds with matching card digits on Pro account", async () => {
        // Register fresh pro account
        await request("/api/account", {
            method: "POST",
            body: {
                email: "pro_winner@example.com",
                authHash: "w".repeat(32)
            }
        });
        await d1._rawDb.prepare(`
            UPDATE accounts 
            SET tier = 'pro', 
                stripe_customer_id = 'cus_pro_test_123',
                subscription_status = 'active',
                vault_ciphertext = '{"holdings":["AAPL","MSFT"]}',
                recovery_envelope = '{"ciphertext":"winner_envelope"}'
            WHERE email = 'pro_winner@example.com'
        `).run();

        await request("/api/account/request-reset", {
            method: "POST",
            body: { email: "pro_winner@example.com" }
        });
        const sent = env._sentEmails.filter(e => e.email === "pro_winner@example.com");
        const activeOtp = sent[sent.length - 1].code;

        const newHash = "winner_new_auth_hash_32_bytes_long";
        const res = await request("/api/account/clean-slate-reset", {
            method: "POST",
            body: {
                email: "pro_winner@example.com",
                code: activeOtp,
                newAuthHash: newHash,
                cardLast4: "4242"
            }
        });
        assert.strictEqual(res.status, 200);
        const acc = await res.json();
        assert.strictEqual(acc.email, "pro_winner@example.com");
        assert.strictEqual(acc.authHash, newHash);
        assert.strictEqual(acc.tier, "pro");
        assert.strictEqual(acc.stripeCustomerId, "cus_pro_test_123");
        assert.strictEqual(acc.subscriptionStatus, "active");
        assert.strictEqual(acc.vault, null);
        assert.strictEqual(acc.recoveryEnvelope, null);
        assert.strictEqual(acc.vaultVersion, 1);

        // Confirm confirmation email was dispatched
        assert.ok(env._sentConfirmations && env._sentConfirmations.length > 0);
        assert.strictEqual(env._sentConfirmations[env._sentConfirmations.length - 1].email, "pro_winner@example.com");

        // Replay attempt with same code must fail because token was marked 'used'
        const replayRes = await request("/api/account/clean-slate-reset", {
            method: "POST",
            body: {
                email: "pro_winner@example.com",
                code: activeOtp,
                newAuthHash: "another_hash_32_characters_long",
                cardLast4: "4242"
            }
        });
        assert.strictEqual(replayRes.status, 400);
    });

    await runTest("POST /api/account/clean-slate-reset rejects expired OTP tokens", async () => {
        await request("/api/account", {
            method: "POST",
            body: {
                email: "expired_test@example.com",
                authHash: "e".repeat(32)
            }
        });
        await request("/api/account/request-reset", {
            method: "POST",
            body: { email: "expired_test@example.com" }
        });
        const sent = env._sentEmails.filter(e => e.email === "expired_test@example.com");
        const activeOtp = sent[sent.length - 1].code;

        // Manually backdate the token expiration in D1
        const pastDate = new Date(Date.now() - 60 * 1000).toISOString();
        await d1._rawDb.prepare("UPDATE password_reset_tokens SET expires_at = ? WHERE email = 'expired_test@example.com'").run(pastDate);

        const res = await request("/api/account/clean-slate-reset", {
            method: "POST",
            body: {
                email: "expired_test@example.com",
                code: activeOtp,
                newAuthHash: "expired_new_auth_hash_32_characters"
            }
        });
        assert.strictEqual(res.status, 400);
        const data = await res.json();
        assert.ok(data.error.includes("expired"));
    });

    // --- 9. Core ETF Reference Quotes Proxy & KV Cache ---
    const { refreshCoreQuotesCache } = workerModule;

    await runTest("GET /api/quotes/core returns 503 when KV is empty and upstream unconfigured", async () => {
        env.QUOTES_KV = createMockKV();
        const res = await request("/api/quotes/core");
        assert.strictEqual(res.status, 503);
        const data = await res.json();
        assert.strictEqual(data.ok, false);
        assert.ok(data.error.includes("warming"));
    });

    await runTest("GET /api/quotes/core returns 200 with cached JSON, Cache-Control, nosniff, and CORS headers", async () => {
        env.QUOTES_KV = createMockKV();
        const cachedPayload = {
            ok: true,
            source: "sheets_proxy",
            updatedAt: "2026-12-09T00:00:00.000Z",
            count: 2,
            fx: { USDAUD: 1.54 },
            quotes: {
                "VAS.AX": { p: 98.45, c: "AUD", ex: "ASX" },
                "VOO": { p: 542.10, c: "USD", ex: "NYSEARCA" }
            }
        };
        await env.QUOTES_KV.put("core_quotes_v1", JSON.stringify(cachedPayload));

        const res = await request("/api/quotes/core", {
            headers: { "Origin": "https://rebalancer.pages.dev" }
        });
        assert.strictEqual(res.status, 200);
        assert.strictEqual(res.headers.get("Cache-Control"), "public, max-age=900");
        assert.strictEqual(res.headers.get("X-Content-Type-Options"), "nosniff");
        assert.strictEqual(res.headers.get("Access-Control-Allow-Origin"), "https://rebalancer.pages.dev");
        const data = await res.json();
        assert.deepStrictEqual(data.quotes["VAS.AX"], { p: 98.45, c: "AUD", ex: "ASX" });
        assert.strictEqual(data.fx.USDAUD, 1.54);
    });

    await runTest("refreshCoreQuotesCache fetches upstream with redirect follow & encoded token, filtering invalid entries", async () => {
        const kv = createMockKV();
        const qEnv = {
            QUOTES_KV: kv,
            SHEETS_PROXY_URL: "https://script.google.com/macros/s/demo/exec",
            SHEETS_PROXY_TOKEN: "tok+en=1&x"
        };
        let capturedUrl = null;
        let capturedOpts = null;
        const origFetch = globalThis.fetch;
        globalThis.fetch = async (url, opts) => {
            capturedUrl = url;
            capturedOpts = opts;
            return new Response(JSON.stringify({
                ok: true,
                source: "sheets_proxy",
                updatedAt: "2026-12-09T01:00:00.000Z",
                fx: { USDAUD: 1.55, BADFX: "#N/A", ZERO: 0 },
                quotes: {
                    "VAS.AX": { p: 99.1, c: "aud", ex: "asx" },
                    "VOO": { p: 545.5, c: "USD", ex: "NYSEARCA" },
                    "BAD_NA": { p: "#N/A", c: "USD", ex: "NASDAQ" },
                    "BAD_NEG": { p: -10, c: "USD", ex: "NASDAQ" },
                    "BAD_EMPTY": { p: "", c: "USD", ex: "NASDAQ" }
                }
            }), { status: 200, headers: { "Content-Type": "application/json" } });
        };
        try {
            const res = await refreshCoreQuotesCache(qEnv);
            assert.strictEqual(res.updated, true);
            assert.strictEqual(capturedOpts.redirect, "follow");
            assert.ok(capturedUrl.includes("?token=tok%2Ben%3D1%26x"));
            const stored = JSON.parse(await kv.get("core_quotes_v1"));
            assert.strictEqual(stored.count, 2);
            assert.deepStrictEqual(stored.quotes["VAS.AX"], { p: 99.1, c: "AUD", ex: "ASX" });
            assert.strictEqual(stored.quotes["BAD_NA"], undefined);
            assert.strictEqual(stored.quotes["BAD_NEG"], undefined);
            assert.strictEqual(stored.quotes["BAD_EMPTY"], undefined);
            assert.deepStrictEqual(stored.fx, { USDAUD: 1.55 });
        } finally {
            globalThis.fetch = origFetch;
        }
    });

    await runTest("refreshCoreQuotesCache preserves last-known-good price with stale: true when ticker returns #N/A or drops", async () => {
        const kv = createMockKV();
        await kv.put("core_quotes_v1", JSON.stringify({
            ok: true,
            source: "sheets_proxy",
            updatedAt: "2026-12-09T01:00:00.000Z",
            count: 2,
            fx: { USDAUD: 1.55 },
            quotes: {
                "VAS.AX": { p: 99.1, c: "AUD", ex: "ASX" },
                "VOO": { p: 545.5, c: "USD", ex: "NYSEARCA" }
            }
        }));
        const qEnv = {
            QUOTES_KV: kv,
            SHEETS_PROXY_URL: "https://script.google.com/macros/s/demo/exec",
            SHEETS_PROXY_TOKEN: "secret123"
        };
        const origFetch = globalThis.fetch;
        globalThis.fetch = async () => new Response(JSON.stringify({
            ok: true,
            source: "sheets_proxy",
            updatedAt: "2026-12-09T01:30:00.000Z",
            fx: { USDAUD: 1.55 },
            quotes: {
                "VAS.AX": { p: 99.5, c: "AUD", ex: "ASX" },
                "VOO": { p: "#N/A", c: "USD", ex: "NYSEARCA" }
            }
        }), { status: 200 });
        try {
            const res = await refreshCoreQuotesCache(qEnv);
            assert.strictEqual(res.updated, true);
            const stored = JSON.parse(await kv.get("core_quotes_v1"));
            assert.strictEqual(stored.quotes["VAS.AX"].p, 99.5);
            assert.strictEqual(stored.quotes["VAS.AX"].stale, undefined);
            assert.strictEqual(stored.quotes["VOO"].p, 545.5);
            assert.strictEqual(stored.quotes["VOO"].stale, true);
        } finally {
            globalThis.fetch = origFetch;
        }
    });

    await runTest("refreshCoreQuotesCache skips QUOTES_KV.put when quotes and FX are unchanged", async () => {
        const kv = createMockKV();
        await kv.put("core_quotes_v1", JSON.stringify({
            ok: true,
            source: "sheets_proxy",
            updatedAt: "2026-12-09T01:00:00.000Z",
            count: 2,
            fx: { USDAUD: 1.55 },
            quotes: {
                "VAS.AX": { p: 99.5, c: "AUD", ex: "ASX" },
                "VOO": { p: 545.5, c: "USD", ex: "NYSEARCA" }
            }
        }));
        const beforePuts = kv.putCount;
        const qEnv = {
            QUOTES_KV: kv,
            SHEETS_PROXY_URL: "https://script.google.com/macros/s/demo/exec",
            SHEETS_PROXY_TOKEN: "secret123"
        };
        const origFetch = globalThis.fetch;
        globalThis.fetch = async () => new Response(JSON.stringify({
            ok: true,
            source: "sheets_proxy",
            updatedAt: "2026-12-09T02:00:00.000Z",
            fx: { USDAUD: 1.55 },
            quotes: {
                "VAS.AX": { p: 99.5, c: "AUD", ex: "ASX" },
                "VOO": { p: 545.5, c: "USD", ex: "NYSEARCA" }
            }
        }), { status: 200 });
        try {
            const res = await refreshCoreQuotesCache(qEnv);
            assert.strictEqual(res.updated, false);
            assert.strictEqual(res.reason, "unchanged");
            assert.strictEqual(kv.putCount, beforePuts);
        } finally {
            globalThis.fetch = origFetch;
        }
    });

    await runTest("worker.scheduled invokes ctx.waitUntil and updates QUOTES_KV", async () => {
        const kv = createMockKV();
        const qEnv = {
            QUOTES_KV: kv,
            SHEETS_PROXY_URL: "https://script.google.com/macros/s/demo/exec",
            SHEETS_PROXY_TOKEN: "secret123"
        };
        const waited = [];
        const ctx = { waitUntil(p) { waited.push(p); } };
        const origFetch = globalThis.fetch;
        globalThis.fetch = async () => new Response(JSON.stringify({
            ok: true,
            source: "sheets_proxy",
            updatedAt: "2026-12-09T02:30:00.000Z",
            fx: { AUDUSD: 0.65 },
            quotes: {
                "IVV.AX": { p: 58.2, c: "AUD", ex: "ASX" }
            }
        }), { status: 200 });
        try {
            await worker.scheduled({ cron: "*/30 * * * *" }, qEnv, ctx);
            assert.strictEqual(waited.length, 1);
            await Promise.all(waited);
            const stored = JSON.parse(await kv.get("core_quotes_v1"));
            assert.strictEqual(stored.quotes["IVV.AX"].p, 58.2);
            assert.strictEqual(stored.fx.AUDUSD, 0.65);
        } finally {
            globalThis.fetch = origFetch;
        }
    });

    await runTest("GET /api/quotes/core lazily warms empty KV when upstream secrets are configured", async () => {
        env.QUOTES_KV = createMockKV();
        env.SHEETS_PROXY_URL = "https://script.google.com/macros/s/demo/exec";
        env.SHEETS_PROXY_TOKEN = "secret123";
        const origFetch = globalThis.fetch;
        globalThis.fetch = async () => new Response(JSON.stringify({
            ok: true,
            source: "sheets_proxy",
            updatedAt: "2026-12-09T03:00:00.000Z",
            fx: {},
            quotes: {
                "VTI": { p: 295.4, c: "USD", ex: "NYSEARCA" }
            }
        }), { status: 200 });
        try {
            const res = await request("/api/quotes/core");
            assert.strictEqual(res.status, 200);
            const data = await res.json();
            assert.strictEqual(data.quotes["VTI"].p, 295.4);
            assert.strictEqual(env.QUOTES_KV.putCount, 1);
        } finally {
            globalThis.fetch = origFetch;
            delete env.SHEETS_PROXY_URL;
            delete env.SHEETS_PROXY_TOKEN;
        }
    });

    console.log(`\n=================================================`);
    console.log(` BACKEND TEST SUITE COMPLETE: ${passedTests}/${totalTests} TESTS PASSED`);
    console.log(`=================================================\n`);
}

runAllBackendTests().catch(err => {
    console.error("Backend test suite failure:", err);
    process.exit(1);
});


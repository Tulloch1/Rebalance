// --- RebalanceSync Service Adapter ---
// Provides a single abstraction point for Account & Vault persistence.
// Defaults to deployed Cloudflare Worker edge backend (D1). Setting apiBaseUrl
// to empty/offline switches to local storage.
const appConfig = getAppConfig();
const DEFAULT_PRODUCTION_API_URL =
    appConfig.api && appConfig.api.productionUrl !== undefined
        ? appConfig.api.productionUrl
        : "https://rebalance-api.portfolio-calculator.workers.dev";

function getInitialApiBaseUrl() {
    const config = getAppConfig();
    const prodUrl =
        config.api && config.api.productionUrl !== undefined
            ? config.api.productionUrl
            : DEFAULT_PRODUCTION_API_URL;
    const legacyUrls = (config.api && config.api.legacyEndpoints) || [];
    try {
        if (typeof localStorage !== "undefined") {
            const stored = localStorage.getItem("rebalance_api_url");
            if (stored === "offline") return "";
            if (stored && !legacyUrls.includes(stored)) {
                return stored;
            }
        }
    } catch (e) {}
    // In Node.js deterministic test environments, default to local mode
    if (
        typeof process !== "undefined" &&
        process.versions &&
        process.versions.node
    ) {
        return "";
    }
    return prodUrl;
}

const CORE_QUOTES_STORAGE_KEY = "rebalance_core_quotes";
const CORE_QUOTES_TTL_MS = 15 * 60 * 1000;

function isLiveQuotesEnabled() {
    const cfg = getAppConfig();
    return Boolean(
        cfg && cfg.features && cfg.features.enableLiveQuotes === true,
    );
}

const RebalanceSync = {
    apiBaseUrl: getInitialApiBaseUrl(),
    _coreQuotesCache: null,
    _coreQuotesInflight: null,

    clearCoreQuotesCache() {
        this._coreQuotesCache = null;
        this._coreQuotesInflight = null;
        try {
            if (typeof localStorage !== "undefined") {
                localStorage.removeItem(CORE_QUOTES_STORAGE_KEY);
            }
        } catch (e) {}
    },

    async fetchCoreQuotes(forceRefresh = false) {
        if (!isLiveQuotesEnabled() || !this.apiBaseUrl) {
            return null;
        }
        const now = Date.now();
        if (!forceRefresh) {
            const mem = this._coreQuotesCache;
            if (
                mem &&
                mem.data &&
                now - Number(mem.fetchedAt || 0) < CORE_QUOTES_TTL_MS
            ) {
                return mem.data;
            }
            try {
                if (typeof localStorage !== "undefined") {
                    const raw = localStorage.getItem(CORE_QUOTES_STORAGE_KEY);
                    if (raw) {
                        const parsed = JSON.parse(raw);
                        if (
                            parsed &&
                            parsed.data &&
                            parsed.data.quotes &&
                            typeof parsed.data.quotes === "object" &&
                            now - Number(parsed.fetchedAt || 0) <
                                CORE_QUOTES_TTL_MS
                        ) {
                            this._coreQuotesCache = {
                                fetchedAt: Number(parsed.fetchedAt),
                                data: parsed.data,
                            };
                            return parsed.data;
                        }
                    }
                }
            } catch (e) {}
            if (this._coreQuotesInflight) {
                return await this._coreQuotesInflight;
            }
        }

        const baseUrl = this.apiBaseUrl.replace(/\/+$/, "");
        const reqPromise = (async () => {
            try {
                const res = await fetch(`${baseUrl}/api/quotes/core`, {
                    method: "GET",
                });
                if (!res || !res.ok) {
                    console.warn(
                        "Core quotes fetch failed:",
                        res ? res.status : "no_response",
                    );
                    return null;
                }
                const data = await res.json();
                if (
                    !data ||
                    typeof data !== "object" ||
                    !data.quotes ||
                    typeof data.quotes !== "object"
                ) {
                    return null;
                }
                const entry = { fetchedAt: Date.now(), data };
                this._coreQuotesCache = entry;
                try {
                    if (typeof localStorage !== "undefined") {
                        localStorage.setItem(
                            CORE_QUOTES_STORAGE_KEY,
                            JSON.stringify(entry),
                        );
                    }
                } catch (e) {}
                return data;
            } catch (err) {
                console.warn(
                    "Core quotes unreachable, using manual entry:",
                    err,
                );
                return null;
            }
        })();

        this._coreQuotesInflight = reqPromise;
        try {
            return await reqPromise;
        } finally {
            if (this._coreQuotesInflight === reqPromise) {
                this._coreQuotesInflight = null;
            }
        }
    },

    setApiBaseUrl(url) {
        const clean = (url || "").trim().replace(/\/+$/, "");
        this.apiBaseUrl = clean;
        try {
            if (clean) {
                localStorage.setItem("rebalance_api_url", clean);
            } else {
                localStorage.setItem("rebalance_api_url", "offline");
            }
        } catch (e) {}
        updateAccountUI();
        return `Backend API URL set to: ${this.apiBaseUrl || "(offline mode)"}`;
    },

    async checkServerHealth() {
        if (!this.apiBaseUrl) return { online: false, reason: "offline_mode" };
        try {
            const res = await fetch(`${this.apiBaseUrl}/api/health`, {
                method: "GET",
            });
            if (res.ok) {
                const data = await res.json();
                return { online: true, d1: data.d1, timestamp: data.timestamp };
            }
            return {
                online: false,
                reason: "server_error",
                status: res.status,
            };
        } catch (err) {
            return {
                online: false,
                reason: "network_unreachable",
                error: err.message,
            };
        }
    },

    async getAccount(email, authHash = null) {
        if (!email) return null;
        const normalizedEmail = email.trim().toLowerCase();
        const accounts = getStoredAccounts();
        const resolvedAuthHash =
            authHash ||
            (currentAccount &&
            currentAccount.email &&
            currentAccount.email.toLowerCase() === normalizedEmail &&
            currentAccount.keys
                ? currentAccount.keys.authHash
                : null) ||
            (accounts[normalizedEmail]
                ? accounts[normalizedEmail].authHash
                : null);

        if (this.apiBaseUrl) {
            try {
                const headers = {};
                if (resolvedAuthHash) {
                    headers["Authorization"] = `Bearer ${resolvedAuthHash}`;
                }
                const encEmail = encodeURIComponent(normalizedEmail);
                const res = await fetch(
                    `${this.apiBaseUrl}/api/account?email=${encEmail}`,
                    {
                        headers,
                    },
                );
                if (res.ok) {
                    const remoteAcc = await res.json();
                    // Preserve local authHash if remote redacted it
                    if (
                        !remoteAcc.authHash &&
                        accounts[normalizedEmail] &&
                        accounts[normalizedEmail].authHash
                    ) {
                        remoteAcc.authHash = accounts[normalizedEmail].authHash;
                    }
                    accounts[normalizedEmail] = remoteAcc;
                    setStoredAccounts(accounts);
                    return remoteAcc;
                } else if (res.status === 404) {
                    return null;
                }
            } catch (netErr) {
                console.warn(
                    "Cloud backend unreachable, using local storage mirror:",
                    netErr,
                );
            }
        }
        return accounts[normalizedEmail] || null;
    },

    async saveAccount(account) {
        if (!account || !account.email)
            throw new Error("Invalid account data.");
        const normalizedEmail = account.email.trim().toLowerCase();
        // Always persist locally (offline-first guarantee)
        const accounts = getStoredAccounts();
        accounts[normalizedEmail] = account;
        setStoredAccounts(accounts);

        if (this.apiBaseUrl) {
            try {
                const res = await fetch(`${this.apiBaseUrl}/api/account`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(account),
                });
                if (res.ok) {
                    return await res.json();
                } else if (res.status === 409) {
                    // Account already registered in cloud D1; local cache
                    // updated cleanly
                    return account;
                }
            } catch (netErr) {
                console.warn(
                    "Cloud backend unreachable, saved to local mirror only:",
                    netErr,
                );
            }
        }
        return account;
    },

    async syncVault(
        email,
        encryptedVault,
        vaultVersion = null,
        recoveryEnvelope = undefined,
        authHash = null,
    ) {
        if (!email) return null;
        const normalizedEmail = email.trim().toLowerCase();
        // Always persist locally
        const accounts = getStoredAccounts();
        let updatedLocal = null;
        if (accounts[normalizedEmail]) {
            accounts[normalizedEmail].vault = encryptedVault;
            if (recoveryEnvelope !== undefined) {
                accounts[normalizedEmail].recoveryEnvelope = recoveryEnvelope;
            }
            if (vaultVersion !== null && vaultVersion !== undefined) {
                accounts[normalizedEmail].vaultVersion = vaultVersion;
            } else {
                accounts[normalizedEmail].vaultVersion =
                    (accounts[normalizedEmail].vaultVersion || 1) + 1;
            }
            accounts[normalizedEmail].updatedAt = new Date().toISOString();
            setStoredAccounts(accounts);
            updatedLocal = accounts[normalizedEmail];
        }

        if (this.apiBaseUrl) {
            try {
                const resolvedAuthHash =
                    authHash ||
                    (currentAccount &&
                    currentAccount.email &&
                    currentAccount.email.toLowerCase() === normalizedEmail &&
                    currentAccount.keys
                        ? currentAccount.keys.authHash
                        : null) ||
                    (accounts[normalizedEmail]
                        ? accounts[normalizedEmail].authHash
                        : null);

                const payload = {
                    email: normalizedEmail,
                    vault: encryptedVault,
                    vaultVersion,
                    authHash: resolvedAuthHash,
                };
                if (recoveryEnvelope !== undefined)
                    payload.recoveryEnvelope = recoveryEnvelope;
                const headers = { "Content-Type": "application/json" };
                if (resolvedAuthHash) {
                    headers["Authorization"] = `Bearer ${resolvedAuthHash}`;
                }
                const res = await fetch(`${this.apiBaseUrl}/api/vault`, {
                    method: "PUT",
                    headers: headers,
                    body: JSON.stringify(payload),
                });
                if (res.ok) {
                    const remoteAcc = await res.json();
                    if (remoteAcc && typeof remoteAcc === "object") {
                        remoteAcc._cloudSynced = true;
                    }
                    return remoteAcc;
                }
            } catch (netErr) {
                console.warn(
                    "Cloud backend unreachable, vault synced locally only:",
                    netErr,
                );
            }
        }
        if (updatedLocal && typeof updatedLocal === "object") {
            updatedLocal._cloudSynced = false;
        }
        return updatedLocal;
    },

    async recoverAccount(
        email,
        authHash,
        vault,
        vaultVersion = null,
        recoveryProof = null,
    ) {
        if (!email) return null;
        const normalizedEmail = email.trim().toLowerCase();
        if (this.apiBaseUrl) {
            try {
                const payload = {
                    email: normalizedEmail,
                    authHash,
                    vault,
                    vaultVersion,
                };
                if (recoveryProof) payload.recoveryProof = recoveryProof;
                const res = await fetch(`${this.apiBaseUrl}/api/recover`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload),
                });
                if (res.ok) return await res.json();
            } catch (netErr) {
                console.warn(
                    "Cloud backend unreachable during recovery sync:",
                    netErr,
                );
            }
        }
        return null;
    },

    async requestReset(email) {
        if (!email) return { success: false, error: "Email is required." };
        const normalizedEmail = email.trim().toLowerCase();
        if (this.apiBaseUrl) {
            try {
                const res = await fetch(
                    `${this.apiBaseUrl}/api/account/request-reset`,
                    {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ email: normalizedEmail }),
                    },
                );
                const data = await res.json();
                if (!res.ok) {
                    return {
                        success: false,
                        error: data.error || "Failed to request reset code.",
                    };
                }
                return data;
            } catch (netErr) {
                console.warn(
                    "Cloud backend unreachable for reset request:",
                    netErr,
                );
            }
        }
        // Local / offline simulation mode
        const accounts = getStoredAccounts();
        const acc = accounts[normalizedEmail];
        return {
            success: true,
            requiresBillingChallenge: Boolean(
                acc && acc.tier === "pro" && acc.stripeCustomerId,
            ),
            isOffline: true,
        };
    },

    async cleanSlateReset(email, code, newAuthHash, cardLast4 = "") {
        if (!email) return { success: false, error: "Email is required." };
        const normalizedEmail = email.trim().toLowerCase();
        if (this.apiBaseUrl) {
            try {
                const res = await fetch(
                    `${this.apiBaseUrl}/api/account/clean-slate-reset`,
                    {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            email: normalizedEmail,
                            code,
                            newAuthHash,
                            cardLast4,
                        }),
                    },
                );
                const data = await res.json();
                if (!res.ok) {
                    return {
                        success: false,
                        error: data.error || "Reset failed.",
                        attemptsRemaining: data.attemptsRemaining,
                        revoked: data.revoked,
                    };
                }
                return { success: true, account: data };
            } catch (netErr) {
                console.error(
                    "Cloud backend unreachable during clean slate reset:",
                    netErr,
                );
                return {
                    success: false,
                    error:
                        "Unable to reach security server. An active " +
                        "internet connection is required to verify your " +
                        "reset authorization and prevent account " +
                        "desynchronization.",
                };
            }
        }
        // Local fallback
        const accounts = getStoredAccounts();
        if (accounts[normalizedEmail]) {
            accounts[normalizedEmail].authHash = newAuthHash;
            accounts[normalizedEmail].vault = null;
            accounts[normalizedEmail].recoveryEnvelope = null;
            accounts[normalizedEmail].vaultVersion = 1;
            accounts[normalizedEmail].updatedAt = new Date().toISOString();
            setStoredAccounts(accounts);
            return { success: true, account: accounts[normalizedEmail] };
        }
        return { success: false, error: "Account not found." };
    },
};

function lookupCoreQuote(ticker, quotesBundle, defaultMarket) {
    const quotes =
        quotesBundle &&
        quotesBundle.quotes &&
        typeof quotesBundle.quotes === "object"
            ? quotesBundle.quotes
            : quotesBundle;
    if (
        !ticker ||
        typeof ticker !== "string" ||
        !quotes ||
        typeof quotes !== "object"
    ) {
        return null;
    }

    let norm = ticker.trim().toUpperCase();
    if (!norm) return null;

    if (norm.startsWith("ASX:")) {
        norm = norm.slice(4).trim();
        if (norm && !norm.includes(".")) {
            norm = `${norm}.AX`;
        }
    } else {
        const prefixMatch = norm.match(
            /^(?:NYSEARCA|NYSE|NASDAQ|AMEX|BATS):(.+)$/,
        );
        if (prefixMatch && prefixMatch[1]) {
            norm = prefixMatch[1].trim();
        }
    }
    if (!norm) return null;

    const toMatch = (symbol, entry) => {
        if (!entry || typeof entry !== "object") return null;
        const p = Number(entry.p);
        if (!Number.isFinite(p) || p <= 0) return null;
        return {
            symbol,
            price: p,
            currency: entry.c || "",
            exchange: entry.ex || "",
            stale: Boolean(entry.stale),
        };
    };

    if (norm.includes(".")) {
        return toMatch(norm, quotes[norm]);
    }

    const mkt = String(
        defaultMarket ||
            (typeof getDefaultMarket === "function"
                ? getDefaultMarket()
                : "US") ||
            "US",
    )
        .trim()
        .toUpperCase();

    if (mkt === "ASX") {
        return (
            toMatch(`${norm}.AX`, quotes[`${norm}.AX`]) ||
            toMatch(norm, quotes[norm])
        );
    }
    return (
        toMatch(norm, quotes[norm]) ||
        toMatch(`${norm}.AX`, quotes[`${norm}.AX`])
    );
}

function serializePortfolioState() {
    const depositEl = document.getElementById("deposit");
    const minBuyEl = document.getElementById("minBuy");
    const completeEl = document.getElementById("completeRebalance");
    const rawDep = depositEl && depositEl.value
        ? String(depositEl.value).replace(/-/g, "")
        : "";
    const capMode = typeof getCapitalMode === "function"
        ? getCapitalMode()
        : "deposit";
    return {
        deposit: rawDep,
        capitalMode: capMode,
        minBuy:
            minBuyEl && minBuyEl.value !== undefined && minBuyEl.value !== ""
                ? minBuyEl.value
                : "0",
        completeRebalance: completeEl ? completeEl.checked : false,
        inputMode: isSharesInputMode() ? "shares" : "value",
        fractionalShares: isFractionalSharesEnabled(),
        sortField:
            typeof currentSortField !== "undefined" ? currentSortField : "none",
        sortDirection:
            typeof currentSortDirection !== "undefined"
                ? currentSortDirection
                : "desc",
        holdings: Array.isArray(holdingsData) ? holdingsData : [],
    };
}

function deserializePortfolioState(data) {
    if (!data) return;
    if (data.inputMode) {
        try {
            localStorage.setItem(
                "rebalancer_input_mode",
                data.inputMode === "shares" ? "shares" : "value",
            );
        } catch (e) {}
    }
    if (data.fractionalShares !== undefined) {
        try {
            localStorage.setItem(
                "rebalancer_fractional_shares",
                data.fractionalShares ? "true" : "false",
            );
        } catch (e) {}
    }
    if (data.sortField && typeof currentSortField !== "undefined") {
        currentSortField = data.sortField;
    }
    if (data.sortDirection && typeof currentSortDirection !== "undefined") {
        currentSortDirection = data.sortDirection;
    }
    const depositEl = document.getElementById("deposit");
    const minBuyEl = document.getElementById("minBuy");
    const completeEl = document.getElementById("completeRebalance");
    const rawDep =
        data.deposit !== undefined && data.deposit !== null
            ? String(data.deposit).trim()
            : "";
    let nextMode = "deposit";
    const dm = data.capitalMode;
    if (dm === "deposit" || dm === "withdraw") {
        nextMode = dm;
    } else if (rawDep.startsWith("-") || parseFloat(rawDep) < 0) {
        nextMode = "withdraw";
    }
    if (typeof capitalMode !== "undefined") {
        capitalMode = nextMode;
    }
    if (depositEl) depositEl.value = rawDep.replace(/-/g, "");
    if (typeof updateCapitalModeUI === "function") {
        updateCapitalModeUI();
    }
    if (minBuyEl) {
        const rawMb =
            data.minBuy !== undefined && data.minBuy !== ""
                ? String(data.minBuy).replace(/-/g, "")
                : "0";
        minBuyEl.value = rawMb;
    }
    if (completeEl) completeEl.checked = Boolean(data.completeRebalance);

    if (Array.isArray(data.holdings) && data.holdings.length > 0) {
        holdingsData = data.holdings;
        if (typeof ensureHoldingsOriginalIndices === "function") {
            ensureHoldingsOriginalIndices();
        }
    } else {
        initDefaultHoldings();
    }
    onToggleCompleteRebalance();
    renderRows();
}

function getCurrentPortfolioState() {
    return serializePortfolioState();
}

function loadPortfolioFromState(data) {
    if (!data) return;
    deserializePortfolioState(data);
    saveFormData();
}

async function handleSignUpSubmit(event) {
    if (event && event.preventDefault) event.preventDefault();
    const emailInput = document.getElementById("signUpEmail");
    const passInput = document.getElementById("signUpPassword");
    const confirmInput = document.getElementById("signUpConfirmPassword");

    const email = emailInput ? emailInput.value.trim().toLowerCase() : "";
    const password = passInput ? passInput.value : "";
    const confirm = confirmInput ? confirmInput.value : "";

    if (!email || !email.includes("@")) {
        showFeedback(
            "signUpFeedback",
            "Please enter a valid email address.",
            true,
        );
        return;
    }
    if (password.length < 8) {
        showFeedback(
            "signUpFeedback",
            "Password must be at least 8 characters long.",
            true,
        );
        return;
    }
    if (password !== confirm) {
        showFeedback("signUpFeedback", "Passwords do not match.", true);
        return;
    }

    const existing = await RebalanceSync.getAccount(email);
    if (existing) {
        showFeedback(
            "signUpFeedback",
            "An account with this email already exists. Please sign in.",
            true,
        );
        return;
    }

    try {
        const keys = await RebalanceCrypto.deriveKeys(email, password);
        const currentState = getCurrentPortfolioState();
        const encryptedVault = await RebalanceCrypto.encryptPortfolio(
            currentState,
            keys.encryptionKey,
        );

        // Forward-compatible schema version 2 (Cloudflare D1 ready)
        const newAccount = {
            email: email,
            authHash: keys.authHash,
            schemaVersion: 2,
            vaultVersion: 1,
            vault: encryptedVault,
            recoveryEnvelope: null,
            tier: "free",
            stripeCustomerId: null,
            subscriptionStatus: "none",
            subscriptionExpiresAt: null,
            preferences: {
                currency: "USD",
                theme: "auto",
                autoSync: true,
            },
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            lastLoginAt: new Date().toISOString(),
        };

        await RebalanceSync.saveAccount(newAccount);

        currentAccount = {
            email: email,
            tier: newAccount.tier,
            schemaVersion: newAccount.schemaVersion,
            vaultVersion: newAccount.vaultVersion,
            keys: keys,
        };

        const remSignUpEl = document.getElementById("signUpRememberMe");
        const rememberMeSignUp = remSignUpEl ? remSignUpEl.checked : true;
        saveSession(email, keys.rawKeyHex, keys.authHash, rememberMeSignUp);

        updateAccountUI();
        const signUpForm = document.getElementById("signUpForm");
        if (signUpForm && typeof signUpForm.reset === "function")
            signUpForm.reset();
        showFeedback(
            "signUpFeedback",
            "Account created successfully! Signed in.",
            false,
        );

        const onboardingActive =
            typeof isOnboardingOpen === "function" &&
            isOnboardingOpen() &&
            typeof onOnboardingAuthSuccess === "function";
        if (onboardingActive) {
            onOnboardingAuthSuccess("signup", null);
        } else {
            setTimeout(() => {
                switchAccountTab("status");
            }, 400);
        }
    } catch (err) {
        showFeedback(
            "signUpFeedback",
            "Error creating account: " + err.message,
            true,
        );
    }
}

async function handleSignInSubmit(event) {
    if (event && event.preventDefault) event.preventDefault();
    const emailInput = document.getElementById("signInEmail");
    const passInput = document.getElementById("signInPassword");

    const email = emailInput ? emailInput.value.trim().toLowerCase() : "";
    const password = passInput ? passInput.value : "";

    if (!email) {
        showFeedback(
            "signInFeedback",
            "Please enter your email address.",
            true,
        );
        return;
    }
    if (!password) {
        showFeedback(
            "signInFeedback",
            "Please enter your master password.",
            true,
        );
        return;
    }

    try {
        const keys = await RebalanceCrypto.deriveKeys(email, password);
        const account = await RebalanceSync.getAccount(email, keys.authHash);
        if (!account) {
            showFeedback(
                "signInFeedback",
                "No account found with this email. Please create an account.",
                true,
            );
            return;
        }
        if (keys.authHash !== account.authHash) {
            showFeedback(
                "signInFeedback",
                "Incorrect master password. Please try again.",
                true,
            );
            return;
        }

        // Forward-compatible schema normalization
        let modified = false;
        if (!account.schemaVersion || account.schemaVersion < 2) {
            account.schemaVersion = 2;
            account.vaultVersion = account.vaultVersion || 1;
            account.tier = account.tier || "free";
            account.recoveryEnvelope = account.recoveryEnvelope || null;
            account.stripeCustomerId = account.stripeCustomerId || null;
            account.subscriptionStatus = account.subscriptionStatus || "none";
            account.subscriptionExpiresAt =
                account.subscriptionExpiresAt || null;
            account.preferences = account.preferences || {
                currency: "USD",
                theme: "auto",
                autoSync: true,
            };
            modified = true;
        }
        account.lastLoginAt = new Date().toISOString();
        modified = true;
        if (modified) {
            await RebalanceSync.saveAccount(account);
        }

        currentAccount = {
            email: email,
            tier: account.tier || "free",
            schemaVersion: account.schemaVersion || 2,
            vaultVersion: account.vaultVersion || 1,
            keys: keys,
        };

        const remSignInEl = document.getElementById("signInRememberMe");
        const rememberMeSignIn = remSignInEl ? remSignInEl.checked : true;
        saveSession(email, keys.rawKeyHex, keys.authHash, rememberMeSignIn);

        let decryptedVault = null;
        if (account.vault) {
            try {
                decryptedVault = await RebalanceCrypto.decryptPortfolio(
                    account.vault,
                    keys.encryptionKey,
                );
                loadPortfolioFromState(decryptedVault);
            } catch (decErr) {
                console.error("Failed to decrypt stored vault:", decErr);
            }
        }

        updateAccountUI();
        const signInForm = document.getElementById("signInForm");
        if (signInForm && typeof signInForm.reset === "function")
            signInForm.reset();
        showFeedback("signInFeedback", "Signed in successfully!", false);

        const onboardingActive =
            typeof isOnboardingOpen === "function" &&
            isOnboardingOpen() &&
            typeof onOnboardingAuthSuccess === "function";
        if (onboardingActive) {
            onOnboardingAuthSuccess("signin", decryptedVault);
        } else {
            setTimeout(() => {
                switchAccountTab("status");
            }, 400);
        }
    } catch (err) {
        showFeedback(
            "signInFeedback",
            "Error signing in: " + err.message,
            true,
        );
    }
}

function handleSignOut() {
    clearSession();
    currentAccount = null;
    const recBox = document.getElementById("recoveryKeyDisplayBox");
    if (recBox) recBox.style.display = "none";
    updateAccountUI();
    switchAccountTab("status");
}

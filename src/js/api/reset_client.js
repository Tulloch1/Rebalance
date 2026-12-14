// --- Persistent & Ephemeral Session Management ---
function saveSession(email, rawKeyHex, authHash, rememberMe = true) {
    try {
        const payload = JSON.stringify({
            email: email,
            rawKeyHex: rawKeyHex,
            authHash: authHash,
            rememberMe: Boolean(rememberMe),
            savedAt: new Date().toISOString(),
        });
        if (rememberMe) {
            if (typeof localStorage !== "undefined") {
                localStorage.setItem("rebalance_session", payload);
            }
            if (typeof sessionStorage !== "undefined") {
                sessionStorage.removeItem("rebalance_session");
            }
        } else {
            if (typeof sessionStorage !== "undefined") {
                sessionStorage.setItem("rebalance_session", payload);
            }
            if (typeof localStorage !== "undefined") {
                localStorage.removeItem("rebalance_session");
            }
        }
    } catch (e) {
        console.error("Failed to save session:", e);
    }
}

function clearSession() {
    try {
        if (typeof sessionStorage !== "undefined") {
            sessionStorage.removeItem("rebalance_session");
        }
        if (typeof localStorage !== "undefined") {
            localStorage.removeItem("rebalance_session");
        }
    } catch (e) {
        console.error("Failed to clear session:", e);
    }
}

function getSession() {
    try {
        // 1. Check sessionStorage first (ephemeral session)
        if (typeof sessionStorage !== "undefined") {
            const sessionData = sessionStorage.getItem("rebalance_session");
            if (sessionData) return JSON.parse(sessionData);
        }
        // 2. Fall back to localStorage (persistent session)
        if (typeof localStorage !== "undefined") {
            const localData = localStorage.getItem("rebalance_session");
            if (localData) return JSON.parse(localData);
        }
    } catch (e) {
        console.error("Failed to read session:", e);
    }
    return null;
}

function onToggleStatusRememberMe(isRemembered) {
    if (!currentAccount || !currentAccount.email || !currentAccount.keys)
        return;
    saveSession(
        currentAccount.email,
        currentAccount.keys.rawKeyHex,
        currentAccount.keys.authHash,
        isRemembered,
    );
    updateAccountUI();
}

async function restoreSession() {
    const session = getSession();
    if (!session || !session.email || !session.rawKeyHex) {
        updateAccountUI();
        return null;
    }
    try {
        const encryptionKey = await RebalanceCrypto.importEncryptionKey(
            session.rawKeyHex,
        );
        const keys = {
            authHash: session.authHash,
            encryptionKey: encryptionKey,
            rawKeyHex: session.rawKeyHex,
        };
        const account = await RebalanceSync.getAccount(
            session.email,
            session.authHash,
        );
        if (!account) {
            clearSession();
            updateAccountUI();
            return null;
        }
        if (
            account.authHash &&
            session.authHash &&
            account.authHash !== session.authHash
        ) {
            clearSession();
            updateAccountUI();
            return null;
        }

        currentAccount = {
            email: account.email,
            tier: account.tier || "free",
            schemaVersion: account.schemaVersion || 2,
            vaultVersion: account.vaultVersion || 1,
            keys: keys,
        };

        if (account.vault) {
            try {
                const decrypted = await RebalanceCrypto.decryptPortfolio(
                    account.vault,
                    keys.encryptionKey,
                );
                loadPortfolioFromState(decrypted);
            } catch (decErr) {
                console.error(
                    "Failed to decrypt stored vault on session restore:",
                    decErr,
                );
            }
        }

        updateAccountUI();
        if (
            typeof isOnboardingStepActive === "function" &&
            isOnboardingStepActive(1)
        ) {
            const backBtn = document.getElementById("btnOnboardingBack");
            if (backBtn) backBtn.style.display = "none";
        }
        return currentAccount;
    } catch (err) {
        console.error("Failed to restore session:", err);
        clearSession();
        updateAccountUI();
        return null;
    }
}

// --- Emergency Recovery Key Handlers ---
function toggleRecoverySection() {
    const sec = document.getElementById("recoverySection");
    if (!sec) return;
    const isHidden = sec.style.display === "none" || !sec.style.display;
    sec.style.display = isHidden ? "block" : "none";
    if (isHidden) {
        const recKeyInput = document.getElementById("recoveryKeyInput");
        if (recKeyInput) recKeyInput.focus();
    } else {
        resetCleanSlateForm();
    }
}

async function handleGenerateRecoveryKey() {
    if (!currentAccount || !currentAccount.email) {
        if (typeof alert === "function")
            alert(
                "Please sign in first to generate an Emergency Recovery Key.",
            );
        return;
    }
    try {
        const recoveryKey = RebalanceCrypto.generateRecoveryKey();
        const recKeyEl = document.getElementById("recoveryKeyCode");
        const recBox = document.getElementById("recoveryKeyDisplayBox");
        if (recKeyEl) recKeyEl.innerText = recoveryKey;
        if (recBox) recBox.style.display = "block";

        // Derive key & create zero-knowledge recoveryEnvelope of current
        // portfolio state
        const recEncKey = await RebalanceCrypto.deriveRecoveryEncryptionKey(
            currentAccount.email,
            recoveryKey,
        );
        const recoveryProof = await RebalanceCrypto.deriveRecoveryProof(
            currentAccount.email,
            recoveryKey,
        );
        const currentState = getCurrentPortfolioState();
        const recoveryEnvelope = await RebalanceCrypto.encryptPortfolio(
            currentState,
            recEncKey,
        );
        recoveryEnvelope.recoveryProof = recoveryProof;

        // Save recoveryEnvelope into account record
        const account = await RebalanceSync.getAccount(currentAccount.email);
        if (account) {
            account.recoveryEnvelope = recoveryEnvelope;
            account.updatedAt = new Date().toISOString();
            await RebalanceSync.saveAccount(account);
            await RebalanceSync.syncVault(
                currentAccount.email,
                account.vault,
                account.vaultVersion,
                recoveryEnvelope,
            );
        }

        const btnGen = document.getElementById("btnGenRecoveryKey");
        if (btnGen) btnGen.innerText = "Regenerate Emergency Recovery Key";

        if (typeof alert === "function") {
            alert(
                "Emergency Recovery Key generated! Make sure to copy or" +
                    " download it immediately and store it securely.",
            );
        }
    } catch (err) {
        console.error("Failed to generate recovery key:", err);
        if (typeof alert === "function")
            alert("Failed to generate recovery key: " + err.message);
    }
}

function copyRecoveryKey() {
    const codeEl = document.getElementById("recoveryKeyCode");
    const key = codeEl ? codeEl.innerText.trim() : "";
    if (!key) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard
            .writeText(key)
            .then(() => {
                if (typeof alert === "function")
                    alert(
                        "Emergency Recovery Key copied to clipboard! " +
                            "Store it in a secure password manager.",
                    );
            })
            .catch(() => {
                if (typeof prompt === "function")
                    prompt("Copy your Emergency Recovery Key:", key);
            });
    } else if (typeof prompt === "function") {
        prompt("Copy your Emergency Recovery Key:", key);
    }
}

function downloadRecoveryKit() {
    const codeEl = document.getElementById("recoveryKeyCode");
    const key = codeEl ? codeEl.innerText.trim() : "";
    if (!key) return;
    const email = currentAccount ? currentAccount.email : "user";
    const safeEmail = email.replace(/[^a-zA-Z0-9]/g, "_");
    const kitText = [
        "=============================================================",
        "PORTFOLIO REBALANCER - EMERGENCY RECOVERY KIT",
        "=============================================================",
        `Account Email:  ${email}`,
        `Generated:      ${new Date().toISOString()}`,
        "",
        "EMERGENCY RECOVERY KEY:",
        key,
        "",
        "INSTRUCTIONS:",
        "1. Store this file or key in a secure location (e.g. 1Password,",
        "   Bitwarden, or printed safe).",
        '2. If you forget your Master Password, click ' +
            '"Forgot Master Password?"',
        "   on the Sign In screen.",
        "3. Enter your email, this Emergency Recovery Key, and set a new " +
            "Master",
        "   Password.",
        "4. Your portfolio will be restored and re-encrypted with your new",
        "   master password.",
        "5. NEVER share this key with anyone. It can decrypt your portfolio",
        "   holdings without your master password.",
        "=============================================================",
        "",
    ].join("\n");
    const blob = new Blob([kitText], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `rebalance_recovery_key_${safeEmail}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

async function handleRecoverAccount() {
    const emailInput = document.getElementById("signInEmail");
    const keyInput = document.getElementById("recoveryKeyInput");
    const passInput = document.getElementById("recoveryNewPassword");

    const email = emailInput ? emailInput.value.trim().toLowerCase() : "";
    const recoveryKey = keyInput ? keyInput.value.trim() : "";
    const newPassword = passInput ? passInput.value : "";

    if (!email || !email.includes("@")) {
        showFeedback(
            "signInFeedback",
            "Please enter your account email in the Email Address field above.",
            true,
        );
        return;
    }
    if (!recoveryKey) {
        showFeedback(
            "signInFeedback",
            "Please enter your Emergency Recovery Key.",
            true,
        );
        return;
    }
    if (!newPassword || newPassword.length < 8) {
        showFeedback(
            "signInFeedback",
            "New Master Password must be at least 8 characters long.",
            true,
        );
        return;
    }

    const account = await RebalanceSync.getAccount(email);
    if (!account) {
        showFeedback(
            "signInFeedback",
            "No account found with this email.",
            true,
        );
        return;
    }
    if (!account.recoveryEnvelope) {
        showFeedback(
            "signInFeedback",
            "No Emergency Recovery Key has been configured for this account.",
            true,
        );
        return;
    }

    try {
        // 1. Derive key & recoveryProof from recoveryKey + email
        const recEncKey = await RebalanceCrypto.deriveRecoveryEncryptionKey(
            email,
            recoveryKey,
        );
        const recoveryProof = await RebalanceCrypto.deriveRecoveryProof(
            email,
            recoveryKey,
        );

        // 2. Decrypt the recoveryEnvelope
        const restoredPortfolio = await RebalanceCrypto.decryptPortfolio(
            account.recoveryEnvelope,
            recEncKey,
        );

        // 3. Derive new master keys from the new password
        const newKeys = await RebalanceCrypto.deriveKeys(email, newPassword);

        // 4. Encrypt portfolio with new master key
        const newVault = await RebalanceCrypto.encryptPortfolio(
            restoredPortfolio,
            newKeys.encryptionKey,
        );

        // 5. Update account record with new credentials & vault
        account.authHash = newKeys.authHash;
        account.vault = newVault;
        account.vaultVersion = (account.vaultVersion || 1) + 1;
        account.updatedAt = new Date().toISOString();
        account.lastLoginAt = new Date().toISOString();
        await RebalanceSync.saveAccount(account);
        await RebalanceSync.recoverAccount(
            email,
            newKeys.authHash,
            newVault,
            account.vaultVersion,
            recoveryProof,
        );

        // 6. Sign in with the recovered session
        currentAccount = {
            email: email,
            tier: account.tier || "free",
            schemaVersion: account.schemaVersion || 2,
            vaultVersion: account.vaultVersion,
            keys: newKeys,
        };

        const existingSession = getSession();
        const rememberMe = existingSession
            ? existingSession.rememberMe !== false
            : true;
        saveSession(email, newKeys.rawKeyHex, newKeys.authHash, rememberMe);

        loadPortfolioFromState(restoredPortfolio);
        updateAccountUI();

        const recSec = document.getElementById("recoverySection");
        if (recSec) recSec.style.display = "none";
        if (keyInput) keyInput.value = "";
        if (passInput) passInput.value = "";

        showFeedback(
            "signInFeedback",
            "Account successfully recovered! New Master Password has been" +
                " saved.",
            false,
        );
        const onboardingActive =
            typeof isOnboardingOpen === "function" &&
            isOnboardingOpen() &&
            typeof onOnboardingAuthSuccess === "function";
        if (onboardingActive) {
            onOnboardingAuthSuccess("recover", restoredPortfolio);
        } else {
            setTimeout(() => {
                switchAccountTab("status");
            }, 600);
        }
    } catch (err) {
        showFeedback(
            "signInFeedback",
            "Recovery failed: invalid key or corrupted recovery data.",
            true,
        );
    }
}

let cleanSlateCooldownTimer = null;

function initOtpInputs() {
    if (typeof document === "undefined") return;
    const container = document.getElementById("otpTileContainer");
    if (!container) return;
    const digits = typeof container.querySelectorAll === "function"
        ? container.querySelectorAll(".otp-digit")
        : typeof document.querySelectorAll === "function"
          ? document.querySelectorAll(".otp-digit")
          : [];
    if (!digits || typeof digits.forEach !== "function") return;
    const hiddenCode = document.getElementById("cleanSlateCode");

    function syncHiddenCode() {
        if (!hiddenCode) return;
        let code = "";
        digits.forEach((d) => {
            code += (d && d.value ? d.value : "");
        });
        hiddenCode.value = code;
    }

    digits.forEach((input, idx) => {
        if (!input || typeof input.addEventListener !== "function") return;
        input.addEventListener("input", (e) => {
            const val = e.target.value.replace(/[^0-9]/g, "");
            e.target.value = val ? val[val.length - 1] : "";
            syncHiddenCode();
            if (val && idx < digits.length - 1 && digits[idx + 1]) {
                if (typeof digits[idx + 1].focus === "function") {
                    digits[idx + 1].focus();
                }
                if (typeof digits[idx + 1].select === "function") {
                    digits[idx + 1].select();
                }
            }
        });

        input.addEventListener("keydown", (e) => {
            if (e.key === "Backspace" && !e.target.value && idx > 0) {
                if (digits[idx - 1]) {
                    if (typeof digits[idx - 1].focus === "function") {
                        digits[idx - 1].focus();
                    }
                    digits[idx - 1].value = "";
                }
                syncHiddenCode();
            }
        });

        input.addEventListener("paste", (e) => {
            e.preventDefault();
            const pasteData = (e.clipboardData || window.clipboardData)
                ?.getData("text") || "";
            const numOnly = pasteData.replace(/[^0-9]/g, "");
            if (!numOnly) return;
            for (let i = 0; i < digits.length; i++) {
                if (digits[i]) digits[i].value = numOnly[i] || "";
            }
            syncHiddenCode();
            const nextIdx = Math.min(numOnly.length, digits.length - 1);
            if (digits[nextIdx] &&
                typeof digits[nextIdx].focus === "function") {
                digits[nextIdx].focus();
            }
        });
    });
}

function resetCleanSlateForm() {
    const csSec = document.getElementById("cleanSlateSection");
    if (csSec) csSec.style.display = "none";
    const csFb = document.getElementById("cleanSlateFeedback");
    if (csFb) {
        csFb.innerText = "";
        csFb.style.display = "none";
    }
    const s1 = document.getElementById("cleanSlateStep1");
    if (s1) s1.style.display = "block";
    const s2 = document.getElementById("cleanSlateStep2");
    if (s2) s2.style.display = "none";
    const bc = document.getElementById("cleanSlateBillingChallenge");
    if (bc) bc.style.display = "none";
    const emailIn = document.getElementById("cleanSlateEmail");
    if (emailIn) emailIn.value = "";
    const emailNotice = document.getElementById("cleanSlateEmailNotice");
    if (emailNotice) {
        emailNotice.innerText = "";
        emailNotice.style.display = "none";
    }
    const codeIn = document.getElementById("cleanSlateCode");
    if (codeIn) codeIn.value = "";
    if (typeof document !== "undefined") {
        const otpDigits = document.querySelectorAll(".otp-digit");
        if (otpDigits) {
            otpDigits.forEach((d) => {
                d.value = "";
            });
        }
    }
    const cardIn = document.getElementById("cleanSlateCardLast4");
    if (cardIn) cardIn.value = "";
    const p1 = document.getElementById("cleanSlateNewPassword");
    if (p1) p1.value = "";
    const p2 = document.getElementById("cleanSlateConfirmPassword");
    if (p2) p2.value = "";
    if (cleanSlateCooldownTimer) {
        if (typeof clearInterval === "function")
            clearInterval(cleanSlateCooldownTimer);
        cleanSlateCooldownTimer = null;
    }
    const cdEl = document.getElementById("cleanSlateCooldown");
    if (cdEl) {
        cdEl.innerText = "";
        cdEl.style.display = "none";
    }
    const resendBtn = document.getElementById("btnResendResetCode");
    if (resendBtn) {
        resendBtn.disabled = false;
        resendBtn.style.opacity = "1";
        resendBtn.style.cursor = "pointer";
    }
}

function toggleCleanSlateSection() {
    const sec = document.getElementById("cleanSlateSection");
    if (!sec) return;
    const isHidden = sec.style.display === "none" || !sec.style.display;
    sec.style.display = isHidden ? "block" : "none";
    if (isHidden) {
        const s1 = document.getElementById("cleanSlateStep1");
        if (s1) s1.style.display = "block";
        const s2 = document.getElementById("cleanSlateStep2");
        if (s2) s2.style.display = "none";
        const csEmail = document.getElementById("cleanSlateEmail");
        const topEmail = document.getElementById("signInEmail");
        if (csEmail) {
            if (!csEmail.value && topEmail && topEmail.value) {
                csEmail.value = topEmail.value.trim();
            }
            if (typeof csEmail.focus === "function") csEmail.focus();
        }
    } else {
        const csFb = document.getElementById("cleanSlateFeedback");
        if (csFb) {
            csFb.innerText = "";
            csFb.style.display = "none";
        }
    }
}

async function handleRequestResetCode(isResend = false) {
    const csEmailInput = document.getElementById("cleanSlateEmail");
    const topEmailInput = document.getElementById("signInEmail");
    const emailInput =
        csEmailInput && csEmailInput.value.trim()
            ? csEmailInput
            : topEmailInput && topEmailInput.value.trim()
              ? topEmailInput
              : csEmailInput || topEmailInput;
    const email = emailInput ? emailInput.value.trim().toLowerCase() : "";
    const siFb = document.getElementById("signInFeedback");
    if (siFb) siFb.style.display = "none";

    if (!email || !email.includes("@")) {
        showFeedback(
            "cleanSlateFeedback",
            "Please enter your account email in the Email Address field.",
            true,
        );
        if (csEmailInput && typeof csEmailInput.focus === "function")
            csEmailInput.focus();
        else if (emailInput && typeof emailInput.focus === "function")
            emailInput.focus();
        return;
    }
    if (csEmailInput && !csEmailInput.value) {
        csEmailInput.value = email;
    }

    const resendBtn = document.getElementById("btnResendResetCode");
    if (isResend && resendBtn && resendBtn.disabled) return;

    showFeedback("cleanSlateFeedback", "Sending verification code...", false);

    try {
        const res = await RebalanceSync.requestReset(email);
        if (!res.success) {
            showFeedback(
                "cleanSlateFeedback",
                res.error || "Failed to request reset code.",
                true,
            );
            return;
        }

        const s1 = document.getElementById("cleanSlateStep1");
        if (s1) s1.style.display = "none";
        const s2 = document.getElementById("cleanSlateStep2");
        if (s2) s2.style.display = "block";

        const emailNotice = document.getElementById("cleanSlateEmailNotice");
        if (emailNotice) {
            emailNotice.innerText = `Resetting account: ${email}`;
            emailNotice.style.display = "block";
        }

        const billEl = document.getElementById("cleanSlateBillingChallenge");
        if (billEl) {
            billEl.style.display = res.requiresBillingChallenge
                ? "block"
                : "none";
        }

        const codeInput = document.getElementById("cleanSlateCode");
        if (codeInput) {
            codeInput.value = "";
            if (typeof codeInput.focus === "function") codeInput.focus();
        }
        try {
            initOtpInputs();
            if (typeof document !== "undefined" &&
                typeof document.querySelector === "function") {
                const firstDigit = document.querySelector(
                    ".otp-digit[data-index='0']"
                );
                if (firstDigit && typeof firstDigit.focus === "function") {
                    firstDigit.focus();
                }
            }
        } catch (e) {}

        showFeedback(
            "cleanSlateFeedback",
            "If an account exists with this email, a 6-digit verification" +
                " code has been sent (expires in 15 mins).",
            false,
        );

        // Start 60-second cooldown on Resend button
        let remainingSeconds = 60;
        const cdEl = document.getElementById("cleanSlateCooldown");
        if (resendBtn) {
            resendBtn.disabled = true;
            resendBtn.style.opacity = "0.5";
            resendBtn.style.cursor = "not-allowed";
        }
        if (cdEl) {
            cdEl.style.display = "inline";
            cdEl.innerText = `(${remainingSeconds}s)`;
        }

        if (cleanSlateCooldownTimer && typeof clearInterval === "function")
            clearInterval(cleanSlateCooldownTimer);
        if (typeof setInterval === "function") {
            cleanSlateCooldownTimer = setInterval(() => {
                remainingSeconds--;
                if (remainingSeconds <= 0) {
                    if (typeof clearInterval === "function")
                        clearInterval(cleanSlateCooldownTimer);
                    cleanSlateCooldownTimer = null;
                    if (resendBtn) {
                        resendBtn.disabled = false;
                        resendBtn.style.opacity = "1";
                        resendBtn.style.cursor = "pointer";
                    }
                    if (cdEl) {
                        cdEl.style.display = "none";
                        cdEl.innerText = "";
                    }
                } else if (cdEl) {
                    cdEl.innerText = `(${remainingSeconds}s)`;
                }
            }, 1000);
        }
    } catch (err) {
        showFeedback(
            "cleanSlateFeedback",
            "Error requesting reset code: " + err.message,
            true,
        );
    }
}

async function handleExecuteCleanSlate() {
    const csEmailInput = document.getElementById("cleanSlateEmail");
    const topEmailInput = document.getElementById("signInEmail");
    const emailInput =
        csEmailInput && csEmailInput.value.trim()
            ? csEmailInput
            : topEmailInput && topEmailInput.value.trim()
              ? topEmailInput
              : csEmailInput || topEmailInput;
    const codeInput = document.getElementById("cleanSlateCode");
    const cardInput = document.getElementById("cleanSlateCardLast4");
    const passInput = document.getElementById("cleanSlateNewPassword");
    const confirmInput = document.getElementById("cleanSlateConfirmPassword");
    const billBox = document.getElementById("cleanSlateBillingChallenge");

    const email = emailInput ? emailInput.value.trim().toLowerCase() : "";
    const code = codeInput ? codeInput.value.trim() : "";
    const cardLast4 = cardInput ? cardInput.value.trim() : "";
    const newPass = passInput ? passInput.value : "";
    const confirmPass = confirmInput ? confirmInput.value : "";
    const siFb = document.getElementById("signInFeedback");
    if (siFb) siFb.style.display = "none";

    if (!email || !email.includes("@")) {
        showFeedback(
            "cleanSlateFeedback",
            "Please enter your account email in the Email Address field.",
            true,
        );
        if (csEmailInput && typeof csEmailInput.focus === "function")
            csEmailInput.focus();
        return;
    }
    if (!code || !/^\d{6}$/.test(code)) {
        showFeedback(
            "cleanSlateFeedback",
            "Please enter the 6-digit verification code sent to your email.",
            true,
        );
        if (codeInput && typeof codeInput.focus === "function")
            codeInput.focus();
        return;
    }
    const isBillingRequired = billBox && billBox.style.display !== "none";
    if (isBillingRequired) {
        if (!cardLast4 || !/^\d{4}$/.test(cardLast4)) {
            showFeedback(
                "cleanSlateFeedback",
                "Please enter the last 4 digits of the payment card on file.",
                true,
            );
            if (cardInput && typeof cardInput.focus === "function")
                cardInput.focus();
            return;
        }
    }
    if (!newPass || newPass.length < 8) {
        showFeedback(
            "cleanSlateFeedback",
            "New Master Password must be at least 8 characters long.",
            true,
        );
        if (passInput && typeof passInput.focus === "function")
            passInput.focus();
        return;
    }
    if (newPass !== confirmPass) {
        showFeedback(
            "cleanSlateFeedback",
            "New passwords do not match. Please verify and try again.",
            true,
        );
        if (confirmInput && typeof confirmInput.focus === "function")
            confirmInput.focus();
        return;
    }

    showFeedback(
        "cleanSlateFeedback",
        "Verifying credentials & executing clean slate reset...",
        false,
    );

    try {
        const newKeys = await RebalanceCrypto.deriveKeys(email, newPass);
        const res = await RebalanceSync.cleanSlateReset(
            email,
            code,
            newKeys.authHash,
            cardLast4,
        );

        if (!res.success) {
            showFeedback(
                "cleanSlateFeedback",
                res.error || "Reset failed. Please try again.",
                true,
            );
            if (res.revoked) {
                resetCleanSlateForm();
            }
            return;
        }

        const account = res.account;

        // Reset current portfolio to default empty/clean slate
        initDefaultHoldings();
        capitalMode = "deposit";
        if (typeof updateCapitalModeUI === "function") {
            updateCapitalModeUI();
        }
        const depositEl = document.getElementById("deposit");
        if (depositEl) depositEl.value = "";
        const minBuyEl = document.getElementById("minBuy");
        if (minBuyEl) minBuyEl.value = "0";
        const completeEl = document.getElementById("completeRebalance");
        if (completeEl) completeEl.checked = false;
        renderRows();
        saveFormData();
        if (typeof updateConfigIndicator === "function") {
            updateConfigIndicator();
        }

        // Sign in user with new master key
        currentAccount = {
            email: email,
            tier: account.tier || "free",
            schemaVersion: account.schemaVersion || 2,
            vaultVersion: 1,
            keys: newKeys,
        };

        const existingSession = getSession();
        const rememberMe = existingSession
            ? existingSession.rememberMe !== false
            : true;
        saveSession(email, newKeys.rawKeyHex, newKeys.authHash, rememberMe);

        // Hide recovery box & recovery section
        const recBox = document.getElementById("recoveryKeyDisplayBox");
        if (recBox) recBox.style.display = "none";
        const recSec = document.getElementById("recoverySection");
        if (recSec) recSec.style.display = "none";

        resetCleanSlateForm();
        updateAccountUI();

        showFeedback(
            "cleanSlateFeedback",
            "Clean slate reset successful! Account credentials updated &" +
                " Pro subscription preserved.",
            false,
        );

        const onboardingActive =
            typeof isOnboardingOpen === "function" &&
            isOnboardingOpen() &&
            typeof onOnboardingAuthSuccess === "function";
        if (onboardingActive) {
            onOnboardingAuthSuccess("cleanslate", null);
        } else {
            setTimeout(() => {
                switchAccountTab("status");
            }, 600);
        }
    } catch (err) {
        console.error("Clean slate reset error:", err);
        showFeedback(
            "cleanSlateFeedback",
            "Failed to reset account: " + err.message,
            true,
        );
    }
}

async function exportEncryptedBackupData(passwordOverride) {
    const state = getCurrentPortfolioState();
    let keyToUse = null;
    let hint = "";

    if (passwordOverride) {
        const keys = await RebalanceCrypto.deriveKeys(
            "backup@rebalance.local",
            passwordOverride,
        );
        keyToUse = keys.encryptionKey;
        hint = "password_protected";
    } else if (currentAccount && currentAccount.keys) {
        keyToUse = currentAccount.keys.encryptionKey;
        hint = `account: ${currentAccount.email}`;
    } else {
        const pass =
            typeof prompt === "function"
                ? prompt("Enter a password to encrypt your portfolio backup:")
                : null;
        if (!pass) return null;
        if (pass.length < 6) {
            if (typeof alert === "function")
                alert("Password must be at least 6 characters.");
            return null;
        }
        const keys = await RebalanceCrypto.deriveKeys(
            "guest_backup@rebalance.local",
            pass,
        );
        keyToUse = keys.encryptionKey;
        hint = "guest_backup";
    }

    const encrypted = await RebalanceCrypto.encryptPortfolio(state, keyToUse);
    return {
        type: "rebalance_encrypted_backup",
        version: 1,
        createdAt: new Date().toISOString(),
        hint: hint,
        payload: encrypted,
    };
}

async function exportEncryptedBackup() {
    try {
        const backupFile = await exportEncryptedBackupData();
        if (!backupFile) return;

        const blob = new Blob([JSON.stringify(backupFile, null, 2)], {
            type: "application/json",
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        const dateIso = new Date().toISOString().slice(0, 10);
        a.download = `rebalance_backup_${dateIso}.enc.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    } catch (err) {
        if (typeof alert === "function") alert("Export failed: " + err.message);
        else console.error("Export failed:", err);
    }
}

async function importEncryptedBackupData(
    backupObj,
    passwordOverride,
    emailHintOverride,
) {
    if (!backupObj || typeof backupObj !== "object") {
        throw new Error("Invalid backup data format.");
    }

    let envelope = null;
    if (backupObj.payload && backupObj.payload.iv && backupObj.payload.data) {
        envelope = backupObj.payload;
    } else if (backupObj.iv && backupObj.data) {
        envelope = backupObj;
    } else {
        throw new Error("Invalid envelope structure in backup.");
    }

    let decrypted = null;

    // 1. If password is explicitly provided, verify and decrypt with it
    // directly
    if (passwordOverride) {
        let emailGuess = emailHintOverride;
        if (
            !emailGuess &&
            backupObj.hint &&
            backupObj.hint.startsWith("account: ")
        ) {
            emailGuess = backupObj.hint.replace("account: ", "").trim();
        } else if (!emailGuess && backupObj.hint === "password_protected") {
            emailGuess = "backup@rebalance.local";
        } else if (!emailGuess) {
            emailGuess = "guest_backup@rebalance.local";
        }

        const keys = await RebalanceCrypto.deriveKeys(
            emailGuess,
            passwordOverride,
        );
        try {
            decrypted = await RebalanceCrypto.decryptPortfolio(
                envelope,
                keys.encryptionKey,
            );
        } catch (err1) {
            const isAmbiguous =
                !backupObj.hint || backupObj.hint === "legacy";
            if (isAmbiguous && emailGuess !== "guest_backup@rebalance.local") {
                try {
                    const guestKeys = await RebalanceCrypto.deriveKeys(
                        "guest_backup@rebalance.local",
                        passwordOverride,
                    );
                    decrypted = await RebalanceCrypto.decryptPortfolio(
                        envelope,
                        guestKeys.encryptionKey,
                    );
                } catch (err2) {
                    throw new Error(
                        "Decryption failed: incorrect password or" +
                        " corrupted backup.",
                    );
                }
            } else {
                throw new Error(
                    "Decryption failed: incorrect password or" +
                        " corrupted backup.",
                );
            }
        }
    } else {
        // 2. No password supplied upfront: if currently signed in, try current
        // session key first
        if (currentAccount && currentAccount.keys) {
            try {
                decrypted = await RebalanceCrypto.decryptPortfolio(
                    envelope,
                    currentAccount.keys.encryptionKey,
                );
            } catch (e) {
                // Key didn't match, prompt user for password
            }
        }

        if (!decrypted) {
            const pass =
                typeof prompt === "function"
                    ? prompt("Enter the password used to encrypt this backup:")
                    : null;
            if (!pass)
                throw new Error(
                    "A password is required to decrypt this backup.",
                );
            return await importEncryptedBackupData(
                backupObj,
                pass,
                emailHintOverride,
            );
        }
    }

    if (decrypted) {
        loadPortfolioFromState(decrypted);
        return decrypted;
    }
    throw new Error("Failed to restore portfolio.");
}

async function handleBackupFileSelect(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    event.target.value = "";

    try {
        const text = await file.text();
        const backupObj = JSON.parse(text);
        await importEncryptedBackupData(backupObj);
        if (typeof alert === "function") {
            alert("Portfolio successfully restored from encrypted backup!");
        }
        closeAccountModal();
    } catch (err) {
        if (typeof alert === "function") {
            alert("Import failed: " + err.message);
        } else {
            console.error("Import failed:", err);
        }
    }
}

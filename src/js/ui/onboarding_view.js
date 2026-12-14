// =========================================================================
// First-Time Guided Onboarding Wizard Controller
// - Prompts first-time users to Sign In, Create Account, or Continue as Guest
// - Guides users through Holdings -> Deposit/Withdrawal -> Configurations
// - Live-mounts canonical workspace/modal sections without duplicating DOM IDs
// =========================================================================

const ONBOARDING_DONE_KEY = "rebalance_onboarding_done";
const ONBOARDING_STEP_KEY = "rebalance_onboarding_step";

let onboardingCurrentStep = 0;
let onboardingAuthMode = "signin";
let onboardingStep1UploadActive = false;
let onboardingImportNoticeTimer = null;
const onboardingMounts = [];

function hasNonEmptyHoldings(holdings) {
    if (!Array.isArray(holdings)) return false;
    return holdings.some((h) => {
        if (!h || typeof h !== "object") return false;
        return [h.t, h.v, h.p, h.q, h.w].some(
            (val) =>
                val !== undefined &&
                val !== null &&
                String(val).trim() !== "",
        );
    });
}

function hasSavedVaultHoldings(stateObj) {
    return Boolean(stateObj && hasNonEmptyHoldings(stateObj.holdings));
}

function hasLocalSavedData() {
    try {
        if (
            typeof sessionStorage !== "undefined" &&
            sessionStorage.getItem("rebalance_session")
        ) {
            return true;
        }
        if (typeof localStorage !== "undefined") {
            if (localStorage.getItem("rebalance_session")) {
                return true;
            }
            const rawState = localStorage.getItem("rebalancer_state");
            if (rawState) {
                const parsed = JSON.parse(rawState);
                if (parsed && hasNonEmptyHoldings(parsed.holdings)) {
                    return true;
                }
                const depStr =
                    parsed &&
                    parsed.deposit !== undefined &&
                    parsed.deposit !== null
                        ? String(parsed.deposit).trim()
                        : "";
                const depVal = parseFloat(depStr);
                if (depStr !== "" && !isNaN(depVal) && depVal > 0) {
                    return true;
                }
            }
        }
    } catch (e) {}
    return false;
}

function getSavedOnboardingStep() {
    try {
        if (typeof localStorage !== "undefined") {
            const raw = localStorage.getItem(ONBOARDING_STEP_KEY);
            if (raw === "0" || raw === "1" || raw === "2" || raw === "3") {
                return parseInt(raw, 10);
            }
        }
    } catch (e) {}
    return 0;
}

function shouldStartOnboarding() {
    try {
        if (typeof localStorage !== "undefined") {
            if (localStorage.getItem(ONBOARDING_DONE_KEY) === "true") {
                return false;
            }
            const savedStep = localStorage.getItem(ONBOARDING_STEP_KEY);
            if (
                savedStep === "0" ||
                savedStep === "1" ||
                savedStep === "2" ||
                savedStep === "3"
            ) {
                return true;
            }
        }
    } catch (e) {}
    if (hasLocalSavedData()) {
        return false;
    }
    return true;
}

function isOnboardingOpen() {
    return (
        typeof ModalManager !== "undefined" &&
        ModalManager.isOpen("onboardingModalOverlay")
    );
}

function isOnboardingStepActive(step) {
    return isOnboardingOpen() && onboardingCurrentStep === step;
}

function isOnboardingUploadActive() {
    return isOnboardingStepActive(1) && onboardingStep1UploadActive;
}

function restoreMountedEntry(entry) {
    if (!entry || !entry.node) return;
    const { node, slotEl, parent, placeholder } = entry;
    if (
        placeholder &&
        placeholder.parentNode &&
        typeof placeholder.parentNode.insertBefore === "function"
    ) {
        placeholder.parentNode.insertBefore(node, placeholder);
        if (typeof placeholder.parentNode.removeChild === "function") {
            placeholder.parentNode.removeChild(placeholder);
        }
    } else if (parent && typeof parent.appendChild === "function") {
        parent.appendChild(node);
    } else if (slotEl && Array.isArray(slotEl.children)) {
        const idx = slotEl.children.indexOf(node);
        if (idx !== -1) slotEl.children.splice(idx, 1);
    }
}

function unmountSingleNode(targetNode) {
    if (!targetNode) return;
    for (let i = onboardingMounts.length - 1; i >= 0; i--) {
        if (onboardingMounts[i] && onboardingMounts[i].node === targetNode) {
            const entry = onboardingMounts.splice(i, 1)[0];
            restoreMountedEntry(entry);
        }
    }
}

function mountNodeOnce(node, slotEl, keepSpacer = false) {
    if (!node || !slotEl) return;
    for (let i = 0; i < onboardingMounts.length; i++) {
        if (onboardingMounts[i] && onboardingMounts[i].node === node) {
            if (onboardingMounts[i].slotEl === slotEl) return;
            unmountSingleNode(node);
            break;
        }
    }
    const parent = node.parentNode || null;
    let placeholder = null;
    if (parent && typeof parent.insertBefore === "function") {
        if (keepSpacer && typeof document !== "undefined" &&
            typeof document.createElement === "function") {
            const spacer = document.createElement("div");
            spacer.className = "onboarding-home-spacer";
            const h = node.offsetHeight || 0;
            if (h > 0 && spacer.style) spacer.style.height = h + "px";
            placeholder = spacer;
        } else if (
            typeof document !== "undefined" &&
            typeof document.createComment === "function"
        ) {
            placeholder = document.createComment("onboarding-anchor");
        }
        if (placeholder) parent.insertBefore(placeholder, node);
    }
    if (typeof slotEl.appendChild === "function") {
        slotEl.appendChild(node);
    }
    onboardingMounts.push({ node, slotEl, parent, placeholder });
}

function unmountOnboardingContent() {
    while (onboardingMounts.length > 0) {
        restoreMountedEntry(onboardingMounts.pop());
    }
    onboardingStep1UploadActive = false;

    const guestSignIn = document.getElementById("btnOnboardingGuest");
    if (guestSignIn) guestSignIn.style.display = "none";
    const guestSignUp = document.getElementById("btnOnboardingGuestSignUp");
    if (guestSignUp) guestSignUp.style.display = "none";

    const impNotice = document.getElementById("onboardingImportNotice");
    if (impNotice) {
        impNotice.innerText = "";
        impNotice.style.display = "none";
    }
    if (onboardingImportNoticeTimer) {
        clearTimeout(onboardingImportNoticeTimer);
        onboardingImportNoticeTimer = null;
    }

    if (typeof switchAccountTab === "function") {
        switchAccountTab("status");
    }
}

function showOnboardingImportNotice(msg) {
    const noticeEl = document.getElementById("onboardingImportNotice");
    if (!noticeEl || !msg) return;
    noticeEl.textContent = msg;
    noticeEl.innerText = msg;
    noticeEl.style.display = "block";
    if (onboardingImportNoticeTimer) {
        clearTimeout(onboardingImportNoticeTimer);
    }
    onboardingImportNoticeTimer = setTimeout(() => {
        if (noticeEl) {
            noticeEl.style.display = "none";
        }
        onboardingImportNoticeTimer = null;
    }, 4000);
}

function openOnboardingUploadView() {
    if (!isOnboardingStepActive(1)) return;
    onboardingStep1UploadActive = true;
    const impNotice = document.getElementById("onboardingImportNotice");
    if (impNotice) {
        impNotice.innerText = "";
        impNotice.style.display = "none";
    }
    renderOnboardingStep();
    if (typeof populateCsvFormatDropdown === "function") {
        populateCsvFormatDropdown();
    }
    const sel = document.getElementById("csvFormatSelect");
    if (sel && typeof updateCsvGuide === "function") {
        updateCsvGuide(sel.value);
    }
}

function closeOnboardingUploadView() {
    if (!onboardingStep1UploadActive) return;
    onboardingStep1UploadActive = false;
    if (typeof resetCsvDropState === "function") resetCsvDropState();
    if (typeof hideCsvError === "function") hideCsvError();
    unmountSingleNode(document.getElementById("csvModalBodyContent"));
    renderOnboardingStep();
}

function updateOnboardingInputModeUI() {
    const isShares =
        typeof isSharesInputMode === "function" ? isSharesInputMode() : true;
    const sharesBtn = document.getElementById("btnInputModeShares");
    const valueBtn = document.getElementById("btnInputModeValue");
    if (sharesBtn) {
        if (sharesBtn.classList) {
            sharesBtn.classList.toggle("active", isShares);
        }
        if (typeof sharesBtn.setAttribute === "function") {
            sharesBtn.setAttribute("aria-pressed", isShares ? "true" : "false");
        }
    }
    if (valueBtn) {
        if (valueBtn.classList) {
            valueBtn.classList.toggle("active", !isShares);
        }
        if (typeof valueBtn.setAttribute === "function") {
            valueBtn.setAttribute("aria-pressed", !isShares ? "true" : "false");
        }
    }
}

function setOnboardingInputMode(mode) {
    const wantShares = mode !== "value";
    if (typeof onSettingInputModeToggle === "function") {
        onSettingInputModeToggle(wantShares);
    }
    updateOnboardingInputModeUI();
}

function updateOnboardingAuthSwitchUI() {
    const promptEl = document.getElementById("onboardingAuthSwitchPrompt");
    const toggleBtn = document.getElementById("btnOnboardingToggleAuth");
    const isSignUp = onboardingAuthMode === "signup";
    if (promptEl) {
        promptEl.innerText = isSignUp
            ? "Already have an account?"
            : "New to Rebalance?";
    }
    if (toggleBtn) {
        toggleBtn.innerText = isSignUp ? "Sign In" : "Create Account";
    }
}

function toggleOnboardingAuthMode(forceMode) {
    if (forceMode === "signin" || forceMode === "signup") {
        onboardingAuthMode = forceMode;
    } else {
        onboardingAuthMode =
            onboardingAuthMode === "signup" ? "signin" : "signup";
    }
    if (isOnboardingStepActive(0)) {
        renderOnboardingStep();
    } else {
        updateOnboardingAuthSwitchUI();
    }
}

function renderOnboardingStep() {
    if (typeof hideInfoTooltip === "function") {
        hideInfoTooltip();
    }

    const step = onboardingCurrentStep;
    const signInPane = document.getElementById("tab-pane-acc-signin");
    const signUpPane = document.getElementById("tab-pane-acc-signup");
    const csvBody = document.getElementById("csvModalBodyContent");

    if (step !== 0) {
        unmountSingleNode(signInPane);
        unmountSingleNode(signUpPane);
        const guestSignIn = document.getElementById("btnOnboardingGuest");
        if (guestSignIn) guestSignIn.style.display = "none";
        const guestSignUp = document.getElementById("btnOnboardingGuestSignUp");
        if (guestSignUp) guestSignUp.style.display = "none";
    }
    if (step !== 1) {
        onboardingStep1UploadActive = false;
        unmountSingleNode(csvBody);
    }

    for (let i = 0; i <= 3; i++) {
        const panel = document.getElementById(`onboardingStep${i}`);
        if (panel) {
            panel.style.display = i === step ? "" : "none";
        }
    }

    const badgeEl = document.getElementById("onboardingStepBadge");
    const titleEl = document.getElementById("onboardingModalTitle");
    const progEl = document.getElementById("onboardingStepProgress");
    const footerEl = document.getElementById("onboardingFooter");
    const backBtn = document.getElementById("btnOnboardingBack");
    const nextBtn = document.getElementById("btnOnboardingNext");
    const showUpload = step === 1 && onboardingStep1UploadActive;

    if (step === 0) {
        if (badgeEl) badgeEl.innerText = "Welcome";
        if (titleEl) {
            titleEl.innerText =
                onboardingAuthMode === "signup"
                    ? "Create Account"
                    : "Sign In or Continue as Guest";
        }
        if (progEl) progEl.style.display = "none";
        if (footerEl) footerEl.style.display = "none";
    } else {
        const titles = {
            1: showUpload ? "Upload Portfolio CSV / Excel" : "Enter Data",
            2: "Set Deposit / Withdrawal",
            3: "Set Configurations",
        };
        if (badgeEl) badgeEl.innerText = `Step ${step} of 3`;
        if (titleEl) titleEl.innerText = titles[step] || "Setup";
        if (progEl) {
            progEl.style.display = "flex";
            const segs =
                typeof progEl.querySelectorAll === "function"
                    ? progEl.querySelectorAll(".onboarding-progress-seg")
                    : [];
            if (segs && typeof segs.forEach === "function") {
                segs.forEach((seg) => {
                    const sAttr =
                        typeof seg.getAttribute === "function"
                            ? seg.getAttribute("data-step")
                            : null;
                    const sNum = parseInt(sAttr, 10);
                    if (seg.classList) {
                        seg.classList.toggle("active", sNum === step);
                        seg.classList.toggle("done", sNum < step);
                    }
                });
            }
        }
        if (footerEl) footerEl.style.display = "flex";
        if (backBtn) {
            const hideBack = Boolean(
                step === 1 &&
                    !showUpload &&
                    typeof currentAccount !== "undefined" &&
                    currentAccount &&
                    currentAccount.email,
            );
            backBtn.style.display = hideBack ? "none" : "";
        }
        if (nextBtn) {
            nextBtn.style.display = showUpload ? "none" : "";
            nextBtn.innerText = step === 3 ? "Finish" : "Next";
        }
    }

    if (step === 0) {
        const authSlot = document.getElementById("onboardingAuthSlot");
        const isSignUp = onboardingAuthMode === "signup";
        unmountSingleNode(isSignUp ? signInPane : signUpPane);
        const paneEl = isSignUp ? signUpPane : signInPane;
        if (paneEl && authSlot) {
            mountNodeOnce(paneEl, authSlot, false);
            if (paneEl.classList) paneEl.classList.add("active");
        }
        const guestSignIn = document.getElementById("btnOnboardingGuest");
        const guestSignUp = document.getElementById("btnOnboardingGuestSignUp");
        if (guestSignIn) guestSignIn.style.display = isSignUp ? "none" : "";
        if (guestSignUp) guestSignUp.style.display = isSignUp ? "" : "none";
        updateOnboardingAuthSwitchUI();
    } else if (step === 1) {
        const entryEl = document.getElementById("onboardingStep1Entry");
        const uploadEl = document.getElementById("onboardingStep1Upload");
        const holdingsGroup = document.getElementById("workspaceHoldingsGroup");
        const holdingsSlot = document.getElementById("onboardingHoldingsSlot");
        mountNodeOnce(holdingsGroup, holdingsSlot, true);

        if (showUpload) {
            if (entryEl) entryEl.style.display = "none";
            if (uploadEl) uploadEl.style.display = "";
            const uploadSlot = document.getElementById("onboardingUploadSlot");
            mountNodeOnce(csvBody, uploadSlot, false);
        } else {
            if (entryEl) entryEl.style.display = "";
            if (uploadEl) uploadEl.style.display = "none";
            unmountSingleNode(csvBody);
            updateOnboardingInputModeUI();
            if (typeof renderTableHeaders === "function") renderTableHeaders();
            if (typeof renderRows === "function") renderRows();
            if (typeof updateCurrencySymbols === "function") {
                updateCurrencySymbols();
            }
        }
    } else if (step === 2) {
        const capGroup = document.getElementById("workspaceCapitalGroup");
        const capSlot = document.getElementById("onboardingCapitalSlot");
        mountNodeOnce(capGroup, capSlot, true);
        if (typeof updateCapitalModeUI === "function") updateCapitalModeUI();
        if (typeof updateCurrencySymbols === "function") {
            updateCurrencySymbols();
        }
    } else if (step === 3) {
        const roundToggle = document.getElementById("settingRoundingToggle");
        if (roundToggle && typeof isWholeRoundingEnabled === "function") {
            roundToggle.checked = isWholeRoundingEnabled();
        }
        const fracToggle = document.getElementById(
            "settingFractionalSharesToggle",
        );
        if (fracToggle && typeof isFractionalSharesEnabled === "function") {
            fracToggle.checked = isFractionalSharesEnabled();
        }
        const curSelect = document.getElementById("settingCurrencySelect");
        if (curSelect && typeof getCurrencySymbol === "function") {
            curSelect.value = getCurrencySymbol();
        }
        const dupToggle = document.getElementById(
            "settingAllowDuplicatesToggle",
        );
        if (dupToggle && typeof isAllowDuplicatesEnabled === "function") {
            dupToggle.checked = isAllowDuplicatesEnabled();
        }
        if (typeof updateCurrencySymbols === "function") {
            updateCurrencySymbols();
        }

        const configSlot = document.getElementById("onboardingConfigSlot");
        const rowIds = [
            "configRowComplete",
            "minBuyWell",
            "configRowFractional",
            "configRowRounding",
            "settingRowCurrency",
            "settingRowDuplicates",
        ];
        rowIds.forEach((id) => {
            mountNodeOnce(document.getElementById(id), configSlot, false);
        });
    }

    const bodyEl = document.getElementById("onboardingModalBody");
    if (bodyEl) bodyEl.scrollTop = 0;
}

function setOnboardingStep(step) {
    const numeric = Number(step);
    const clamped = isNaN(numeric) ? 0 : Math.max(0, Math.min(3, numeric));
    onboardingCurrentStep = clamped;
    try {
        if (typeof localStorage !== "undefined") {
            localStorage.setItem(ONBOARDING_STEP_KEY, String(clamped));
        }
    } catch (e) {}
    renderOnboardingStep();
}

function openOnboardingModal(initialStep = 0) {
    onboardingAuthMode = "signin";
    onboardingStep1UploadActive = false;
    if (typeof ModalManager !== "undefined") {
        ModalManager.open("onboardingModalOverlay");
    }
    setOnboardingStep(initialStep);
}

function handleContinueAsGuest() {
    setOnboardingStep(1);
}

function onboardingPrevStep() {
    if (isOnboardingUploadActive()) {
        closeOnboardingUploadView();
        return;
    }
    if (
        onboardingCurrentStep === 1 &&
        typeof currentAccount !== "undefined" &&
        currentAccount &&
        currentAccount.email
    ) {
        return;
    }
    if (onboardingCurrentStep > 0) {
        setOnboardingStep(onboardingCurrentStep - 1);
    }
}

function onboardingNextStep() {
    if (onboardingCurrentStep < 3) {
        setOnboardingStep(onboardingCurrentStep + 1);
    } else {
        completeOnboarding(true);
    }
}

function onOnboardingAuthSuccess(source, decryptedVault) {
    if (
        (source === "signin" || source === "recover") &&
        hasSavedVaultHoldings(decryptedVault)
    ) {
        completeOnboarding(true);
        return;
    }
    setOnboardingStep(1);
}

function canAutoCalculateAfterOnboarding() {
    if (!Array.isArray(holdingsData) || holdingsData.length === 0) {
        return false;
    }
    if (
        typeof checkDuplicateHoldings === "function" &&
        typeof isAllowDuplicatesEnabled === "function" &&
        !isAllowDuplicatesEnabled() &&
        checkDuplicateHoldings()
    ) {
        return false;
    }
    if (
        typeof checkLowestSharePriceCondition === "function" &&
        checkLowestSharePriceCondition().isViolated
    ) {
        return false;
    }

    const isShares =
        typeof isSharesInputMode === "function" ? isSharesInputMode() : true;
    let validCount = 0;
    let totalWeight = 0;
    let totalVal = 0;

    const trimField = (val) =>
        val !== undefined && val !== null ? String(val).trim() : "";

    for (let i = 0; i < holdingsData.length; i++) {
        const h = holdingsData[i];
        if (!h) continue;
        const ticker = (h.t || "").trim();
        const rawW = trimField(h.w);
        const rawV = trimField(h.v);
        const rawP = trimField(h.p);
        const rawQ = trimField(h.q);
        const w = parseFloat(rawW);
        const v = parseFloat(rawV);
        const p = parseFloat(rawP);
        const q = parseFloat(rawQ);

        const isBlank = isShares
            ? ticker === "" &&
              (rawP === "" || isNaN(p)) &&
              (rawQ === "" || isNaN(q)) &&
              (rawW === "" || isNaN(w))
            : ticker === "" &&
              (rawV === "" || isNaN(v)) &&
              (rawW === "" || isNaN(w));
        if (isBlank) continue;

        if (ticker === "" || rawW === "" || isNaN(w) || w < 0) return false;
        if (isShares) {
            if (rawP === "" || isNaN(p) || p < 0) return false;
            if (rawQ === "" || isNaN(q) || q < 0) return false;
            totalVal += p * q;
        } else {
            if (rawV === "" || isNaN(v) || v < 0) return false;
            totalVal += v;
        }
        validCount++;
        totalWeight += w;
    }

    if (validCount === 0 || totalWeight <= 0) return false;
    const roundedWeight = Math.round(totalWeight * 10) / 10;
    if (roundedWeight > 100) return false;

    const compEl = document.getElementById("completeRebalance");
    const isComplete = compEl ? compEl.checked : false;
    const depEl = document.getElementById("deposit");
    const depStr = depEl && depEl.value ? depEl.value.trim() : "";
    const depVal = parseFloat(depStr);
    const minEl = document.getElementById("minBuy");
    const minVal = minEl ? parseFloat(minEl.value) : 0;

    if (isComplete) {
        if (Math.abs(totalWeight - 100) > 0.5) return false;
        if (
            typeof isWithdrawMode === "function" &&
            isWithdrawMode() &&
            !isNaN(depVal) &&
            depVal > totalVal + 0.0001
        ) {
            return false;
        }
        return true;
    }

    if (depStr === "" || isNaN(depVal) || depVal <= 0) return false;
    if (!isNaN(minVal) && minVal > 0 && depVal < minVal) return false;
    if (
        typeof isWithdrawMode === "function" &&
        isWithdrawMode() &&
        depVal > totalVal + 0.0001
    ) {
        return false;
    }
    return true;
}

function completeOnboarding(shouldAutoCalc = true) {
    try {
        if (typeof localStorage !== "undefined") {
            localStorage.setItem(ONBOARDING_DONE_KEY, "true");
            localStorage.removeItem(ONBOARDING_STEP_KEY);
        }
    } catch (e) {}

    unmountOnboardingContent();
    if (typeof ModalManager !== "undefined") {
        ModalManager.close("onboardingModalOverlay");
    }

    if (typeof saveFormData === "function") saveFormData();
    if (typeof updateAccountUI === "function") updateAccountUI();
    if (typeof updateConfigIndicator === "function") updateConfigIndicator();
    if (typeof updateCurrencySymbols === "function") updateCurrencySymbols();
    if (typeof renderRows === "function") renderRows();
    if (typeof updateRefreshQuotesButtonVisibility === "function") {
        updateRefreshQuotesButtonVisibility();
    }
    if (typeof updateMinBuyState === "function") updateMinBuyState();

    if (
        shouldAutoCalc &&
        canAutoCalculateAfterOnboarding() &&
        typeof calculateRebalance === "function"
    ) {
        calculateRebalance(true);
    }
}

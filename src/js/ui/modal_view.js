// =========================================================================
// Unified Modal Lifecycle & Tab Management Subsystem
// =========================================================================
const ModalManager = {
    MODAL_IDS: [
        "infoModalOverlay",
        "accountModalOverlay",
        "configModalOverlay",
        "settingsModalOverlay",
        "csvModalOverlay",
        "onboardingModalOverlay",
    ],

    open(overlayId, onOpen) {
        const overlay = document.getElementById(overlayId);
        if (overlay) {
            overlay.classList.add("active");
            document.body.style.overflow = "hidden";
            if (typeof onOpen === "function") onOpen(overlay);
        }
    },

    close(overlayId, onClose) {
        hideInfoTooltip();
        const overlay = document.getElementById(overlayId);
        if (overlay) {
            overlay.classList.remove("active");
            if (!this.isAnyOpen()) {
                document.body.style.overflow = "";
            }
            if (typeof onClose === "function") onClose(overlay);
        }
    },

    closeAll() {
        hideInfoTooltip();
        if (this.isOpen("infoModalOverlay")) closeInfoModal();
        if (this.isOpen("accountModalOverlay")) closeAccountModal();
        if (this.isOpen("configModalOverlay")) closeConfigModal();
        if (this.isOpen("settingsModalOverlay")) closeSettingsModal();
        if (this.isOpen("csvModalOverlay")) closeCsvModal();
    },

    closeTopmostOnEscape() {
        if (this.isOpen("csvModalOverlay")) {
            closeCsvModal();
            return;
        }
        if (
            typeof isOnboardingUploadActive === "function" &&
            isOnboardingUploadActive()
        ) {
            closeOnboardingUploadView();
            return;
        }
        if (this.isOpen("onboardingModalOverlay")) {
            return;
        }
        this.closeAll();
    },

    isOpen(overlayId) {
        const el = document.getElementById(overlayId);
        return !!(el && el.classList && el.classList.contains("active"));
    },

    isAnyOpen() {
        return this.MODAL_IDS.some((id) => this.isOpen(id));
    },

    handleBackdrop(event, overlayId, closeFn) {
        if (event && event.target && event.target.id === overlayId) {
            closeFn();
        }
    },

    switchTab({ tabs, activeTabId, btnPrefix, panePrefix, onSwitch }) {
        tabs.forEach((t) => {
            const btn = document.getElementById(`${btnPrefix}${t}`);
            const pane = document.getElementById(`${panePrefix}${t}`);
            const isActive = t === activeTabId;
            if (btn) {
                btn.classList.toggle("active", isActive);
                btn.setAttribute("aria-selected", isActive ? "true" : "false");
            }
            if (pane) {
                pane.classList.toggle("active", isActive);
            }
        });
        if (typeof onSwitch === "function") onSwitch(activeTabId);
    },
};

// --- Information Guide Modal ---
function openInfoModal(tabId) {
    ModalManager.open("infoModalOverlay", () => {
        if (tabId) switchInfoTab(tabId);
        if (typeof initBrandConfig === "function") initBrandConfig();
    });
}

function closeInfoModal() {
    ModalManager.close("infoModalOverlay");
}

function handleModalBackdropClick(event) {
    ModalManager.handleBackdrop(event, "infoModalOverlay", closeInfoModal);
}

function switchInfoTab(tabId) {
    ModalManager.switchTab({
        tabs: ["overview", "dynamic", "complete", "thresholds", "disclaimers"],
        activeTabId: tabId,
        btnPrefix: "tab-btn-",
        panePrefix: "tab-pane-",
    });
}

// --- Account & Vault Security Modal ---
let currentAccount = null;

function openAccountModal() {
    ModalManager.open("accountModalOverlay", updateAccountUI);
}

function closeAccountModal() {
    ModalManager.close("accountModalOverlay", () => {
        const signInForm = document.getElementById("signInForm");
        if (signInForm && typeof signInForm.reset === "function")
            signInForm.reset();
        const signUpForm = document.getElementById("signUpForm");
        if (signUpForm && typeof signUpForm.reset === "function")
            signUpForm.reset();
        const recSection = document.getElementById("recoverySection");
        if (recSection) recSection.style.display = "none";
        const recKeyInput = document.getElementById("recoveryKeyInput");
        if (recKeyInput) recKeyInput.value = "";
        const recNewPass = document.getElementById("recoveryNewPassword");
        if (recNewPass) recNewPass.value = "";
        resetCleanSlateForm();
        hideFeedback("signInFeedback");
        hideFeedback("signUpFeedback");
    });
}

function handleAccountBackdropClick(event) {
    ModalManager.handleBackdrop(
        event,
        "accountModalOverlay",
        closeAccountModal,
    );
}

function switchAccountTab(tabId) {
    ModalManager.switchTab({
        tabs: ["status", "signin", "signup"],
        activeTabId: tabId,
        btnPrefix: "tab-btn-acc-",
        panePrefix: "tab-pane-acc-",
    });
    hideFeedback("signInFeedback");
    hideFeedback("signUpFeedback");
}

function showFeedback(elementId, message, isError = true) {
    const el = document.getElementById(elementId);
    if (!el) return;
    el.innerText = message;
    el.style.display = "block";
    el.style.borderRadius = "var(--radius-card)";
    if (isError) {
        el.style.background = "var(--danger-bg)";
        el.style.border = "1px solid var(--danger-border)";
        el.style.color = "var(--danger)";
    } else {
        el.style.background = "var(--accent-badge-bg)";
        el.style.border = "1px solid var(--accent-badge-border)";
        el.style.color = "var(--accent)";
    }
    if (elementId === "cleanSlateFeedback") {
        const si = document.getElementById("signInFeedback");
        if (si) si.innerText = message;
    }
}

function hideFeedback(elementId) {
    const el = document.getElementById(elementId);
    if (el) {
        el.style.display = "none";
        el.innerText = "";
    }
}

function updateAccountUI() {
    const accountBtn = document.getElementById("accountBtn");
    const badge = document.getElementById("accStatusBadge");
    const tierBadge = document.getElementById("accTierBadge");
    const syncBadge = document.getElementById("accSyncBadge");
    const userDisplay = document.getElementById("accUserDisplay");
    const desc = document.getElementById("accStatusDesc");
    const btnSignOut = document.getElementById("btnSignOut");
    const btnGenRecovery = document.getElementById("btnGenRecoveryKey");
    const recBox = document.getElementById("recoveryKeyDisplayBox");
    const tabBar = document.getElementById("accountTabBar");

    if (syncBadge) {
        if (RebalanceSync && RebalanceSync.apiBaseUrl) {
            syncBadge.innerText = "Synced";
            syncBadge.style.color = "var(--accent)";
            syncBadge.style.borderColor = "var(--accent-badge-border)";
        } else {
            syncBadge.innerText = "Not Synced";
            syncBadge.style.color = "";
            syncBadge.style.borderColor = "";
        }
    }

    if (currentAccount && currentAccount.email) {
        if (accountBtn) accountBtn.classList.add("logged-in");
        if (tabBar) tabBar.style.display = "none";
        switchAccountTab("status");
        if (badge) {
            badge.innerText = "Encrypted";
            badge.style.color = "var(--accent)";
            badge.style.borderColor = "var(--accent-badge-border)";
        }
        if (tierBadge) {
            tierBadge.style.display = "inline-flex";
            const tierName = (currentAccount.tier || "free").toUpperCase();
            tierBadge.innerText = `${tierName} PLAN`;
        }
        if (userDisplay) {
            userDisplay.innerText = currentAccount.email;
        }
        if (desc) {
            desc.innerText =
                "Your account is active and protected with client-side" +
                " encryption. Edits will automatically sync across your" +
                " devices.";
        }
        if (btnSignOut) {
            btnSignOut.style.display = "flex";
        }
        if (btnGenRecovery) {
            btnGenRecovery.style.display = "flex";
            const accounts = getStoredAccounts();
            const acc = accounts[currentAccount.email];
            if (acc && acc.recoveryEnvelope) {
                btnGenRecovery.innerText = "Regenerate Emergency Recovery Key";
            } else {
                btnGenRecovery.innerText = "Generate Emergency Recovery Key";
            }
        }
        const rememberRow = document.getElementById("statusRememberMeRow");
        const rememberToggle = document.getElementById(
            "statusRememberMeToggle",
        );
        if (rememberRow && rememberToggle) {
            rememberRow.style.display = "flex";
            const session = getSession();
            rememberToggle.checked = Boolean(
                session &&
                session.rememberMe !== false &&
                typeof localStorage !== "undefined" &&
                localStorage.getItem("rebalance_session"),
            );
        }
    } else {
        if (accountBtn) accountBtn.classList.remove("logged-in");
        if (tabBar) tabBar.style.display = "flex";
        if (badge) {
            badge.innerText = "Stored Locally";
            badge.style.color = "";
            badge.style.borderColor = "";
        }
        if (tierBadge) {
            tierBadge.style.display = "none";
        }
        if (userDisplay) {
            userDisplay.innerText = "Guest Mode (Browser Storage)";
        }
        if (desc) {
            desc.innerText =
                "Your portfolio data is stored locally in your browser." +
                " Create an account or sign in to save and sync your" +
                " portfolio across all your devices securely.";
        }
        if (btnSignOut) {
            btnSignOut.style.display = "none";
        }
        if (btnGenRecovery) {
            btnGenRecovery.style.display = "none";
        }
        if (recBox) {
            recBox.style.display = "none";
        }
        const rememberRow = document.getElementById("statusRememberMeRow");
        if (rememberRow) {
            rememberRow.style.display = "none";
        }
    }
}

function getStoredAccounts() {
    try {
        return JSON.parse(localStorage.getItem("rebalance_accounts") || "{}");
    } catch (e) {
        return {};
    }
}

function setStoredAccounts(accounts) {
    try {
        localStorage.setItem("rebalance_accounts", JSON.stringify(accounts));
    } catch (e) {
        console.error("Failed to store accounts:", e);
    }
}

// --- Floating Info Tooltip Controller ---
let activeInfoTooltipTrigger = null;
let isInfoTooltipPinned = false;
let infoTooltipsInitialized = false;

function findInfoTipBtn(target) {
    if (!target) return null;
    if (typeof target.closest === "function") {
        return target.closest(".info-tip-btn");
    }
    if (target.classList && target.classList.contains("info-tip-btn")) {
        return target;
    }
    return null;
}

function positionInfoTooltip(trigger, pop) {
    pop.style.left = "0px";
    pop.style.top = "0px";

    const rect =
        typeof trigger.getBoundingClientRect === "function"
            ? trigger.getBoundingClientRect()
            : { top: 100, bottom: 120, left: 100, width: 20, height: 20 };
    const tipW = pop.offsetWidth || 220;
    const tipH = pop.offsetHeight || 40;
    const vw =
        (typeof window !== "undefined" && window.innerWidth) || 1024;
    const vh =
        (typeof window !== "undefined" && window.innerHeight) || 768;

    let left = rect.left + rect.width / 2 - tipW / 2;
    left = Math.max(12, Math.min(left, Math.max(12, vw - tipW - 12)));

    let top = rect.top - tipH - 8;
    let placement = "top";
    if (top < 12) {
        top = rect.bottom + 8;
        placement = "bottom";
    }
    if (top + tipH > vh - 12) {
        top = Math.max(12, vh - tipH - 12);
    }

    pop.style.left = Math.round(left) + "px";
    pop.style.top = Math.round(top) + "px";
    pop.setAttribute("data-placement", placement);
}

function showInfoTooltip(trigger, pinned = false) {
    if (!trigger || typeof trigger.getAttribute !== "function") return;
    const rawText = trigger.getAttribute("data-tooltip") || "";
    const text = rawText.replace(/\s+/g, " ").trim();
    if (!text) return;

    const pop = document.getElementById("infoTooltipPopover");
    if (!pop) return;

    if (activeInfoTooltipTrigger && activeInfoTooltipTrigger !== trigger) {
        if (activeInfoTooltipTrigger.classList) {
            activeInfoTooltipTrigger.classList.remove("active");
        }
        if (typeof activeInfoTooltipTrigger.removeAttribute === "function") {
            activeInfoTooltipTrigger.removeAttribute("aria-describedby");
        }
    }

    activeInfoTooltipTrigger = trigger;
    isInfoTooltipPinned = Boolean(pinned);

    pop.textContent = text;
    positionInfoTooltip(trigger, pop);
    if (pop.classList) pop.classList.add("visible");
    pop.setAttribute("aria-hidden", "false");
    if (trigger.classList) trigger.classList.add("active");
    trigger.setAttribute("aria-describedby", "infoTooltipPopover");
}

function hideInfoTooltip() {
    if (activeInfoTooltipTrigger) {
        if (activeInfoTooltipTrigger.classList) {
            activeInfoTooltipTrigger.classList.remove("active");
        }
        if (typeof activeInfoTooltipTrigger.removeAttribute === "function") {
            activeInfoTooltipTrigger.removeAttribute("aria-describedby");
        }
    }
    activeInfoTooltipTrigger = null;
    isInfoTooltipPinned = false;

    const pop = document.getElementById("infoTooltipPopover");
    if (pop) {
        if (pop.classList) pop.classList.remove("visible");
        pop.setAttribute("aria-hidden", "true");
    }
}

function initInfoTooltips() {
    if (infoTooltipsInitialized) return;
    infoTooltipsInitialized = true;

    if (
        typeof document !== "undefined" &&
        typeof document.addEventListener === "function"
    ) {
        document.addEventListener("mouseover", (e) => {
            const btn = findInfoTipBtn(e.target);
            if (btn && activeInfoTooltipTrigger !== btn) {
                showInfoTooltip(btn, false);
            }
        });

        document.addEventListener("mouseout", (e) => {
            if (activeInfoTooltipTrigger && !isInfoTooltipPinned) {
                const rel = findInfoTipBtn(e.relatedTarget);
                if (rel !== activeInfoTooltipTrigger) {
                    hideInfoTooltip();
                }
            }
        });

        document.addEventListener("focusin", (e) => {
            const btn = findInfoTipBtn(e.target);
            if (btn) {
                const keepPin =
                    activeInfoTooltipTrigger === btn && isInfoTooltipPinned;
                showInfoTooltip(btn, keepPin);
            }
        });

        document.addEventListener("focusout", (e) => {
            if (
                activeInfoTooltipTrigger &&
                !isInfoTooltipPinned &&
                findInfoTipBtn(e.target) === activeInfoTooltipTrigger
            ) {
                hideInfoTooltip();
            }
        });

        document.addEventListener("click", (e) => {
            const btn = findInfoTipBtn(e.target);
            if (btn) {
                if (typeof e.preventDefault === "function") {
                    e.preventDefault();
                }
                if (typeof e.stopPropagation === "function") {
                    e.stopPropagation();
                }
                if (activeInfoTooltipTrigger === btn && isInfoTooltipPinned) {
                    hideInfoTooltip();
                } else {
                    showInfoTooltip(btn, true);
                }
            } else if (activeInfoTooltipTrigger) {
                hideInfoTooltip();
            }
        });

        document.addEventListener("keydown", (e) => {
            if (
                (e.key === "Escape" || e.keyCode === 27) &&
                activeInfoTooltipTrigger
            ) {
                hideInfoTooltip();
            }
        });
    }

    if (
        typeof window !== "undefined" &&
        typeof window.addEventListener === "function"
    ) {
        window.addEventListener("scroll", hideInfoTooltip, true);
        window.addEventListener("resize", hideInfoTooltip);
    }
}

initInfoTooltips();

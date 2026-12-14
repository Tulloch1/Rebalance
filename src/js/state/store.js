function updateConfigIndicator() {
    if (typeof isOnboardingOpen === "function" && isOnboardingOpen()) return;
    const btn = document.getElementById("configBtn");
    if (!btn || !btn.classList) return;
    const compEl = document.getElementById("completeRebalance");
    const minEl = document.getElementById("minBuy");
    const minVal = minEl ? parseFloat(minEl.value) : 0;
    const isActive =
        Boolean(compEl && compEl.checked) ||
        (!isNaN(minVal) && minVal > 0) ||
        !isSharesInputMode() ||
        !isFractionalSharesEnabled() ||
        isWholeRoundingEnabled();
    btn.classList.toggle("has-active", isActive);
}

function openConfigModal() {
    ModalManager.open("configModalOverlay", () => {
        const bodyEl = document.querySelector(
            "#configModalOverlay .info-modal-body",
        );
        if (bodyEl) bodyEl.scrollTop = 0;

        const roundToggle = document.getElementById("settingRoundingToggle");
        if (roundToggle) {
            roundToggle.checked = isWholeRoundingEnabled();
        }

        const inputModeToggle = document.getElementById(
            "settingInputModeToggle",
        );
        if (inputModeToggle) {
            inputModeToggle.checked = isSharesInputMode();
        }

        const fracToggle = document.getElementById(
            "settingFractionalSharesToggle",
        );
        if (fracToggle) {
            fracToggle.checked = isFractionalSharesEnabled();
        }

        if (typeof updateCurrencySymbols === "function") {
            updateCurrencySymbols();
        }
        updateConfigIndicator();
    });
}

function closeConfigModal() {
    ModalManager.close("configModalOverlay", updateConfigIndicator);
}

function handleConfigBackdropClick(event) {
    ModalManager.handleBackdrop(
        event,
        "configModalOverlay",
        closeConfigModal,
    );
}

function openSettingsModal() {
    ModalManager.open("settingsModalOverlay", () => {
        const bodyEl = document.querySelector(
            "#settingsModalOverlay .info-modal-body",
        );
        if (bodyEl) bodyEl.scrollTop = 0;

        const themeToggle = document.getElementById("settingThemeToggle");
        if (themeToggle) {
            const currentTheme =
                (document.documentElement &&
                typeof document.documentElement.getAttribute === "function"
                    ? document.documentElement.getAttribute("data-theme")
                    : null) || "light";
            themeToggle.checked = currentTheme === "dark";
        }

        const curSelect = document.getElementById("settingCurrencySelect");
        if (curSelect) {
            curSelect.value = getCurrencySymbol();
        }

        const mktSelect = document.getElementById("settingDefaultMarketSelect");
        if (mktSelect && typeof getDefaultMarket === "function") {
            mktSelect.value = getDefaultMarket();
        }

        const dupToggle = document.getElementById(
            "settingAllowDuplicatesToggle",
        );
        if (dupToggle) {
            dupToggle.checked = isAllowDuplicatesEnabled();
        }

        const syncInput = document.getElementById("settingSyncUrl");
        if (syncInput) {
            syncInput.value = RebalanceSync.apiBaseUrl || "";
        }

        const autoSyncToggle = document.getElementById("settingAutoSyncToggle");
        if (autoSyncToggle) {
            autoSyncToggle.checked =
                typeof localStorage !== "undefined" &&
                localStorage.getItem("rebalance_auto_sync") !== "false";
        }

        const lastSync =
            (typeof localStorage !== "undefined" &&
                localStorage.getItem("rebalance_last_sync")) ||
            null;
        const lastSyncEl = document.getElementById("settingLastSyncLabel");
        if (lastSyncEl) {
            lastSyncEl.innerText = lastSync
                ? `Last Synced: Today at ${lastSync}`
                : "Last Synced: Never";
        }

        hideFeedback("settingSyncFeedback");
        pingSyncServer();
        initBrandConfig();
    });
}

function closeSettingsModal() {
    ModalManager.close("settingsModalOverlay", () =>
        hideFeedback("settingSyncFeedback"),
    );
}

function handleSettingsBackdropClick(event) {
    ModalManager.handleBackdrop(
        event,
        "settingsModalOverlay",
        closeSettingsModal,
    );
}

function switchSettingsTab(tabId) {
    ModalManager.switchTab({
        tabs: ["pref", "sync"],
        activeTabId: tabId,
        btnPrefix: "tab-btn-set-",
        panePrefix: "tab-pane-set-",
        onSwitch: () => {
            hideFeedback("settingSyncFeedback");
            const bodyEl = document.querySelector(
                "#settingsModalOverlay .info-modal-body",
            );
            if (bodyEl) bodyEl.scrollTop = 0;
        },
    });
}

function onSyncUrlInput() {
    const btn = document.getElementById("btnSaveSyncUrl");
    if (btn) btn.innerText = "Save";
}

function saveSyncEndpoint() {
    const input = document.getElementById("settingSyncUrl");
    const val = input ? input.value.trim() : "";
    RebalanceSync.setApiBaseUrl(val);
    const btn = document.getElementById("btnSaveSyncUrl");
    if (btn) btn.innerText = "Saved ✓";
    showFeedback(
        "settingSyncFeedback",
        `Backend API endpoint saved to: ${val || "(Offline / Local Storage)"}`,
        false,
    );
    pingSyncServer();
}

async function pingSyncServer() {
    const badge = document.getElementById("settingSyncBadge");
    const sub = document.getElementById("settingSyncStatusSub");
    const input = document.getElementById("settingSyncUrl");
    const activeUrl =
        (input && input.value.trim()) || RebalanceSync.apiBaseUrl || "";

    if (!activeUrl) {
        if (badge) {
            badge.className = "sync-status-badge offline";
            badge.innerText = "Offline";
        }
        if (sub) {
            sub.innerText = "Local storage only (Edge sync is optional)";
        }
        return;
    }

    if (badge) {
        badge.className = "sync-status-badge offline";
        badge.innerText = "Testing...";
    }
    const startTime = Date.now();
    let health;
    try {
        const cleanUrl = activeUrl.replace(/\/+$/, "");
        const res = await fetch(`${cleanUrl}/api/health`, { method: "GET" });
        if (res.ok) {
            const data = await res.json();
            health = { online: true, d1: data.d1, timestamp: data.timestamp };
        } else {
            health = {
                online: false,
                reason: "server_error",
                status: res.status,
            };
        }
    } catch (err) {
        health = {
            online: false,
            reason: "network_unreachable",
            error: err.message,
        };
    }
    const latency = Date.now() - startTime;

    if (health.online) {
        if (badge) {
            badge.className = "sync-status-badge connected";
            badge.innerText = "Connected";
        }
        if (sub) {
            sub.innerHTML =
                `Connected to cloud edge (${latency}ms) &bull; ` +
                `Database: ` +
                `<strong style="color: var(--accent);">Active</strong>`;
        }
    } else {
        if (badge) {
            badge.className = "sync-status-badge offline";
            badge.innerText = "Offline";
        }
        if (sub) {
            sub.innerText =
                health.reason === "offline_mode"
                    ? "Local browser storage only (Offline mode)"
                    : "Cloud edge unreachable (Using local storage)";
        }
    }
}

function onSettingAutoSyncToggle(checked) {
    try {
        localStorage.setItem("rebalance_auto_sync", checked ? "true" : "false");
    } catch (e) {}
    showFeedback(
        "settingSyncFeedback",
        `Auto-Sync ${checked ? "enabled" : "disabled"}.`,
        false,
    );
}

async function handleManualSyncNow() {
    const btn = document.getElementById("btnSettingSyncNow");
    const textSpan = document.getElementById("btnSettingSyncNowText");
    const origText = textSpan
        ? textSpan.innerText
        : btn
          ? btn.innerText
          : "Sync Now";
    if (btn) {
        btn.disabled = true;
        if (textSpan) textSpan.innerText = "Syncing...";
        else btn.innerText = "Syncing...";
    }

    try {
        if (!currentAccount || !currentAccount.email) {
            showFeedback(
                "settingSyncFeedback",
                "Guest Mode: Portfolio is securely saved locally. Sign in" +
                    " under Account & Security to enable cross-device " +
                    "cloud sync.",
                false,
            );
            if (btn) {
                btn.disabled = false;
                if (textSpan) textSpan.innerText = origText;
                else btn.innerText = origText;
            }
            return;
        }

        const payload = getCurrentPortfolioState();
        const vault = await RebalanceCrypto.encryptPortfolio(
            payload,
            currentAccount.keys.encryptionKey,
        );
        const syncResult = await RebalanceSync.syncVault(
            currentAccount.email,
            vault,
        );

        const now = new Date();
        const timeStr = now.toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
        });
        try {
            localStorage.setItem("rebalance_last_sync", timeStr);
        } catch (e) {}
        const lastSyncEl = document.getElementById("settingLastSyncLabel");
        if (lastSyncEl)
            lastSyncEl.innerText = `Last Synced: Today at ${timeStr}`;

        if (syncResult && syncResult._cloudSynced) {
            showFeedback(
                "settingSyncFeedback",
                "Portfolio successfully synchronized with the cloud!",
                false,
            );
        } else if (RebalanceSync.apiBaseUrl) {
            showFeedback(
                "settingSyncFeedback",
                "Saved locally on this device. Cloud sync unreachable.",
                true,
            );
        } else {
            showFeedback(
                "settingSyncFeedback",
                "Portfolio saved to local storage mirror.",
                false,
            );
        }
    } catch (err) {
        console.error("Manual sync failed:", err);
        showFeedback(
            "settingSyncFeedback",
            "Sync failed: " + err.message,
            true,
        );
    } finally {
        if (btn) {
            btn.disabled = false;
            if (textSpan) textSpan.innerText = origText;
            else btn.innerText = origText;
        }
    }
}

function handleResetToExample() {
    if (
        typeof confirm === "function" &&
        !confirm(
            "Reset portfolio to example assets? This will overwrite your" +
                " current holdings.",
        )
    ) {
        return;
    }
    currentSortField = "none";
    currentSortDirection = "desc";
    holdingsData = [
        { t: "VOO", p: "500", q: "10", v: "5000", w: "50", _originalIndex: 0 },
        { t: "VXUS", p: "60", q: "50", v: "3000", w: "30", _originalIndex: 1 },
        { t: "BND", p: "80", q: "25", v: "2000", w: "20", _originalIndex: 2 },
    ];
    capitalMode = "deposit";
    if (typeof updateCapitalModeUI === "function") {
        updateCapitalModeUI();
    }
    if (document.getElementById("deposit")) {
        document.getElementById("deposit").value = "1000";
    }
    if (document.getElementById("minBuy")) {
        document.getElementById("minBuy").value = "0";
    }
    if (document.getElementById("completeRebalance")) {
        document.getElementById("completeRebalance").checked = false;
    }
    onToggleCompleteRebalance();
    saveFormData();
    renderRows();
    closeSettingsModal();
    if (typeof calculateRebalance === "function") {
        calculateRebalance();
    }
}

function handleClearAllHoldings() {
    if (
        typeof confirm === "function" &&
        !confirm(
            "Are you sure you want to clear all holdings? This will delete" +
                " all rows from your portfolio.",
        )
    ) {
        return;
    }
    resetPage();
    closeSettingsModal();
}

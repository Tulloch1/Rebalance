function renderRows() {
    renderTableHeaders();
    const container = document.getElementById("portfolioContainer");
    if (!container) return;
    container.innerHTML = "";
    const isShares = isSharesInputMode();

    if (isShares) {
        container.classList.add("mode-shares");
    } else {
        container.classList.remove("mode-shares");
    }

    holdingsData.forEach((holding, index) => {
        const rowNum = index + 1;
        const row = document.createElement("div");
        const isDup = isHoldingDuplicate(index);
        let baseClass = isShares
            ? "holding-row mode-shares"
            : "holding-row";
        if (isDup) baseClass += " row-duplicate";
        row.className = baseClass;
        row.id = `row_${rowNum}`;

        const holdT = holding.t || "";
        const holdP = holding.p !== undefined && holding.p !== null
            ? holding.p : "";
        const holdQ = holding.q !== undefined && holding.q !== null
            ? holding.q : "";
        const holdV = holding.v !== undefined && holding.v !== null
            ? holding.v : "";
        const holdW = holding.w !== undefined && holding.w !== null
            ? holding.w : "";
        const curSym = getCurrencySymbol();
        const holdColor = getHoldingColor(index);
        const indexDotHtml =
            `<span class="holding-color-dot" ` +
            `style="background: ${holdColor};"></span>`;

        if (isShares) {
            row.innerHTML = `
                        <div class="row-index">
                            ${indexDotHtml}${rowNum}
                        </div>
                        <div class="input-group">
                            <input type="text"
                                class="clean-input input-ticker"
                                id="ticker_${rowNum}"
                                placeholder="e.g. AAPL"
                                value="${holdT}"
                                autocomplete="off"
                                spellcheck="false"
                                autocorrect="off"
                                oninput="updateHolding(${index}, 't',
                                    this.value)"
                                onblur="handleTickerBlur(${index})">
                        </div>
                        <div class="input-group">
                            <span class="input-prefix">${curSym}</span>
                            <input type="number" step="any" min="0"
                                class="clean-input input-price"
                                id="price_${rowNum}"
                                placeholder="0.00"
                                value="${holdP}"
                                autocomplete="off"
                                oninput="updateHolding(${index}, 'p',
                                    this.value)">
                        </div>
                        <div class="input-group">
                            <input type="number" step="any" min="0"
                                class="clean-input input-qty"
                                id="qty_${rowNum}"
                                placeholder="0"
                                value="${holdQ}"
                                autocomplete="off"
                                oninput="updateHolding(${index}, 'q',
                                    this.value)">
                        </div>
                        <div class="input-group">
                            <input type="number" step="any" min="0" max="100"
                                class="clean-input input-weight"
                                id="weight_${rowNum}"
                                placeholder="0"
                                value="${holdW}"
                                autocomplete="off"
                                oninput="updateHolding(${index}, 'w',
                                    this.value)">
                            <span class="input-suffix">%</span>
                        </div>
                        <button class="btn-remove" title="Remove row"
                            onclick="removeHolding(${index})">
                            <svg viewBox="0 0 24 24" fill="none"
                                stroke="currentColor" stroke-width="2"
                                stroke-linecap="round" stroke-linejoin="round">
                                <line x1="18" y1="6" x2="6" y2="18"></line>
                                <line x1="6" y1="6" x2="18" y2="18"></line>
                            </svg>
                        </button>
                    `;
        } else {
            row.innerHTML = `
                        <div class="row-index">
                            ${indexDotHtml}${rowNum}
                        </div>
                        <div class="input-group">
                            <input type="text"
                                class="clean-input input-ticker"
                                id="ticker_${rowNum}"
                                placeholder="e.g. AAPL"
                                value="${holdT}"
                                autocomplete="off"
                                spellcheck="false"
                                autocorrect="off"
                                oninput="updateHolding(${index}, 't',
                                    this.value)">
                        </div>
                        <div class="input-group">
                            <span class="input-prefix">${curSym}</span>
                            <input type="number" step="any" min="0"
                                class="clean-input input-value"
                                id="value_${rowNum}"
                                placeholder="0.00"
                                value="${holdV}"
                                autocomplete="off"
                                oninput="updateHolding(${index}, 'v',
                                    this.value)">
                        </div>
                        <div class="input-group">
                            <input type="number" step="any" min="0" max="100"
                                class="clean-input input-weight"
                                id="weight_${rowNum}"
                                placeholder="0"
                                value="${holdW}"
                                autocomplete="off"
                                oninput="updateHolding(${index}, 'w',
                                    this.value)">
                            <span class="input-suffix">%</span>
                        </div>
                        <button class="btn-remove" title="Remove row"
                            onclick="removeHolding(${index})">
                            <svg viewBox="0 0 24 24" fill="none"
                                stroke="currentColor" stroke-width="2"
                                stroke-linecap="round" stroke-linejoin="round">
                                <line x1="18" y1="6" x2="6" y2="18"></line>
                                <line x1="6" y1="6" x2="18" y2="18"></line>
                            </svg>
                        </button>
                    `;
        }
        container.appendChild(row);
    });

    updateWeightSummary();
    renderDonutCharts();
    checkDuplicateHoldings();
    updateRefreshQuotesButtonVisibility();
}

function updateHolding(index, field, value) {
    if (!holdingsData[index]) return;
    holdingsData[index][field] = value;
    if (isSharesInputMode()) {
        const rawP =
            holdingsData[index].p !== undefined &&
            holdingsData[index].p !== null
                ? String(holdingsData[index].p).trim()
                : "";
        const rawQ =
            holdingsData[index].q !== undefined &&
            holdingsData[index].q !== null
                ? String(holdingsData[index].q).trim()
                : "";
        const p = parseFloat(rawP);
        const q = parseFloat(rawQ);
        if (rawP !== "" && rawQ !== "" && !isNaN(p) && !isNaN(q)) {
            const calculatedVal = p * q;
            holdingsData[index].v = String(
                Math.round(calculatedVal * 10000) / 10000,
            );
        } else if (rawP === "" || rawQ === "") {
            holdingsData[index].v = "";
        }
    }
    saveFormData();
    updateWeightSummary();
    clearError();
    setCalcButtonUpToDate(false);
    checkDuplicateHoldings();
    scheduleReactiveCalculation();
}

function addHolding(
    ticker = "",
    value = "",
    weight = "",
    price = "",
    quantity = "",
) {
    let prevTop = null;
    const addBtn = typeof document !== "undefined"
        ? (document.getElementById("btnAddAsset") ||
           document.querySelector(".btn-add"))
        : null;
    if (addBtn && typeof addBtn.getBoundingClientRect === "function") {
        prevTop = addBtn.getBoundingClientRect().top;
    }

    ensureHoldingsOriginalIndices();
    const nextIdx =
        holdingsData.length > 0
            ? Math.max(...holdingsData.map((h) => h._originalIndex ?? 0)) + 1
            : 0;
    holdingsData.push({
        t: ticker,
        v: value,
        p: price,
        q: quantity,
        w: weight,
        _originalIndex: nextIdx,
    });
    if (currentSortField !== "none") {
        applyHoldingsSort();
    }
    renderRows();
    saveFormData();
    clearError();
    setCalcButtonUpToDate(false);

    if (
        prevTop !== null &&
        addBtn &&
        typeof addBtn.getBoundingClientRect === "function"
    ) {
        const newTop = addBtn.getBoundingClientRect().top;
        const delta = newTop - prevTop;
        if (delta > 0) {
            const inStep1 =
                typeof isOnboardingStepActive === "function" &&
                isOnboardingStepActive(1);
            const modalBody = inStep1 && typeof document !== "undefined"
                ? document.getElementById("onboardingModalBody")
                : null;
            if (modalBody && typeof modalBody.scrollTop === "number") {
                modalBody.scrollTop += delta;
            } else if (
                typeof window !== "undefined" &&
                typeof window.scrollBy === "function"
            ) {
                try {
                    window.scrollBy({ top: delta, behavior: "instant" });
                } catch (e) {
                    window.scrollBy(0, delta);
                }
            } else if (
                typeof document !== "undefined" &&
                document.documentElement
            ) {
                document.documentElement.scrollTop += delta;
            }
        }
    }
}

function removeHolding(index) {
    if (holdingsData.length <= 1) {
        holdingsData[0] = {
            t: "",
            v: "",
            p: "",
            q: "",
            w: "",
            _originalIndex: 0,
        };
    } else {
        holdingsData.splice(index, 1);
    }
    renderRows();
    saveFormData();
    clearError();
    setCalcButtonUpToDate(false);
    scheduleReactiveCalculation();
}

function updateWeightSummary() {
    let totalWeight = 0;
    let count = 0;

    holdingsData.forEach((h) => {
        const w = parseFloat(h.w);
        if (!isNaN(w)) {
            totalWeight += w;
            count++;
        }
    });

    const rounded = Math.round(totalWeight * 10) / 10;
    const meterFill = document.getElementById("meterFill");
    const meterLabel = document.getElementById("meterLabel");

    meterFill.style.width = `${Math.min(rounded, 100)}%`;

    if (rounded === 100) {
        meterFill.className = "weight-meter-bar-fill";
        meterLabel.innerHTML =
            `Target Sum: <span style="color: var(--accent);">100% ✓</span>`;
    } else if (rounded > 100) {
        meterFill.className = "weight-meter-bar-fill danger";
        meterLabel.innerHTML =
            `Target Sum: <span style="color: var(--danger);">${rounded}%` +
            `</span> / 100%`;
    } else {
        meterFill.className = "weight-meter-bar-fill warning";
        meterLabel.innerHTML =
            `Target Sum: <span style="color: var(--warning);">${rounded}%` +
            `</span> / 100%`;
    }
    renderDonutCharts();
}

let cachedLowestSharePrice = null;

function getLowestSharePrice() {
    if (typeof holdingsData === "undefined" || !Array.isArray(holdingsData)) {
        return null;
    }
    let minPrice = Infinity;
    for (let i = 0; i < holdingsData.length; i++) {
        const h = holdingsData[i];
        if (!h) continue;
        const rawP =
            h.p !== undefined && h.p !== null ? String(h.p).trim() : "";
        if (rawP === "") continue;
        const p = parseFloat(rawP);
        if (!isNaN(p) && p > 0) {
            if (p < minPrice) minPrice = p;
        }
    }
    return minPrice === Infinity ? null : minPrice;
}

function updateLowestSharePriceCache() {
    cachedLowestSharePrice = getLowestSharePrice();
    return cachedLowestSharePrice;
}

const LOWEST_PRICE_ERR_MSG =
    "Transaction amount less than lowest share price, " +
    "no transactions could be completed.";

function checkLowestSharePriceCondition() {
    updateLowestSharePriceCache();
    const isShares = isSharesInputMode();
    const isFractional = isFractionalSharesEnabled();
    const isComplete = document.getElementById("completeRebalance")
        ? document.getElementById("completeRebalance").checked
        : false;
    const depositInput = document.getElementById("deposit")
        ? document.getElementById("deposit").value.trim()
        : "";
    const depositVal = parseFloat(depositInput);
    const hasDeposit =
        depositInput !== "" && !isNaN(depositVal) && depositVal !== 0;

    const isViolated =
        isShares &&
        !isFractional &&
        !isComplete &&
        hasDeposit &&
        cachedLowestSharePrice !== null &&
        Math.abs(depositVal) < cachedLowestSharePrice;

    return {
        isViolated: isViolated,
        lowestPrice: cachedLowestSharePrice,
        depositVal: depositVal,
    };
}

function preventNegativeInput(e) {
    if (
        e &&
        (e.key === "-" ||
            e.key === "Minus" ||
            e.keyCode === 189 ||
            e.keyCode === 109)
    ) {
        if (typeof e.preventDefault === "function") {
            e.preventDefault();
        }
    }
}

function getCapitalMode() {
    return typeof capitalMode !== "undefined" && capitalMode === "withdraw"
        ? "withdraw"
        : "deposit";
}

function isWithdrawMode() {
    return getCapitalMode() === "withdraw";
}

function updateCapitalModeUI() {
    const isWithdraw = isWithdrawMode();
    const depBtn = document.getElementById("btnModeDeposit");
    const witBtn = document.getElementById("btnModeWithdraw");
    if (depBtn) {
        if (depBtn.classList) depBtn.classList.toggle("active", !isWithdraw);
        if (typeof depBtn.setAttribute === "function") {
            depBtn.setAttribute("aria-pressed", isWithdraw ? "false" : "true");
        }
    }
    if (witBtn) {
        if (witBtn.classList) witBtn.classList.toggle("active", isWithdraw);
        if (typeof witBtn.setAttribute === "function") {
            witBtn.setAttribute("aria-pressed", isWithdraw ? "true" : "false");
        }
    }
}

function sanitizeDepositInput() {
    const depEl = document.getElementById("deposit");
    if (depEl && typeof depEl.value === "string") {
        if (depEl.value.includes("-")) {
            depEl.value = depEl.value.replace(/-/g, "");
        }
        const val = parseFloat(depEl.value);
        if (!isNaN(val) && val < 0) {
            depEl.value = String(Math.abs(val));
        }
    }
}

function getSignedCapitalAmount(rawVal) {
    if (isNaN(rawVal) || rawVal === 0) return 0;
    const mag = Math.abs(rawVal);
    return isWithdrawMode() ? -mag : mag;
}

function setCapitalMode(mode) {
    const next = mode === "withdraw" ? "withdraw" : "deposit";
    if (getCapitalMode() === next) {
        updateCapitalModeUI();
        return;
    }
    capitalMode = next;
    updateCapitalModeUI();
    clearError();
    setCalcButtonUpToDate(false);
    saveFormData();
    scheduleReactiveCalculation();
    renderDonutCharts();
}

function onMinBuyInput() {
    const minBuyEl = document.getElementById("minBuy");
    if (minBuyEl && typeof minBuyEl.value === "string") {
        if (minBuyEl.value.includes("-")) {
            minBuyEl.value = minBuyEl.value.replace(/-/g, "");
        }
        const val = parseFloat(minBuyEl.value);
        if (!isNaN(val) && val < 0) {
            minBuyEl.value = "0";
        }
    }
    clearError();
    setCalcButtonUpToDate(false);
    scheduleReactiveCalculation();
}

function updateMinBuyState() {
    const isComplete = document.getElementById("completeRebalance")
        ? document.getElementById("completeRebalance").checked
        : false;
    sanitizeDepositInput();
    const depositInput = document.getElementById("deposit")
        ? document.getElementById("deposit").value.trim()
        : "";
    const depositVal = parseFloat(depositInput);
    const isWithdrawal = isWithdrawMode();

    const minBuyWell = document.getElementById("minBuyWell");
    const minBuyEl = document.getElementById("minBuy");
    if (minBuyEl && typeof minBuyEl.value === "string") {
        if (minBuyEl.value.includes("-")) {
            minBuyEl.value = minBuyEl.value.replace(/-/g, "");
        }
        const val = parseFloat(minBuyEl.value);
        if (!isNaN(val) && val < 0) {
            minBuyEl.value = "0";
        }
    }
    if (typeof isOnboardingOpen === "function" && isOnboardingOpen()) return;
    const minBuyInput = minBuyEl ? minBuyEl.value.trim() : "";
    const minBuyVal = parseFloat(minBuyInput);
    const depositEl = document.getElementById("deposit");
    const btnCalc = document.getElementById("btnCalc");
    const calcNotice = document.getElementById("calcNotice");

    if (minBuyWell) minBuyWell.classList.remove("disabled");
    if (depositEl) depositEl.placeholder = "0.00";

    const errEl = document.getElementById("errorMessage");
    const isShowingLowestPriceErr =
        errEl &&
        errEl.innerText &&
        errEl.innerText.includes(
            "Transaction amount less than lowest share price",
        );

    const lowestState = checkLowestSharePriceCondition();

    if (lowestState.isViolated) {
        showError(LOWEST_PRICE_ERR_MSG);
        if (calcNotice) calcNotice.style.display = "none";
        return;
    } else if (isShowingLowestPriceErr) {
        if (errEl) {
            errEl.innerHTML = "";
            errEl.style.display = "none";
        }
    }

    const hasError =
        errEl &&
        errEl.style.display !== "none" &&
        ((errEl.innerText && errEl.innerText.trim() !== "") ||
            (errEl.innerHTML && errEl.innerHTML.trim() !== ""));

    // Calculate Allocation button validation:
    const absDeposit = !isNaN(depositVal) ? Math.abs(depositVal) : NaN;
    const isDepositEmptyOrZero =
        !isComplete && (isNaN(depositVal) || depositVal <= 0);
    const isDepositLessThanMinBuy =
        !isComplete &&
        !isNaN(minBuyVal) &&
        minBuyVal > 0 &&
        (isNaN(absDeposit) || absDeposit < minBuyVal);

    if (btnCalc) {
        if (hasError) {
            btnCalc.classList.add("disabled");
            btnCalc.disabled = true;
            if (calcNotice) calcNotice.style.display = "none";
            setCalcButtonUpToDate(false);
        } else if (isDepositEmptyOrZero) {
            btnCalc.classList.add("disabled");
            btnCalc.disabled = true;
            if (calcNotice) {
                calcNotice.innerText =
                    "Please enter a deposit/withdrawal amount";
                calcNotice.style.display = "block";
            }
            setCalcButtonUpToDate(false);
        } else if (isDepositLessThanMinBuy) {
            btnCalc.classList.add("disabled");
            btnCalc.disabled = true;
            if (calcNotice) {
                calcNotice.innerText = isWithdrawal
                    ? "Minimum transaction exceeds withdrawal"
                    : "Minimum transaction exceeds deposit";
                calcNotice.style.display = "block";
            }
            setCalcButtonUpToDate(false);
        } else {
            btnCalc.classList.remove("disabled");
            btnCalc.disabled = false;
            if (calcNotice) calcNotice.style.display = "none";
        }
    }
    if (typeof updateConfigIndicator === "function") {
        updateConfigIndicator();
    }
}

function onToggleCompleteRebalance() {
    clearError();
    setCalcButtonUpToDate(false);
    saveFormData();
    scheduleReactiveCalculation();
    renderDonutCharts();
}

function onDepositInput() {
    sanitizeDepositInput();
    clearError();
    setCalcButtonUpToDate(false);
    scheduleReactiveCalculation();
    renderDonutCharts();
}

function saveFormData() {
    const payload = serializePortfolioState();
    localStorage.setItem("rebalancer_state", JSON.stringify(payload));

    // Auto-sync encrypted vault if user is logged in
    if (
        currentAccount &&
        currentAccount.keys &&
        currentAccount.keys.encryptionKey
    ) {
        const syncEmail = currentAccount.email;
        RebalanceCrypto.encryptPortfolio(
            payload,
            currentAccount.keys.encryptionKey,
        )
            .then((vault) => {
                if (currentAccount && currentAccount.email === syncEmail) {
                    RebalanceSync.syncVault(syncEmail, vault);
                }
            })
            .catch((err) => {
                console.error("Vault auto-sync error:", err);
            });
    }
}

function loadFormData() {
    const saved = localStorage.getItem("rebalancer_state");
    if (saved) {
        try {
            deserializePortfolioState(JSON.parse(saved));
        } catch (e) {
            capitalMode = "deposit";
            updateCapitalModeUI();
            initDefaultHoldings();
            clearError();
            setCalcButtonUpToDate(false);
            renderRows();
        }
    } else {
        capitalMode = "deposit";
        updateCapitalModeUI();
        initDefaultHoldings();
        clearError();
        setCalcButtonUpToDate(false);
        renderRows();
    }
    updateAccountUI();
}

function initDefaultHoldings() {
    holdingsData = [{ t: "", v: "", p: "", q: "", w: "", _originalIndex: 0 }];
}

function resetPage() {
    currentSortField = "none";
    currentSortDirection = "desc";
    capitalMode = "deposit";
    updateCapitalModeUI();
    document.getElementById("deposit").value = "";
    document.getElementById("minBuy").value = "0";
    if (document.getElementById("completeRebalance")) {
        document.getElementById("completeRebalance").checked = false;
    }
    onToggleCompleteRebalance();
    document.getElementById("resultsSection").style.display = "none";
    const resPh = document.getElementById("resultsPlaceholder");
    if (resPh) resPh.style.display = "";
    document.getElementById("errorMessage").style.display = "none";
    const normNotice = document.getElementById("normNotice");
    if (normNotice) normNotice.style.display = "none";
    localStorage.removeItem("rebalancer_state");
    lastComputedRebalanceResult = null;
    ignoredDuplicateTickers.clear();
    currentDuplicateList = [];
    currentDuplicateInfo = null;
    clearDuplicateHighlight();
    hideDuplicateNotice();
    hideQuoteStatusNotice();
    initDefaultHoldings();
    renderRows();
    setCalcButtonUpToDate(false);
}

function showError(msg) {
    setCalcButtonUpToDate(false);
    const errEl = document.getElementById("errorMessage");
    if (errEl) {
        if (Array.isArray(msg)) {
            errEl.innerHTML = msg.map((m) => `<div>${m}</div>`).join("");
        } else {
            errEl.innerText = msg;
        }
        errEl.style.display = "flex";
    }
    const resSec = document.getElementById("resultsSection");
    if (resSec) {
        resSec.style.display = "none";
    }
    const btnCalc = document.getElementById("btnCalc");
    if (btnCalc) {
        btnCalc.classList.add("disabled");
        btnCalc.disabled = true;
    }
}

function clearError() {
    const errEl = document.getElementById("errorMessage");
    const isShowingLowestPriceErr =
        errEl &&
        errEl.innerText &&
        errEl.innerText.includes(
            "Transaction amount less than lowest share price",
        );
    if (errEl && !isShowingLowestPriceErr) {
        errEl.innerHTML = "";
        errEl.style.display = "none";
    }
    updateMinBuyState();
}

function toggleTerminal() {
    const content = document.getElementById("terminalContent");
    const icon = document.getElementById("toggleIcon");
    if (content.style.display === "block") {
        content.style.display = "none";
        icon.innerText = "▼ View";
    } else {
        content.style.display = "block";
        icon.innerText = "▲ Hide";
    }
}

function copyOutput() {
    const text = document.getElementById("outputArea").innerText;
    navigator.clipboard.writeText(text).then(() => {
        const btn = document.getElementById("btnCopyRaw");
        const prev = btn.innerText;
        btn.innerText = "Copied!";
        setTimeout(() => {
            btn.innerText = prev;
        }, 1500);
    });
}

function copyFeedbackEmail(e) {
    if (e) e.preventDefault();
    const config = getAppConfig();
    const email =
        config.brand && config.brand.feedbackEmail !== undefined
            ? config.brand.feedbackEmail
            : "support@rebalanceapp.com";
    if (!email) return;
    navigator.clipboard
        .writeText(email)
        .then(() => {
            const toast = document.getElementById("emailToast");
            if (toast) {
                toast.classList.add("show");
                setTimeout(() => {
                    toast.classList.remove("show");
                }, 1800);
            }
        })
        .catch(() => {
            const el = document.getElementById("feedbackEmail");
            if (el) {
                const range = document.createRange();
                range.selectNodeContents(el);
                const sel = window.getSelection();
                if (sel) {
                    sel.removeAllRanges();
                    sel.addRange(range);
                }
            }
        });
}

let ignoredDuplicateTickers = new Set();
let currentDuplicateList = [];
let currentDuplicateInfo = null;

function isHoldingDuplicate(index) {
    if (
        typeof isAllowDuplicatesEnabled === "function" &&
        isAllowDuplicatesEnabled()
    ) {
        return false;
    }
    if (!Array.isArray(holdingsData) || !holdingsData[index]) return false;
    const rawT = (holdingsData[index].t || "").trim().toUpperCase();
    if (!rawT || ignoredDuplicateTickers.has(rawT)) return false;
    return holdingsData.some(
        (h, idx) => idx !== index && (h.t || "").trim().toUpperCase() === rawT
    );
}

function checkDuplicateHoldings() {
    if (
        typeof isAllowDuplicatesEnabled === "function" &&
        isAllowDuplicatesEnabled()
    ) {
        clearDuplicateHighlight();
        hideDuplicateNotice();
        currentDuplicateList = [];
        currentDuplicateInfo = null;
        return null;
    }

    if (!Array.isArray(holdingsData) || holdingsData.length < 2) {
        clearDuplicateHighlight();
        hideDuplicateNotice();
        currentDuplicateList = [];
        currentDuplicateInfo = null;
        return null;
    }

    const tickerMap = new Map();
    holdingsData.forEach((h, idx) => {
        const rawT = (h && h.t ? String(h.t) : "").trim().toUpperCase();
        if (!rawT) return;
        if (!tickerMap.has(rawT)) {
            tickerMap.set(rawT, []);
        }
        tickerMap.get(rawT).push(idx);
    });

    const duplicates = [];
    const allIndices = [];
    for (const [ticker, indices] of tickerMap.entries()) {
        if (indices.length > 1 && !ignoredDuplicateTickers.has(ticker)) {
            duplicates.push({ ticker, indices });
            allIndices.push(...indices);
        }
    }

    if (duplicates.length > 0) {
        currentDuplicateList = duplicates;
        currentDuplicateInfo = duplicates[0];
        applyDuplicateHighlight(allIndices);
        renderDuplicateNotices(duplicates);
        return {
            ticker: duplicates[0].ticker,
            indices: allIndices,
            duplicates: duplicates,
        };
    } else {
        clearDuplicateHighlight();
        hideDuplicateNotice();
        currentDuplicateList = [];
        currentDuplicateInfo = null;
        return null;
    }
}

function applyDuplicateHighlight(indices) {
    if (typeof document === "undefined") return;
    const rows = typeof document.querySelectorAll === "function"
        ? document.querySelectorAll(".holding-row")
        : [];
    if (!rows || !rows.forEach) return;
    rows.forEach((row, idx) => {
        if (indices.includes(idx)) {
            row.classList.add("row-duplicate");
        } else {
            row.classList.remove("row-duplicate");
        }
    });
}

function clearDuplicateHighlight() {
    if (typeof document === "undefined") return;
    const rows = typeof document.querySelectorAll === "function"
        ? document.querySelectorAll(".holding-row.row-duplicate")
        : [];
    if (!rows || !rows.forEach) return;
    rows.forEach((row) => row.classList.remove("row-duplicate"));
}

function renderDuplicateNotices(duplicates) {
    if (typeof document === "undefined") return;
    const notice = document.getElementById("duplicateNotice");
    if (!notice) return;

    if (!duplicates || duplicates.length === 0) {
        notice.style.display = "none";
        notice.innerHTML = "";
        return;
    }

    const html = duplicates
        .map((dup, dIdx) => {
            const idAttr = dIdx === 0 ? ' id="duplicateNoticeText"' : "";
            const safeTicker = String(dup.ticker)
                .replace(/&/g, "&amp;")
                .replace(/</g, "&lt;")
                .replace(/>/g, "&gt;")
                .replace(/"/g, "&quot;")
                .replace(/'/g, "&#39;");
            return `
            <div class="duplicate-notice-line" data-ticker="${safeTicker}">
                <div class="duplicate-notice-content">
                    <svg
                        class="duplicate-notice-icon"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2.2"
                        stroke-linecap="round"
                        stroke-linejoin="round">
                        <circle cx="12" cy="12" r="10"></circle>
                        <line x1="12" y1="8" x2="12" y2="12"></line>
                        <line x1="12" y1="16" x2="12.01" y2="16"></line>
                    </svg>
                    <span class="duplicate-notice-text"${idAttr}>
                        Duplicate holding detected. Merge: ${safeTicker}?
                    </span>
                </div>
                <div class="duplicate-notice-actions">
                    <button
                        type="button"
                        class="btn-dup-merge"
                        data-ticker="${safeTicker}"
                        onclick="handleMergeDuplicate('${safeTicker}')">
                        Merge
                    </button>
                    <button
                        type="button"
                        class="btn-dup-ignore"
                        data-ticker="${safeTicker}"
                        onclick="handleIgnoreDuplicate('${safeTicker}')">
                        Ignore
                    </button>
                    <button
                        type="button"
                        class="btn-dup-allow"
                        onclick="handleAllowDuplicates()">
                        Allow Duplicates
                    </button>
                </div>
            </div>`;
        })
        .join("");

    notice.innerHTML = html;
    notice.style.display = "flex";

    const textEl = document.getElementById("duplicateNoticeText");
    if (textEl && duplicates[0]) {
        textEl.textContent =
            `Duplicate holding detected. Merge: ${duplicates[0].ticker}?`;
    }
}

function showDuplicateNotice(ticker) {
    if (typeof document === "undefined") return;
    renderDuplicateNotices([{ ticker, indices: [] }]);
}

function hideDuplicateNotice() {
    if (typeof document === "undefined") return;
    const notice = document.getElementById("duplicateNotice");
    if (notice) {
        notice.style.display = "none";
        notice.innerHTML = "";
    }
}

function handleMergeDuplicate(targetTicker) {
    if (!currentDuplicateList || currentDuplicateList.length === 0) return;
    const target = targetTicker
        ? currentDuplicateList.find(
            (d) => d.ticker === String(targetTicker).trim().toUpperCase()
        )
        : currentDuplicateList[0];
    if (!target || !target.indices || target.indices.length < 2) return;

    const indices = target.indices;
    const primaryIdx = indices[0];
    const isShares = isSharesInputMode();

    let totalVal = parseFloat(holdingsData[primaryIdx].v) || 0;
    let totalQty = parseFloat(holdingsData[primaryIdx].q) || 0;
    let totalWeight = parseFloat(holdingsData[primaryIdx].w) || 0;
    let price = parseFloat(holdingsData[primaryIdx].p) || 0;

    const otherIndices = indices.slice(1).sort((a, b) => b - a);

    otherIndices.forEach((idx) => {
        const h = holdingsData[idx];
        const v = parseFloat(h.v) || 0;
        const q = parseFloat(h.q) || 0;
        const w = parseFloat(h.w) || 0;
        const p = parseFloat(h.p) || 0;

        totalVal += v;
        totalQty += q;
        totalWeight += w;
        if (!price && p > 0) price = p;
        holdingsData.splice(idx, 1);
    });

    holdingsData[primaryIdx].v = totalVal > 0
        ? String(Math.round(totalVal * 100) / 100)
        : "";
    holdingsData[primaryIdx].w = totalWeight > 0
        ? String(Math.round(totalWeight * 100) / 100)
        : "";

    if (isShares) {
        holdingsData[primaryIdx].q = totalQty > 0
            ? String(cleanShareQuantity(totalQty))
            : "";
        if (totalQty > 0 && totalVal > 0) {
            const avgP = totalVal / totalQty;
            holdingsData[primaryIdx].p = String(
                Math.round(avgP * 10000) / 10000
            );
        } else if (price > 0) {
            holdingsData[primaryIdx].p = String(price);
        }
    }

    renderRows();
    saveFormData();
    updateWeightSummary();
    clearError();
    setCalcButtonUpToDate(false);
    scheduleReactiveCalculation();
}

function handleIgnoreDuplicate(targetTicker) {
    let tickerToIgnore = targetTicker;
    if (!tickerToIgnore && currentDuplicateList && currentDuplicateList[0]) {
        tickerToIgnore = currentDuplicateList[0].ticker;
    }
    if (tickerToIgnore) {
        ignoredDuplicateTickers.add(
            String(tickerToIgnore).trim().toUpperCase()
        );
    }
    checkDuplicateHoldings();
}

function handleAllowDuplicates() {
    if (typeof setAllowDuplicates === "function") {
        setAllowDuplicates(true);
    }
    checkDuplicateHoldings();
}

function updateRefreshQuotesButtonVisibility() {
    const btn = document.getElementById("btnRefreshQuotes");
    if (!btn) return;
    const enabled =
        typeof isLiveQuotesEnabled === "function" && isLiveQuotesEnabled();
    const visible = Boolean(isSharesInputMode() && enabled);
    btn.style.display = visible ? "inline-flex" : "none";
}

function showQuoteStatusNotice(message, tone = "info") {
    const el = document.getElementById("quoteStatusNotice");
    if (!el || !message) return;
    el.innerText = message;
    if (el.classList) {
        el.classList.toggle("is-stale", tone === "stale");
        el.classList.toggle("is-error", tone === "error");
    }
    el.style.display = "block";
}

function hideQuoteStatusNotice() {
    const el = document.getElementById("quoteStatusNotice");
    if (!el) return;
    el.innerText = "";
    if (el.classList) {
        el.classList.remove("is-stale");
        el.classList.remove("is-error");
    }
    el.style.display = "none";
}

async function handleTickerBlur(index) {
    const enabled =
        typeof isLiveQuotesEnabled === "function" && isLiveQuotesEnabled();
    if (!enabled || !isSharesInputMode() || !holdingsData[index]) {
        return false;
    }
    const rawTicker = (holdingsData[index].t || "").trim();
    const rawPrice =
        holdingsData[index].p !== undefined && holdingsData[index].p !== null
            ? String(holdingsData[index].p).trim()
            : "";
    if (!rawTicker || rawPrice !== "") {
        return false;
    }

    const bundle = await RebalanceSync.fetchCoreQuotes(false);
    if (!bundle || !holdingsData[index]) return false;

    const latestTicker = (holdingsData[index].t || "").trim();
    const latestPrice =
        holdingsData[index].p !== undefined && holdingsData[index].p !== null
            ? String(holdingsData[index].p).trim()
            : "";
    if (latestTicker !== rawTicker || latestPrice !== "") {
        return false;
    }

    const mkt = typeof getDefaultMarket === "function"
        ? getDefaultMarket()
        : "US";
    const match = lookupCoreQuote(rawTicker, bundle, mkt);
    if (!match) return false;

    const priceStr = String(match.price);
    const priceInput = document.getElementById(`price_${index + 1}`);
    if (priceInput) {
        priceInput.value = priceStr;
    }
    updateHolding(index, "p", priceStr);

    const symTag = match.currency
        ? `${match.symbol} · ${match.currency}`
        : match.symbol;
    const staleTag = match.stale ? " (Stale)" : "";
    showQuoteStatusNotice(
        `Applied ${symTag}${staleTag} — Core ETF Reference Prices (Delayed)`,
        match.stale ? "stale" : "info",
    );
    return true;
}

async function handleRefreshCoreQuotes() {
    const enabled =
        typeof isLiveQuotesEnabled === "function" && isLiveQuotesEnabled();
    if (!enabled || !isSharesInputMode()) {
        return { updatedCount: 0, matched: [] };
    }

    const btn = document.getElementById("btnRefreshQuotes");
    if (btn) {
        btn.disabled = true;
        if (btn.classList) btn.classList.add("is-loading");
    }

    try {
        const bundle = await RebalanceSync.fetchCoreQuotes(true);
        if (!bundle || !bundle.quotes) {
            showQuoteStatusNotice(
                "Core ETF Reference Prices unavailable. Enter prices manually.",
                "error",
            );
            return { updatedCount: 0, matched: [], unavailable: true };
        }

        const mkt = typeof getDefaultMarket === "function"
            ? getDefaultMarket()
            : "US";
        const matched = [];
        let anyStale = false;
        let unmatchedCount = 0;

        holdingsData.forEach((h, idx) => {
            const rawTicker = h && h.t ? String(h.t).trim() : "";
            if (!rawTicker) return;
            const match = lookupCoreQuote(rawTicker, bundle, mkt);
            if (!match) {
                unmatchedCount++;
                return;
            }
            const priceStr = String(match.price);
            h.p = priceStr;
            const rawQ = h.q !== undefined && h.q !== null
                ? String(h.q).trim()
                : "";
            const qNum = parseFloat(rawQ);
            if (rawQ !== "" && !isNaN(qNum)) {
                h.v = String(Math.round(match.price * qNum * 10000) / 10000);
            }
            const priceInput = document.getElementById(`price_${idx + 1}`);
            if (priceInput) {
                priceInput.value = priceStr;
            }
            matched.push(match);
            if (match.stale) anyStale = true;
        });

        if (matched.length > 0) {
            renderRows();
            saveFormData();
            clearError();
            setCalcButtonUpToDate(false);
            scheduleReactiveCalculation();

            const preview = matched
                .slice(0, 4)
                .map((m) =>
                    m.currency ? `${m.symbol} · ${m.currency}` : m.symbol,
                )
                .join(", ");
            const extra =
                matched.length > 4 ? ` +${matched.length - 4} more` : "";
            const unit = matched.length === 1 ? "price" : "prices";
            const staleNote = anyStale ? " · Stale price notice" : "";
            showQuoteStatusNotice(
                `Updated ${matched.length} ${unit} (${preview}${extra}) — ` +
                    `Core ETF Reference Prices (Delayed)${staleNote}`,
                anyStale ? "stale" : "info",
            );
        } else {
            showQuoteStatusNotice(
                "No matching Core ETF Reference Prices found. " +
                    "Enter prices manually.",
                "info",
            );
        }

        return {
            updatedCount: matched.length,
            matched,
            anyStale,
            unmatchedCount,
        };
    } finally {
        if (btn) {
            btn.disabled = false;
            if (btn.classList) btn.classList.remove("is-loading");
        }
    }
}

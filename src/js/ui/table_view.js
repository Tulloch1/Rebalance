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
        row.className = isShares ? "holding-row mode-shares" : "holding-row";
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
                                    this.value)">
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
    scheduleReactiveCalculation();
}

function addHolding(
    ticker = "",
    value = "",
    weight = "",
    price = "",
    quantity = "",
) {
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
    const depositInput = document.getElementById("deposit")
        ? document.getElementById("deposit").value.trim()
        : "";
    const depositVal = parseFloat(depositInput);
    const isWithdrawal = !isNaN(depositVal) && depositVal < 0;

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
        !isComplete && (isNaN(depositVal) || depositVal === 0);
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
}

function onToggleCompleteRebalance() {
    clearError();
    setCalcButtonUpToDate(false);
    saveFormData();
    scheduleReactiveCalculation();
    renderDonutCharts();
}

function onDepositInput() {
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
            initDefaultHoldings();
            onToggleCompleteRebalance();
            renderRows();
        }
    } else {
        initDefaultHoldings();
        onToggleCompleteRebalance();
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

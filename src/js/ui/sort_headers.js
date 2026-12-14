// =========================================================================
// SUB-SYSTEM 4: UI STATE, SETTINGS & DOM EVENT CONTROLLERS
// - User Preferences (Theme, Currency, Whole-Dollar Rounding, Shares Mode)
// - Table Row Rendering, Input Validation & Real-Time Dynamic Updates
// - Modal Dialog Lifecycle (Open, Close, Backdrop Clicks, Escape Handling)
// =========================================================================

// --- Settings & Preferences Management ---
function getCurrencySymbol() {
    try {
        return (
            (typeof localStorage !== "undefined" &&
                localStorage.getItem("rebalancer_currency")) ||
            "$"
        );
    } catch (e) {
        return "$";
    }
}

function updateCurrencySymbols() {
    const sym = getCurrencySymbol();
    const depCur = document.querySelector(".deposit-currency");
    if (depCur) depCur.innerText = sym;
    const minCur = document.querySelector(".min-buy-currency");
    if (minCur) minCur.innerText = sym;
    document.querySelectorAll(".input-prefix").forEach((el) => {
        el.innerText = sym;
    });
}

function onSettingCurrencyChange(newCur) {
    try {
        localStorage.setItem("rebalancer_currency", newCur);
    } catch (e) {}
    updateCurrencySymbols();
    const resultsSection = document.getElementById("resultsSection");
    if (
        !(typeof isOnboardingOpen === "function" && isOnboardingOpen()) &&
        resultsSection &&
        resultsSection.style.display !== "none" &&
        typeof calculateRebalance === "function"
    ) {
        calculateRebalance();
    }
}

function isWholeRoundingEnabled() {
    try {
        return (
            typeof localStorage !== "undefined" &&
            localStorage.getItem("rebalancer_rounding") === "whole"
        );
    } catch (e) {
        return false;
    }
}

function onSettingRoundingToggle(isWhole) {
    try {
        localStorage.setItem(
            "rebalancer_rounding",
            isWhole ? "whole" : "cents",
        );
    } catch (e) {}
    if (typeof updateConfigIndicator === "function") {
        updateConfigIndicator();
    }
    const resultsSection = document.getElementById("resultsSection");
    if (
        !(typeof isOnboardingOpen === "function" && isOnboardingOpen()) &&
        resultsSection &&
        resultsSection.style.display !== "none" &&
        typeof calculateRebalance === "function"
    ) {
        calculateRebalance();
    }
}

function isSharesInputMode() {
    try {
        return (
            typeof localStorage === "undefined" ||
            localStorage.getItem("rebalancer_input_mode") !== "value"
        );
    } catch (e) {
        return true;
    }
}

function isFractionalSharesEnabled() {
    try {
        return (
            typeof localStorage === "undefined" ||
            localStorage.getItem("rebalancer_fractional_shares") !== "false"
        );
    } catch (e) {
        return true;
    }
}

function onSettingFractionalSharesToggle(isEnabled) {
    try {
        localStorage.setItem(
            "rebalancer_fractional_shares",
            isEnabled ? "true" : "false",
        );
    } catch (e) {}
    clearError();
    if (typeof updateConfigIndicator === "function") {
        updateConfigIndicator();
    }
    const resultsSection = document.getElementById("resultsSection");
    if (
        !(typeof isOnboardingOpen === "function" && isOnboardingOpen()) &&
        resultsSection &&
        resultsSection.style.display !== "none" &&
        typeof calculateRebalance === "function"
    ) {
        calculateRebalance();
    }
}

function isAllowDuplicatesEnabled() {
    try {
        return (
            typeof localStorage !== "undefined" &&
            localStorage.getItem("rebalancer_allow_duplicates") === "true"
        );
    } catch (e) {
        return false;
    }
}

function setAllowDuplicates(isEnabled) {
    try {
        if (typeof localStorage !== "undefined") {
            localStorage.setItem(
                "rebalancer_allow_duplicates",
                isEnabled ? "true" : "false",
            );
        }
    } catch (e) {}
    const toggle = document.getElementById("settingAllowDuplicatesToggle");
    if (toggle) {
        toggle.checked = !!isEnabled;
    }
    if (typeof checkDuplicateHoldings === "function") {
        checkDuplicateHoldings();
    }
}

function onSettingAllowDuplicatesToggle(isEnabled) {
    setAllowDuplicates(isEnabled);
}

let currentSortField = "none";
let currentSortDirection = "desc";

function ensureHoldingsOriginalIndices() {
    let nextIdx = 0;
    if (!Array.isArray(holdingsData)) return;
    holdingsData.forEach((h) => {
        if (typeof h._originalIndex === "number" && !isNaN(h._originalIndex)) {
            if (h._originalIndex >= nextIdx) {
                nextIdx = h._originalIndex + 1;
            }
        }
    });
    holdingsData.forEach((h) => {
        if (typeof h._originalIndex !== "number" || isNaN(h._originalIndex)) {
            h._originalIndex = nextIdx++;
        }
    });
}

function renderSortControlHtml(isShares) {
    const isNone = currentSortField === "none";
    const isAsc = currentSortDirection === "asc";
    const polyAsc = '<polygon points="1,7 9,7 5,2" fill="currentColor"/>';
    const polyDesc = '<polygon points="1,3 9,3 5,8" fill="currentColor"/>';
    const arrowSvg = isAsc
        ? `<svg viewBox="0 0 10 10" width="8" height="8"` +
          ` aria-hidden="true">${polyAsc}</svg>`
        : `<svg viewBox="0 0 10 10" width="8" height="8"` +
          ` aria-hidden="true">${polyDesc}</svg>`;

    const selPrice = currentSortField === "price" ? " selected" : "";
    const selQty = currentSortField === "qty" ? " selected" : "";
    const selNone = currentSortField === "none" ? " selected" : "";
    const selAlpha = currentSortField === "alpha" ? " selected" : "";
    const selTarget = currentSortField === "target" ? " selected" : "";
    const selValue = currentSortField === "value" ? " selected" : "";
    const sortBtnTitle = isNone
        ? "Select a variable to sort"
        : isAsc
          ? "Ascending (click for Descending)"
          : "Descending (click for Ascending)";
    const sortBtnDisabled = isNone ? "disabled" : "";

    let sharesOptions = "";
    if (isShares) {
        sharesOptions = `
                    <option value="price"${selPrice}>Share Price</option>
                    <option value="qty"${selQty}>Quantity</option>
                `;
    }

    return `
                <div class="sort-header-cell">
                    <div class="sort-pill-container${isNone ? "" : " active"}"
                        id="sortPillContainer" title="Sort holdings">
                        <select id="sortFieldSelect"
                            class="sort-select${isNone ? "" : " active"}"
                            onchange="onSortFieldChange(this.value)"
                            aria-label="Sort holdings by">
                            <option value="none"${selNone}>--sort by--</option>
                            <option value="alpha"${selAlpha}
                                >Alphabetical</option>
                            <option value="target"${selTarget}
                                >Target Weight</option>
                            <option value="value"${selValue}>Value</option>
                            ${sharesOptions}
                        </select>
                        <button type="button" id="sortDirBtn"
                            class="sort-dir-btn${isNone ? " disabled" : ""}"
                            onclick="onToggleSortDirection()"
                            title="${sortBtnTitle}" ${sortBtnDisabled}
                            aria-label="Toggle sort direction">
                            ${arrowSvg}
                        </button>
                    </div>
                </div>
            `;
}

function applyHoldingsSort() {
    if (!Array.isArray(holdingsData) || holdingsData.length <= 1) return;
    ensureHoldingsOriginalIndices();

    if (currentSortField === "none") {
        holdingsData.sort(
            (a, b) => (a._originalIndex ?? 0) - (b._originalIndex ?? 0),
        );
        return;
    }

    const isDesc = currentSortDirection === "desc";
    const mult = isDesc ? -1 : 1;

    holdingsData.sort((a, b) => {
        let diff = 0;
        if (currentSortField === "alpha") {
            const nameA = (a.t || "").trim();
            const nameB = (b.t || "").trim();
            if (!nameA && nameB) return 1;
            if (nameA && !nameB) return -1;
            diff = nameA.localeCompare(nameB, undefined, {
                sensitivity: "base",
                numeric: true,
            });
        } else if (currentSortField === "target") {
            const valA = parseFloat(a.w) || 0;
            const valB = parseFloat(b.w) || 0;
            diff = valA - valB;
        } else if (currentSortField === "value") {
            const valA = parseFloat(a.v) || 0;
            const valB = parseFloat(b.v) || 0;
            diff = valA - valB;
        } else if (currentSortField === "price") {
            const valA = parseFloat(a.p) || 0;
            const valB = parseFloat(b.p) || 0;
            diff = valA - valB;
        } else if (currentSortField === "qty") {
            const valA = parseFloat(a.q) || 0;
            const valB = parseFloat(b.q) || 0;
            diff = valA - valB;
        }

        if (diff !== 0) {
            return diff * mult;
        }
        return (a._originalIndex ?? 0) - (b._originalIndex ?? 0);
    });
}

function getCurrentSortField() {
    return currentSortField;
}

function getCurrentSortDirection() {
    return currentSortDirection;
}

function onSortFieldChange(field) {
    const prevField = currentSortField;
    currentSortField = field;
    if (field === "none") {
        ensureHoldingsOriginalIndices();
        holdingsData.sort(
            (a, b) => (a._originalIndex ?? 0) - (b._originalIndex ?? 0),
        );
    } else {
        if (field !== prevField) {
            currentSortDirection = field === "alpha" ? "asc" : "desc";
        }
        applyHoldingsSort();
    }
    renderTableHeaders();
    renderRows();
    saveFormData();
}

function onToggleSortDirection() {
    if (currentSortField === "none") return;
    currentSortDirection = currentSortDirection === "asc" ? "desc" : "asc";
    applyHoldingsSort();
    renderTableHeaders();
    renderRows();
    saveFormData();
}

function getSortIndicatorHtml(field) {
    if (currentSortField !== field) {
        return "";
    }
    const isAsc = currentSortDirection === "asc";
    const dirClass = isAsc ? "asc" : "desc";
    return (
        `<svg class="header-sort-chevrons ${dirClass}" ` +
        'viewBox="0 0 8 11" width="8" height="11" aria-hidden="true">' +
        '<path class="chevron-up" d="M 1.2 4 L 4 1.2 L 6.8 4" ' +
        'fill="none" stroke="currentColor" stroke-width="1.3" ' +
        'stroke-linecap="round" stroke-linejoin="round"/>' +
        '<path class="chevron-down" d="M 1.2 7 L 4 9.8 L 6.8 7" ' +
        'fill="none" stroke="currentColor" stroke-width="1.3" ' +
        'stroke-linecap="round" stroke-linejoin="round"/>' +
        "</svg>"
    );
}

function onHeaderSortClick(field) {
    if (field === "none" || field === "#") {
        onSortFieldChange("none");
        return;
    }
    if (currentSortField === field) {
        onToggleSortDirection();
    } else {
        onSortFieldChange(field);
    }
}

function onHeaderSortKeyDown(e, field) {
    if (e.key === "Enter" || e.key === " ") {
        if (typeof e.preventDefault === "function") {
            e.preventDefault();
        }
        onHeaderSortClick(field);
    }
}

function getHeaderCellHtml(field, label, title, extraStyle) {
    const isFieldActive = currentSortField === field;
    const activeCls = isFieldActive ? " active" : "";
    const styleAttr = extraStyle ? ` style="${extraStyle}"` : "";
    const indicator =
        field === "none" ? "" : getSortIndicatorHtml(field);
    const ariaSort = isFieldActive
        ? currentSortDirection === "asc"
            ? "ascending"
            : "descending"
        : "none";
    return (
        `<div class="header-sortable${activeCls}"` +
        ` onclick="onHeaderSortClick('${field}')"` +
        ` onkeydown="onHeaderSortKeyDown(event, '${field}')"` +
        ` title="${title}" role="button" tabindex="0"` +
        ` aria-sort="${ariaSort}"${styleAttr}>` +
        `<span class="header-col-label">${indicator}${label}</span></div>`
    );
}

function onSettingInputModeToggle(isShares) {
    try {
        localStorage.setItem(
            "rebalancer_input_mode",
            isShares ? "shares" : "value",
        );
    } catch (e) {}

    if (
        !isShares &&
        (currentSortField === "price" || currentSortField === "qty")
    ) {
        currentSortField = "none";
        ensureHoldingsOriginalIndices();
        holdingsData.sort(
            (a, b) => (a._originalIndex ?? 0) - (b._originalIndex ?? 0),
        );
    }

    const chk = document.getElementById("settingInputModeToggle");
    if (chk) chk.checked = Boolean(isShares);
    if (typeof updateOnboardingInputModeUI === "function") {
        updateOnboardingInputModeUI();
    }

    renderTableHeaders();
    renderRows();
    if (typeof updateRefreshQuotesButtonVisibility === "function") {
        updateRefreshQuotesButtonVisibility();
    }
    if (!isShares && typeof hideQuoteStatusNotice === "function") {
        hideQuoteStatusNotice();
    }

    const resultsSection = document.getElementById("resultsSection");
    if (
        !(typeof isOnboardingOpen === "function" && isOnboardingOpen()) &&
        resultsSection &&
        resultsSection.style.display !== "none" &&
        typeof calculateRebalance === "function"
    ) {
        calculateRebalance();
    }

    saveFormData();
    clearError();
    if (typeof updateConfigIndicator === "function") {
        updateConfigIndicator();
    }
}

function renderTableHeaders() {
    const th = document.getElementById("tableHeaders");
    if (!th) return;
    const isShares = isSharesInputMode();
    const hashCell = getHeaderCellHtml(
        "none",
        "#",
        "Reset to original order",
    );
    const assetCell = getHeaderCellHtml(
        "alpha",
        "Asset",
        "Sort alphabetically",
    );
    const targetCell = getHeaderCellHtml(
        "target",
        "Target",
        "Sort by target weight",
    );

    if (isShares) {
        th.classList.add("mode-shares");
        const priceCell = getHeaderCellHtml(
            "price",
            "Share Price",
            "Sort by share price",
        );
        const qtyCell = getHeaderCellHtml(
            "qty",
            "Quantity",
            "Sort by quantity",
        );
        th.innerHTML =
            hashCell +
            assetCell +
            priceCell +
            qtyCell +
            targetCell +
            '<div class="th-action-col">' +
            `${renderSortControlHtml(true)}</div>`;
    } else {
        th.classList.remove("mode-shares");
        const valueCell = getHeaderCellHtml(
            "value",
            "Current Value",
            "Sort by current value",
        );
        th.innerHTML =
            hashCell +
            assetCell +
            valueCell +
            targetCell +
            '<div class="th-action-col">' +
            `${renderSortControlHtml(false)}</div>`;
    }

    const sortPill = document.getElementById("sortPillContainer");
    if (sortPill) {
        if (currentSortField === "none") {
            sortPill.classList.remove("active");
        } else {
            sortPill.classList.add("active");
        }
    }
    const sortSel = document.getElementById("sortFieldSelect");
    if (sortSel) {
        sortSel.value = currentSortField;
        if (currentSortField === "none") {
            sortSel.classList.remove("active");
        } else {
            sortSel.classList.add("active");
        }
    }
    const sortBtn = document.getElementById("sortDirBtn");
    if (sortBtn) {
        sortBtn.disabled = currentSortField === "none";
        if (currentSortField === "none") {
            sortBtn.classList.add("disabled");
        } else {
            sortBtn.classList.remove("disabled");
        }
    }
}

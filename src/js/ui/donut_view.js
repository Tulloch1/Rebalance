// =========================================================================
// SUB-SYSTEM 6: MATHEMATICAL CORE REBALANCING ENGINE
// - DynaReb Allocation Algorithm (runDynaRebAlgorithm)
// - Complete Rebalancing (runCompleteRebalanceAlgorithm - buy/sell arbitrage)
// - Share Price & Quantity Mode (Integer Shares, Residual Cash Redistribution)
// - Dynamic Minimum Buy Thresholds & Real-Time Calculation Orchestration
// =========================================================================

const padLeft = (s, len) => String(s).padStart(len, " ");
const padRight = (s, len) => String(s).padEnd(len, " ");

function cleanShareQuantity(qty) {
    if (typeof qty !== "number" || isNaN(qty) || !isFinite(qty)) {
        return 0;
    }
    const clean = Math.round(qty * 1e8) / 1e8;
    if (Math.abs(clean - Math.round(clean)) < 1e-6) {
        return Math.round(clean);
    }
    return parseFloat(clean.toFixed(6));
}

function formatShareQuantity(qty) {
    const clean = cleanShareQuantity(qty);
    const parts = clean.toString().split(".");
    parts[0] = Number(parts[0]).toLocaleString("en-US");
    return parts.join(".");
}

function formatSharePillHtml(qty, isSell, moneyStr = "") {
    const absQty = Math.abs(qty);
    const clean = cleanShareQuantity(absQty);
    const unit = absQty === 1 ? "Share" : "Shares";
    const sign = isSell ? "-" : "+";
    const fullFormatted = formatShareQuantity(clean);

    const parts = clean.toString().split(".");
    const hasMoreThan2Decimals = parts[1] && parts[1].length > 2;
    const badgeClass = isSell ? "cut-badge sell" : "cut-badge";

    if (!moneyStr) {
        if (!hasMoreThan2Decimals) {
            return (
                `<span class="${badgeClass}">` +
                `<span class="share-qty-text">` +
                `${sign}${fullFormatted} ${unit}</span></span>`
            );
        }
        const fixedStr = clean.toFixed(2);
        const fp = fixedStr.split(".");
        fp[0] = Number(fp[0]).toLocaleString("en-US");
        const compactFormatted = fp.join(".");
        const expandableClass = `${badgeClass} share-pill-expandable`;
        const tooltip = `Exact: ${sign}${fullFormatted} ${unit}`;
        return (
            `<span class="${expandableClass}" title="${tooltip}" ` +
            `onclick="toggleSharePillPrecision(this)" ` +
            `data-full="${sign}${fullFormatted} ${unit}" ` +
            `data-compact="${sign}${compactFormatted} ${unit}" ` +
            `data-expanded="false">` +
            `<span class="share-qty-text">` +
            `${sign}${compactFormatted} ${unit}</span>` +
            `<span class="share-expand-dots">⋮</span>` +
            `</span>`
        );
    }

    const stackedClass = `${badgeClass} badge-stacked`;
    const moneyRowHtml =
        `<span class="badge-row-money">${moneyStr}</span>`;

    if (!hasMoreThan2Decimals) {
        return (
            `<span class="${stackedClass}">` +
            `<span class="badge-row-shares">` +
            `<span class="share-qty-text">` +
            `${sign}${fullFormatted} ${unit}</span></span>` +
            `${moneyRowHtml}</span>`
        );
    }

    const fixedStr = clean.toFixed(2);
    const fp = fixedStr.split(".");
    fp[0] = Number(fp[0]).toLocaleString("en-US");
    const compactFormatted = fp.join(".");
    const expandableStacked =
        `${stackedClass} share-pill-expandable`;
    const tooltip = `Exact: ${sign}${fullFormatted} ${unit}`;

    return (
        `<span class="${expandableStacked}" title="${tooltip}" ` +
        `onclick="toggleSharePillPrecision(this)" ` +
        `data-full="${sign}${fullFormatted} ${unit}" ` +
        `data-compact="${sign}${compactFormatted} ${unit}" ` +
        `data-expanded="false">` +
        `<span class="badge-row-shares">` +
        `<span class="share-qty-text">` +
        `${sign}${compactFormatted} ${unit}</span>` +
        `<span class="share-expand-dots">⋮</span></span>` +
        `${moneyRowHtml}</span>`
    );
}

function toggleSharePillPrecision(el) {
    if (!el) return;
    const isExpanded = el.getAttribute("data-expanded") === "true";
    const fullText = el.getAttribute("data-full");
    const compactText = el.getAttribute("data-compact");
    const textSpan = el.querySelector(".share-qty-text");
    const dotsSpan = el.querySelector(".share-expand-dots");

    if (isExpanded) {
        el.setAttribute("data-expanded", "false");
        if (textSpan) textSpan.innerText = compactText;
        if (dotsSpan) dotsSpan.innerText = "⋮";
        el.classList.remove("expanded");
    } else {
        el.setAttribute("data-expanded", "true");
        if (textSpan) textSpan.innerText = fullText;
        if (dotsSpan) dotsSpan.innerText = "";
        el.classList.add("expanded");
    }
}

// --- Portfolio Allocation Donut Visualizer Subsystem ---
const CHART_PALETTE = [
    "#3B82F6", "#10B981", "#F59E0B", "#8B5CF6",
    "#06B6D4", "#EC4899", "#6366F1", "#14B8A6",
    "#F97316", "#64748B", "#84CC16", "#A855F7"
];

let activeDonutHoverIndex = null;
let activeDonutPinnedIndex = null;
let lastComputedRebalanceResult = null;

function getHoldingColor(index) {
    const idx = typeof index === "number" ? Math.abs(index) : 0;
    return CHART_PALETTE[idx % CHART_PALETTE.length];
}

function getPolarPoint(cx, cy, r, deg) {
    const rad = (deg * Math.PI) / 180;
    return {
        x: cx + r * Math.sin(rad),
        y: cy - r * Math.cos(rad)
    };
}

function buildDonutSlicePath(cx, cy, R, r, a1, a2) {
    const span = a2 - a1;
    if (span >= 359.99) {
        const mid = a1 + 180;
        const p1 = getPolarPoint(cx, cy, R, a1);
        const p2 = getPolarPoint(cx, cy, R, mid);
        const p3 = getPolarPoint(cx, cy, r, mid);
        const p4 = getPolarPoint(cx, cy, r, a1);
        const p5 = getPolarPoint(cx, cy, R, a2);
        const p6 = getPolarPoint(cx, cy, r, a2);
        const d1 = `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)} ` +
            `A ${R} ${R} 0 0 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)} ` +
            `L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)} ` +
            `A ${r} ${r} 0 0 0 ${p4.x.toFixed(2)} ${p4.y.toFixed(2)} Z`;
        const d2 = `M ${p2.x.toFixed(2)} ${p2.y.toFixed(2)} ` +
            `A ${R} ${R} 0 0 1 ${p5.x.toFixed(2)} ${p5.y.toFixed(2)} ` +
            `L ${p6.x.toFixed(2)} ${p6.y.toFixed(2)} ` +
            `A ${r} ${r} 0 0 0 ${p3.x.toFixed(2)} ${p3.y.toFixed(2)} Z`;
        return d1 + " " + d2;
    }

    const gap = span > 4 ? 1.2 : 0;
    const sa = a1 + gap / 2;
    const ea = a2 - gap / 2;
    const isLarge = (ea - sa) > 180 ? 1 : 0;

    const oStart = getPolarPoint(cx, cy, R, sa);
    const oEnd = getPolarPoint(cx, cy, R, ea);
    const iEnd = getPolarPoint(cx, cy, r, ea);
    const iStart = getPolarPoint(cx, cy, r, sa);

    return `M ${oStart.x.toFixed(2)} ${oStart.y.toFixed(2)} ` +
        `A ${R} ${R} 0 ${isLarge} 1 ` +
        `${oEnd.x.toFixed(2)} ${oEnd.y.toFixed(2)} ` +
        `L ${iEnd.x.toFixed(2)} ${iEnd.y.toFixed(2)} ` +
        `A ${r} ${r} 0 ${isLarge} 0 ` +
        `${iStart.x.toFixed(2)} ${iStart.y.toFixed(2)} Z`;
}

function formatCompactCurrency(val) {
    if (isNaN(val) || val <= 0) return "0.00";
    if (val >= 1000000) {
        return (val / 1000000).toFixed(2) + "M";
    }
    if (val >= 10000) {
        return (val / 1000).toFixed(1) + "k";
    }
    return val.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

function renderDonutSvg(svgEl, items, totalVal, cx, cy, R, r) {
    if (!svgEl) return;
    svgEl.innerHTML = "";

    const createSvgEl = (tag) => {
        return (typeof document !== "undefined" && document.createElementNS)
            ? document.createElementNS("http://www.w3.org/2000/svg", tag)
            : document.createElement(tag);
    };

    const midR = (R + r) / 2;
    const ringW = R - r;
    const positive = items.filter((it) => it.val > 0.0001);
    if (totalVal <= 0 || positive.length === 0) {
        const circle = createSvgEl("circle");
        circle.setAttribute("cx", String(cx));
        circle.setAttribute("cy", String(cy));
        circle.setAttribute("r", String(midR));
        circle.setAttribute("fill", "none");
        circle.setAttribute("stroke", "var(--track-bg)");
        circle.setAttribute("stroke-width", String(ringW));
        svgEl.appendChild(circle);
        return;
    }

    if (positive.length === 1) {
        const p = positive[0];
        const circle = createSvgEl("circle");
        circle.setAttribute("cx", String(cx));
        circle.setAttribute("cy", String(cy));
        circle.setAttribute("r", String(midR));
        circle.setAttribute("fill", "none");
        circle.setAttribute("stroke", p.color);
        circle.setAttribute("stroke-width", String(ringW));
        circle.setAttribute("class", `donut-slice slice-asset-${p.index}`);
        circle.setAttribute("data-asset-idx", String(p.index));
        circle.onmouseenter = () => onDonutAssetMouseEnter(p.index);
        circle.onmouseleave = () => onDonutAssetMouseLeave();
        circle.onclick = (e) => handleDonutAssetClick(e, p.index);
        svgEl.appendChild(circle);
        return;
    }

    let curAngle = 0;
    positive.forEach((item) => {
        const frac = item.val / totalVal;
        const sliceAngle = frac * 360;
        const endAngle = curAngle + sliceAngle;
        const pathData = buildDonutSlicePath(
            cx, cy, R, r, curAngle, endAngle
        );

        const path = createSvgEl("path");
        path.setAttribute("d", pathData);
        path.setAttribute("fill", item.color);
        path.setAttribute("class", `donut-slice slice-asset-${item.index}`);
        path.setAttribute("data-asset-idx", String(item.index));
        path.onmouseenter = () => onDonutAssetMouseEnter(item.index);
        path.onmouseleave = () => onDonutAssetMouseLeave();
        path.onclick = (e) => handleDonutAssetClick(e, item.index);
        svgEl.appendChild(path);

        curAngle = endAngle;
    });
}

function formatDonutTicker(raw, idx) {
    const clean = raw !== undefined && raw !== null
        ? String(raw).trim()
        : "";
    if (!clean) return `Asset ${idx + 1}`;
    if (/^Asset \d+$/.test(clean)) return clean;
    return clean.toUpperCase();
}

function renderDonutLegend(legendEl, beforeItems) {
    if (!legendEl) return;
    legendEl.innerHTML = "";
    beforeItems.forEach((b) => {
        const label = formatDonutTicker(b.ticker, b.index);
        const pill = document.createElement("button");
        pill.type = "button";
        pill.className = "legend-pill";
        pill.setAttribute("data-asset-idx", String(b.index));
        pill.setAttribute("aria-label", `Highlight ${label}`);
        pill.innerHTML =
            `<span class="legend-dot" ` +
            `style="background: ${b.color};"></span>` +
            `<span>${label}</span>`;
        pill.onmouseenter = () => onDonutAssetMouseEnter(b.index);
        pill.onmouseleave = () => onDonutAssetMouseLeave();
        pill.onclick = (e) => handleDonutAssetClick(e, b.index);
        legendEl.appendChild(pill);
    });
}

function handleDonutAssetClick(e, idx) {
    if (e && typeof e.stopPropagation === "function") {
        e.stopPropagation();
    }
    if (activeDonutPinnedIndex === idx) {
        activeDonutPinnedIndex = null;
        resetDonutHighlight(true);
    } else {
        activeDonutPinnedIndex = idx;
        highlightDonutAsset(idx);
    }
}

function onDonutAssetMouseEnter(idx) {
    if (activeDonutPinnedIndex !== null) return;
    highlightDonutAsset(idx);
}

function onDonutAssetMouseLeave() {
    if (activeDonutPinnedIndex !== null) return;
    resetDonutHighlight();
}

if (
    typeof document !== "undefined" &&
    typeof document.addEventListener === "function"
) {
    document.addEventListener("click", (e) => {
        if (activeDonutPinnedIndex === null) return;
        const target = e && e.target ? e.target : null;
        if (target) {
            if (typeof target.closest === "function") {
                const sel =
                    `.donut-slice[data-asset-idx=` +
                    `"${activeDonutPinnedIndex}"], ` +
                    `.legend-pill[data-asset-idx=` +
                    `"${activeDonutPinnedIndex}"]`;
                const same = target.closest(sel);
                if (same) return;
            } else if (typeof target.getAttribute === "function") {
                const attr = target.getAttribute("data-asset-idx");
                if (attr === String(activeDonutPinnedIndex)) return;
            }
        }
        activeDonutPinnedIndex = null;
        resetDonutHighlight(true);
    });
}

function highlightDonutAsset(idx) {
    activeDonutHoverIndex = idx;
    const rowWrap = document.getElementById("donutChartsRow");
    if (rowWrap) rowWrap.classList.add("has-hover");

    document.querySelectorAll(".donut-slice").forEach((el) => {
        if (el.getAttribute("data-asset-idx") === String(idx)) {
            el.classList.add("active");
        } else {
            el.classList.remove("active");
        }
    });

    document.querySelectorAll(".legend-pill").forEach((el) => {
        if (el.getAttribute("data-asset-idx") === String(idx)) {
            el.classList.add("active");
        } else {
            el.classList.remove("active");
        }
    });

    updateDonutTooltip(idx);
}

function resetDonutHighlight(force = false) {
    if (force) {
        activeDonutPinnedIndex = null;
    }
    if (activeDonutPinnedIndex !== null) return;
    activeDonutHoverIndex = null;
    const rowWrap = document.getElementById("donutChartsRow");
    if (rowWrap) rowWrap.classList.remove("has-hover");

    document.querySelectorAll(".donut-slice").forEach((el) => {
        el.classList.remove("active");
    });
    document.querySelectorAll(".legend-pill").forEach((el) => {
        el.classList.remove("active");
    });

    const tip = document.getElementById("donutTooltipInfo");
    if (tip) {
        tip.innerHTML = `<span>Hover or tap a slice to inspect drift</span>`;
    }
}

function updateDonutTooltip(idx) {
    const tip = document.getElementById("donutTooltipInfo");
    if (!tip || !holdingsData || !holdingsData[idx]) return;

    const sym = getCurrencySymbol();
    const h = holdingsData[idx];
    const ticker = formatDonutTicker(h.t, idx);
    const color = getHoldingColor(idx);
    let currVal = parseFloat(h.v) || 0;
    if (currVal <= 0 && isSharesInputMode()) {
        const p = parseFloat(h.p) || 0;
        const q = parseFloat(h.q) || 0;
        if (p > 0 && q > 0) currVal = p * q;
    }
    const targetW = parseFloat(h.w) || 0;

    let totalCurr = 0;
    holdingsData.forEach((it) => {
        let v = parseFloat(it.v);
        if ((isNaN(v) || v <= 0) && isSharesInputMode()) {
            const p = parseFloat(it.p) || 0;
            const q = parseFloat(it.q) || 0;
            if (p > 0 && q > 0) v = p * q;
        }
        if (!isNaN(v) && v > 0) totalCurr += v;
    });

    const currPct = totalCurr > 0
        ? ((currVal / totalCurr) * 100).toFixed(1)
        : "0.0";

    let deltaHtml = "";
    let afterPctStr = null;
    const res = lastComputedRebalanceResult;
    if (res && Array.isArray(res.assets)) {
        const a = res.assets.find((item, itemIdx) => {
            const matchIdx = item.origIndex !== undefined
                ? item.origIndex
                : itemIdx;
            return matchIdx === idx;
        });
        if (a) {
            const cut = a.cut || 0;
            const baseVal = a.value !== undefined ? a.value : currVal;
            const afterVal = Math.max(0, baseVal + cut);
            const newTotal = res.new_folio_value || 0;
            afterPctStr = newTotal > 0
                ? ((afterVal / newTotal) * 100).toFixed(1)
                : "0.0";
            if (cut > 0.005) {
                deltaHtml = ` <strong style="color: var(--accent);">` +
                    `+${sym}${cut.toFixed(2)} BUY</strong>`;
            } else if (cut < -0.005) {
                deltaHtml = ` <strong style="color: var(--danger);">` +
                    `-${sym}${Math.abs(cut).toFixed(2)} SELL</strong>`;
            } else {
                deltaHtml = ` <strong style="color: ` +
                    `var(--text-muted);">HOLD</strong>`;
            }
        }
    }

    const progText = afterPctStr !== null
        ? `Current: ${sym}${currVal.toFixed(2)} (${currPct}%) → ` +
          `After: ${afterPctStr}% (Target: ${targetW.toFixed(1)}%)`
        : `Current: ${sym}${currVal.toFixed(2)} (${currPct}%) → ` +
          `Target: ${targetW.toFixed(1)}%`;

    tip.innerHTML =
        `<span class="legend-dot" style="background: ${color};"></span>` +
        `<span class="donut-tooltip-ticker">${ticker}</span>` +
        `<span class="donut-tooltip-stat">${progText}${deltaHtml}</span>`;
}

function renderDonutCharts(resultData) {
    if (resultData) {
        lastComputedRebalanceResult = resultData;
    }
    if (typeof isOnboardingOpen === "function" && isOnboardingOpen()) return;
    const rowWrap = document.getElementById("donutChartsRow");
    const beforeSvg = document.getElementById("donutBeforeSvg");
    const afterSvg = document.getElementById("donutAfterSvg");
    const targetArrow = document.getElementById("donutTargetArrow");
    const targetCard = document.getElementById("donutTargetCard");
    const targetSvg = document.getElementById("donutTargetSvg");
    const beforeValEl = document.getElementById("donutBeforeVal");
    const afterValEl = document.getElementById("donutAfterVal");
    const targetValEl = document.getElementById("donutTargetVal");
    const afterBadgeEl = document.getElementById("donutAfterBadge");
    const afterSubEl = document.getElementById("donutAfterSub");
    const statusEl = document.getElementById("visualizerStatus");
    const legendEl = document.getElementById("donutLegend");
    if (!beforeSvg || !afterSvg) return;

    const sym = getCurrencySymbol();
    const cx = 72, cy = 72, R = 70, r = 46;

    let beforeItems = [];
    let totalBeforeVal = 0;
    if (Array.isArray(holdingsData)) {
        holdingsData.forEach((h, idx) => {
            let v = parseFloat(h.v);
            if ((isNaN(v) || v <= 0) && isSharesInputMode()) {
                const p = parseFloat(h.p) || 0;
                const q = parseFloat(h.q) || 0;
                if (p > 0 && q > 0) v = p * q;
            }
            const val = (!isNaN(v) && v > 0) ? v : 0;
            const ticker = formatDonutTicker(h.t, idx);
            const color = getHoldingColor(idx);
            beforeItems.push({
                index: idx,
                ticker,
                val,
                color,
                targetWeight: parseFloat(h.w) || 0
            });
            totalBeforeVal += val;
        });
    }

    let afterItems = [];
    let totalAfterVal = 0;
    let targetItems = [];
    let totalTargetVal = 0;
    let showTargetRing = false;
    const res = lastComputedRebalanceResult;

    if (res && Array.isArray(res.assets) && res.assets.length > 0) {
        totalAfterVal = res.new_folio_value || 0;
        res.assets.forEach((a, idx) => {
            const initialVal = a.value !== undefined ? a.value : (a.val || 0);
            const finalVal = Math.max(0, initialVal + (a.cut || 0));
            const assetIdx = a.origIndex !== undefined ? a.origIndex : idx;
            const color = getHoldingColor(assetIdx);
            const rawTarget = a.raw_targ_weight !== undefined
                ? a.raw_targ_weight
                : (a.targ_weight || 0);
            afterItems.push({
                index: assetIdx,
                ticker: formatDonutTicker(a.name, assetIdx),
                val: finalVal,
                color,
                targetWeight: rawTarget * 100,
                cut: a.cut || 0
            });
        });
        const isBal = res.isPortfolioBalanced !== undefined
            ? Boolean(res.isPortfolioBalanced)
            : (
                !res.isThresholdWarning &&
                (res.next_deposit === undefined ||
                 res.next_deposit <= 0.005)
            );
        showTargetRing = !isBal;
        if (showTargetRing) {
            const extraNeeded =
                res.next_deposit > 0.005 ? res.next_deposit : 0;
            totalTargetVal = Math.max(0, totalAfterVal + extraNeeded);
            res.assets.forEach((a, idx) => {
                const assetIdx =
                    a.origIndex !== undefined ? a.origIndex : idx;
                const color = getHoldingColor(assetIdx);
                const rawTarget = a.raw_targ_weight !== undefined
                    ? a.raw_targ_weight
                    : (a.targ_weight || 0);
                const normW = a.targ_weight || 0;
                targetItems.push({
                    index: assetIdx,
                    ticker: formatDonutTicker(a.name, assetIdx),
                    val: normW * totalTargetVal,
                    color,
                    targetWeight: rawTarget * 100,
                    cut: 0
                });
            });
        }
        if (afterBadgeEl) afterBadgeEl.innerText = "Projected";
        if (afterSubEl) afterSubEl.innerText = "New Total";
        if (statusEl) {
            if (isBal) {
                statusEl.className = "visualizer-status-pill balanced";
                statusEl.innerText = "Target Reached ✓";
            } else if (res.next_deposit > 0.005) {
                const isWhole =
                    typeof isWholeRoundingEnabled === "function" &&
                    isWholeRoundingEnabled();
                const needAmt = isWhole
                    ? Math.round(res.next_deposit).toLocaleString("en-US")
                    : res.next_deposit.toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                    });
                statusEl.className = "visualizer-status-pill needed";
                statusEl.innerText =
                    `+${sym}${needAmt} more to reach target`;
            } else {
                statusEl.className = "visualizer-subtitle";
                statusEl.innerText = "Current vs Projected vs Target";
            }
        }
    } else {
        const depEl = document.getElementById("deposit");
        const rawDep = depEl ? parseFloat(depEl.value) : NaN;
        const hasFn = typeof getSignedCapitalAmount === "function";
        const dep = !isNaN(rawDep) && hasFn
            ? getSignedCapitalAmount(rawDep)
            : (rawDep || 0);
        totalAfterVal = Math.max(0, totalBeforeVal + dep);
        let sumTargetW = 0;
        beforeItems.forEach((b) => { sumTargetW += b.targetWeight; });

        beforeItems.forEach((b) => {
            const normW = sumTargetW > 0 ? (b.targetWeight / sumTargetW) : 0;
            const projectedVal = totalAfterVal * normW;
            afterItems.push({
                index: b.index,
                ticker: b.ticker,
                val: projectedVal,
                color: b.color,
                targetWeight: b.targetWeight,
                cut: projectedVal - b.val
            });
        });
        if (afterBadgeEl) afterBadgeEl.innerText = "Target Preview";
        if (afterSubEl) afterSubEl.innerText = "Projected";
        if (statusEl) {
            statusEl.className = "visualizer-subtitle";
            statusEl.innerText = "Current vs Target Preview";
        }
    }

    if (beforeValEl) {
        beforeValEl.innerText =
            `${sym}${formatCompactCurrency(totalBeforeVal)}`;
    }
    if (afterValEl) {
        afterValEl.innerText =
            `${sym}${formatCompactCurrency(totalAfterVal)}`;
    }

    renderDonutSvg(beforeSvg, beforeItems, totalBeforeVal, cx, cy, R, r);
    renderDonutSvg(afterSvg, afterItems, totalAfterVal, cx, cy, R, r);

    if (rowWrap && rowWrap.classList) {
        rowWrap.classList.toggle("has-target", showTargetRing);
    }
    if (showTargetRing) {
        if (targetArrow) targetArrow.style.display = "";
        if (targetCard) targetCard.style.display = "";
        if (targetValEl) {
            targetValEl.innerText =
                `${sym}${formatCompactCurrency(totalTargetVal)}`;
        }
        renderDonutSvg(
            targetSvg, targetItems, totalTargetVal, cx, cy, R, r
        );
    } else {
        if (targetArrow) targetArrow.style.display = "none";
        if (targetCard) targetCard.style.display = "none";
        if (targetSvg) targetSvg.innerHTML = "";
    }

    renderDonutLegend(legendEl, beforeItems);

    if (
        activeDonutPinnedIndex !== null &&
        holdingsData &&
        holdingsData[activeDonutPinnedIndex]
    ) {
        highlightDonutAsset(activeDonutPinnedIndex);
    }
}

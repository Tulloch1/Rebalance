function setCalcButtonUpToDate(isUpToDate) {
    const btn = document.getElementById("btnCalc");
    if (!btn) return;
    const textEl = document.getElementById("btnCalcText");
    const iconEl = document.getElementById("btnCalcIcon");
    if (isUpToDate) {
        btn.classList.add("btn-up-to-date");
        if (textEl) {
            textEl.textContent = "Allocations Up to Date";
        }
        if (iconEl) {
            iconEl.innerHTML =
                `<polyline points="20 6 9 17 4 12"></polyline>`;
        }
    } else {
        btn.classList.remove("btn-up-to-date");
        if (textEl) {
            textEl.textContent = "Calculate Allocation";
        }
        if (iconEl) {
            iconEl.innerHTML =
                `<line x1="5" y1="12" x2="19" y2="12"></line>` +
                `<polyline points="12 5 19 12 12 19"></polyline>`;
        }
    }
}

let reactiveCalcTimer = null;

function scheduleReactiveCalculation() {
    if (typeof isOnboardingOpen === "function" && isOnboardingOpen()) return;
    if (typeof window === "undefined" || window.innerWidth < 900) return;
    if (reactiveCalcTimer) {
        clearTimeout(reactiveCalcTimer);
        reactiveCalcTimer = null;
    }
    reactiveCalcTimer = setTimeout(() => {
        const depEl = document.getElementById("deposit");
        if (!depEl) return;
        const depStr = depEl.value.trim();
        const compEl = document.getElementById("completeRebalance");
        const isComplete = compEl ? compEl.checked : false;
        if (!isComplete && depStr === "") return;
        const depVal = parseFloat(depStr);
        if (!isComplete && (isNaN(depVal) || depVal <= 0)) return;

        let totalWeight = 0;
        if (Array.isArray(holdingsData)) {
            holdingsData.forEach((h) => {
                const w = parseFloat(h.w);
                if (!isNaN(w) && w > 0) totalWeight += w;
            });
        }
        if (totalWeight <= 0) return;

        const btnCalc = document.getElementById("btnCalc");
        if (
            btnCalc &&
            (btnCalc.disabled || btnCalc.classList.contains("disabled"))
        ) {
            return;
        }

        calculateRebalance(true);
    }, 80);
}

// --- Core Algorithm (Ported directly from dynaReb.c with dynamic minBuy) ---
function calculateRebalance(isAuto = false) {
    const btnCalc = document.getElementById("btnCalc");
    if (
        btnCalc &&
        (btnCalc.disabled || btnCalc.classList.contains("disabled"))
    ) {
        return;
    }
    clearError();

    const isComplete = document.getElementById("completeRebalance")
        ? document.getElementById("completeRebalance").checked
        : false;
    sanitizeDepositInput();
    const depositInput = document.getElementById("deposit").value.trim();
    const rawAmount = parseFloat(depositInput);
    let added = 0;

    if (isComplete) {
        added =
            depositInput === "" || isNaN(rawAmount)
                ? 0
                : getSignedCapitalAmount(rawAmount);
    } else {
        if (depositInput === "" || isNaN(rawAmount) || rawAmount < 0) {
            setCalcButtonUpToDate(false);
            if (!isAuto) {
                showError(
                    "Please enter a valid deposit or withdrawal amount.",
                );
            }
            return;
        }
        added = getSignedCapitalAmount(rawAmount);
    }

    const minBuyInput = document.getElementById("minBuy").value.trim();
    let minBuy = parseFloat(minBuyInput);
    if (minBuyInput === "" || isNaN(minBuy) || minBuy < 0) {
        minBuy = 0;
    }

    if (
        !isComplete &&
        (isNaN(added) ||
            added === 0 ||
            (minBuy > 0 && Math.abs(added) < minBuy))
    ) {
        return;
    }

    let validHoldings = [];
    let holdingErrors = [];
    let hasInvalidRow = false;
    let totalWeightInput = 0;
    const isShares = isSharesInputMode();

    for (let i = 0; i < holdingsData.length; i++) {
        const h = holdingsData[i];
        const ticker = (h.t || "").trim();
        const rawVal =
            h.v !== undefined && h.v !== null ? String(h.v).trim() : "";
        const rawWeight =
            h.w !== undefined && h.w !== null ? String(h.w).trim() : "";
        const rawPrice =
            h.p !== undefined && h.p !== null ? String(h.p).trim() : "";
        const rawQty =
            h.q !== undefined && h.q !== null ? String(h.q).trim() : "";

        const value = parseFloat(h.v);
        const weight = parseFloat(h.w);
        const price = parseFloat(h.p);
        const qty = parseFloat(h.q);

        if (isShares) {
            if (
                ticker === "" &&
                (rawPrice === "" || isNaN(price)) &&
                (rawQty === "" || isNaN(qty)) &&
                (rawWeight === "" || isNaN(weight))
            ) {
                continue;
            }
        } else {
            if (
                ticker === "" &&
                (rawVal === "" || isNaN(value)) &&
                (rawWeight === "" || isNaN(weight))
            ) {
                continue;
            }
        }

        if (!isNaN(weight) && weight > 0) {
            totalWeightInput += weight;
        }

        let invalidFields = [];
        if (ticker === "") {
            invalidFields.push("asset name");
        }

        if (isShares) {
            if (rawPrice === "" || isNaN(price) || price < 0) {
                invalidFields.push("share price");
            }
            if (rawQty === "" || isNaN(qty) || qty < 0) {
                invalidFields.push("quantity");
            }
        } else {
            if (rawVal === "" || isNaN(value) || value < 0) {
                invalidFields.push("value");
            }
        }

        if (rawWeight === "" || isNaN(weight) || weight < 0) {
            invalidFields.push("weight");
        }

        if (invalidFields.length > 0) {
            hasInvalidRow = true;
            if (!isAuto) {
                let fieldMsg = "";
                if (invalidFields.length === 1) {
                    fieldMsg =
                        `Please fill in a valid ${invalidFields[0]} for ` +
                        `holding #${i + 1}.`;
                } else if (invalidFields.length === 2) {
                    fieldMsg =
                        `Please fill in a valid ${invalidFields[0]} and ` +
                        `${invalidFields[1]} for holding #${i + 1}.`;
                } else {
                    const allButLast = invalidFields.slice(0, -1).join(", ");
                    const last = invalidFields[invalidFields.length - 1];
                    fieldMsg =
                        `Please fill in valid ${allButLast} and ${last} ` +
                        `values for holding #${i + 1}.`;
                }
                holdingErrors.push(fieldMsg);
            }
            continue;
        }

        const calculatedHoldingValue = isShares ? price * qty : value;

        validHoldings.push({
            name: ticker.toUpperCase(),
            value: calculatedHoldingValue,
            targ_weight: weight / 100.0,
            sharePrice: isShares ? price : parseFloat(h.p) || null,
            currentShares: isShares ? qty : parseFloat(h.q) || null,
            origIndex: i,
        });
    }

    if (isAuto && hasInvalidRow) {
        setCalcButtonUpToDate(false);
        return;
    }

    let allErrors = [];
    const roundedWeight = Math.round(totalWeightInput * 10) / 10;
    if (roundedWeight > 100) {
        allErrors.push(
            `Total target weights exceed 100% (currently ` +
                `${roundedWeight}%). Please adjust weights to 100%.`,
        );
    }
    if (!isAuto && holdingErrors.length > 0) {
        allErrors.push(...holdingErrors);
    }

    if (allErrors.length > 0) {
        setCalcButtonUpToDate(false);
        if (!isAuto) {
            showError(allErrors);
        }
        return;
    }

    if (
        typeof checkDuplicateHoldings === "function" &&
        typeof isAllowDuplicatesEnabled === "function" &&
        !isAllowDuplicatesEnabled()
    ) {
        const dup = checkDuplicateHoldings();
        if (dup) {
            setCalcButtonUpToDate(false);
            return;
        }
    }

    if (validHoldings.length === 0) {
        setCalcButtonUpToDate(false);
        if (!isAuto) {
            showError(
                isShares
                    ? "Please add at least one holding with ticker, " +
                        "share price, quantity, and target weight."
                    : "Please add at least one holding with ticker, " +
                        "value, and target weight.",
            );
        }
        return;
    }

    let curr_folio_value = 0;
    for (let h of validHoldings) {
        curr_folio_value += h.value;
    }

    if (added < 0 && Math.abs(added) > curr_folio_value + 0.0001) {
        setCalcButtonUpToDate(false);
        if (!isAuto) {
            showError(
                `Withdrawal amount cannot exceed total portfolio value ` +
                    `($${curr_folio_value.toFixed(2)}).`,
            );
        }
        return;
    }

    let totalWeight = 0;
    for (let h of validHoldings) {
        totalWeight += h.targ_weight;
    }

    if (isComplete && Math.abs(totalWeight - 1.0) > 0.005) {
        setCalcButtonUpToDate(false);
        if (!isAuto) {
            showError(
                `Target weights must sum to 100% to perform a Complete ` +
                    `Rebalance (currently ${(totalWeight * 100).toFixed(1)}%).`,
            );
        }
        return;
    }

    const isNormalized =
        !isComplete && totalWeight > 0.001 && totalWeight < 0.995;
    if (isNormalized) {
        const normFactor = 1.0 / totalWeight;
        validHoldings.forEach((h) => {
            h.raw_targ_weight = h.targ_weight;
            h.targ_weight = h.targ_weight * normFactor;
        });
    } else {
        validHoldings.forEach((h) => {
            h.raw_targ_weight = h.targ_weight;
        });
    }

    if (isShares && !isFractionalSharesEnabled() && !isComplete) {
        const validSharePrices = validHoldings
            .map((h) => h.sharePrice)
            .filter((p) => typeof p === "number" && !isNaN(p) && p > 0);
        if (validSharePrices.length > 0) {
            const lowestSharePrice = Math.min(...validSharePrices);
            if (Math.abs(added) < lowestSharePrice) {
                setCalcButtonUpToDate(false);
                if (!isAuto) {
                    showError(
                        "Transaction amount less than lowest share price, " +
                            "no transactions could be completed.",
                    );
                }
                return;
            }
        }
    }

    const res = isComplete
        ? runCompleteRebalanceAlgorithm(added, validHoldings, minBuy)
        : runDynaRebAlgorithm(added, validHoldings, minBuy);

    if (isWholeRoundingEnabled()) {
        applyWholeDollarRounding(res.assets, added, isComplete);
    }

    let leftoverCash = 0;
    let hasWholeShareLeftover = false;

    if (isShares) {
        const isFrac = isFractionalSharesEnabled();
        if (isFrac) {
            res.assets.forEach((a) => {
                if (a.sharePrice && a.sharePrice > 0) {
                    if (a.cut > 0.005) {
                        const rawShares = a.cut / a.sharePrice;
                        a.shareQty = cleanShareQuantity(rawShares);
                    } else if (a.cut < -0.005) {
                        const rawShares = Math.abs(a.cut) / a.sharePrice;
                        a.shareQty = -cleanShareQuantity(rawShares);
                    } else {
                        a.shareQty = 0;
                    }
                } else {
                    a.shareQty = 0;
                }
            });
        } else {
            if (!isComplete && res.added < 0) {
                // Case 1: Dynamic Withdrawal in Whole Shares Mode
                let cashRaised = 0;
                res.assets.forEach((a) => {
                    if (a.sharePrice && a.sharePrice > 0 && a.cut < -0.005) {
                        const whole = Math.floor(
                            (Math.abs(a.cut) + 1e-7) / a.sharePrice
                        );
                        a.shareQty = -whole;
                        a.cut = -Math.round(whole * a.sharePrice * 100) / 100;
                        cashRaised += Math.abs(a.cut);
                    } else {
                        a.shareQty = 0;
                        a.cut = 0;
                    }
                });

                let poolNeeded = Math.round(
                    (Math.abs(res.added) - cashRaised) * 100
                ) / 100;

                while (poolNeeded > 0.005) {
                    const candidates = res.assets
                        .filter(
                            (a) =>
                                a.sharePrice &&
                                a.sharePrice > 0 &&
                                poolNeeded >= a.sharePrice &&
                                (a.shareQty || 0) +
                                    Math.round(a.value / a.sharePrice) >= 1
                        )
                        .map((a) => {
                            const cur = (a.value || 0) + (a.cut || 0);
                            const targ =
                                (a.targ_weight || 0) *
                                (res.new_folio_value || 0);
                            return { asset: a, surplus: cur - targ };
                        })
                        .sort((x, y) => y.surplus - x.surplus);

                    if (candidates.length === 0) break;

                    const best = candidates[0].asset;
                    best.shareQty = (best.shareQty || 0) - 1;
                    const price = best.sharePrice;
                    best.cut =
                        Math.round(((best.cut || 0) - price) * 100) / 100;
                    poolNeeded = Math.round((poolNeeded - price) * 100) / 100;
                }

                leftoverCash = Math.max(0, poolNeeded);
                if (leftoverCash > 0.005) {
                    hasWholeShareLeftover = true;
                }
            } else if (isComplete) {
                // Case 2: Complete Rebalance in Whole Shares Mode
                let totalCashFromSells = 0;
                res.assets.forEach((a) => {
                    if (a.sharePrice && a.sharePrice > 0 && a.cut < -0.005) {
                        const whole = Math.floor(
                            (Math.abs(a.cut) + 1e-7) / a.sharePrice
                        );
                        a.shareQty = -whole;
                        a.cut = -Math.round(whole * a.sharePrice * 100) / 100;
                        totalCashFromSells += Math.abs(a.cut);
                    } else if (a.cut <= 0.005) {
                        a.shareQty = 0;
                        a.cut = 0;
                    }
                });

                let cashAvailableToBuy = Math.round(
                    (res.added + totalCashFromSells) * 100
                ) / 100;
                let totalSpentOnBuys = 0;

                res.assets.forEach((a) => {
                    if (a.sharePrice && a.sharePrice > 0 && a.cut > 0.005) {
                        if (cashAvailableToBuy <= 0) {
                            a.shareQty = 0;
                            a.cut = 0;
                        } else {
                            const maxSpend = Math.max(
                                0,
                                Math.min(
                                    a.cut,
                                    cashAvailableToBuy - totalSpentOnBuys
                                )
                            );
                            const whole = Math.floor(
                                (maxSpend + 1e-7) / a.sharePrice
                            );
                            a.shareQty = whole;
                            a.cut =
                                Math.round(whole * a.sharePrice * 100) / 100;
                            totalSpentOnBuys += a.cut;
                        }
                    }
                });

                let poolLeftover = Math.max(
                    0,
                    Math.round(
                        (cashAvailableToBuy - totalSpentOnBuys) * 100
                    ) / 100
                );

                while (poolLeftover > 0.005) {
                    const candidates = res.assets
                        .filter(
                            (a) =>
                                a.sharePrice &&
                                a.sharePrice > 0 &&
                                poolLeftover >= a.sharePrice
                        )
                        .map((a) => {
                            const cur = (a.value || 0) + (a.cut || 0);
                            const targ =
                                (a.targ_weight || 0) *
                                (res.new_folio_value || 0);
                            return { asset: a, deficit: targ - cur };
                        })
                        .sort((x, y) => y.deficit - x.deficit);

                    if (candidates.length === 0) break;

                    const best = candidates[0].asset;
                    best.shareQty = (best.shareQty || 0) + 1;
                    const price = best.sharePrice;
                    best.cut =
                        Math.round(((best.cut || 0) + price) * 100) / 100;
                    poolLeftover =
                        Math.round((poolLeftover - price) * 100) / 100;
                }

                leftoverCash = Math.max(0, poolLeftover);
                if (leftoverCash > 0.005) {
                    hasWholeShareLeftover = true;
                }
            } else {
                // Case 3: Dynamic Deposit in Whole Shares Mode
                let poolLeftover = 0;
                res.assets.forEach((a) => {
                    if (a.sharePrice && a.sharePrice > 0 && a.cut > 0.005) {
                        const whole = Math.floor(
                            (a.cut + 1e-7) / a.sharePrice
                        );
                        const spent =
                            Math.round(whole * a.sharePrice * 100) / 100;
                        poolLeftover =
                            Math.round(
                                (poolLeftover + (a.cut - spent)) * 100
                            ) / 100;
                        a.shareQty = whole;
                        a.cut = spent;
                    } else {
                        a.shareQty = 0;
                        a.cut = 0;
                    }
                });

                while (poolLeftover > 0.005) {
                    const candidates = res.assets
                        .filter(
                            (a) =>
                                a.sharePrice &&
                                a.sharePrice > 0 &&
                                poolLeftover >= a.sharePrice
                        )
                        .map((a) => {
                            const cur = (a.value || 0) + (a.cut || 0);
                            const targ =
                                (a.targ_weight || 0) *
                                (res.new_folio_value || 0);
                            return { asset: a, deficit: targ - cur };
                        })
                        .sort((x, y) => y.deficit - x.deficit);

                    if (candidates.length === 0) break;

                    const best = candidates[0].asset;
                    best.shareQty = (best.shareQty || 0) + 1;
                    const price = best.sharePrice;
                    best.cut =
                        Math.round(((best.cut || 0) + price) * 100) / 100;
                    poolLeftover =
                        Math.round((poolLeftover - price) * 100) / 100;
                }

                leftoverCash = Math.max(0, poolLeftover);
                if (leftoverCash > 0.005) {
                    hasWholeShareLeftover = true;
                }
            }

            let actualAllocated = 0;
            res.assets.forEach((a) => {
                actualAllocated += a.cut;
            });
            actualAllocated = Math.round(actualAllocated * 100) / 100;
            res.new_folio_value = Math.round(
                (res.curr_folio_value + actualAllocated) * 100
            ) / 100;
        }
    }

    // Populate Graphical Dashboard
    const sym = getCurrencySymbol();
    const isWhole = isWholeRoundingEnabled();
    const fmtMoneyVal = (v) =>
        isWhole
            ? `${sym}${Math.round(Math.abs(v)).toLocaleString("en-US")}`
            : `${sym}${Math.abs(v).toLocaleString("en-US", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
            })}`;

    document.getElementById("statInitial").innerText = fmtMoneyVal(
        res.curr_folio_value,
    );
    const depositStatLabel = document.getElementById("statDepositLabel");
    if (depositStatLabel) {
        depositStatLabel.innerText = res.added < 0 ? "Withdrawal" : "Deposit";
    }
    if (res.added < 0) {
        document.getElementById("statDeposit").innerText =
            `-${fmtMoneyVal(res.added)}`;
    } else {
        document.getElementById("statDeposit").innerText = fmtMoneyVal(
            res.added,
        );
    }
    document.getElementById("statNewTotal").innerText = fmtMoneyVal(
        res.new_folio_value,
    );

    // Threshold warning
    const warnEl = document.getElementById("thresholdWarning");
    if (res.isThresholdWarning) {
        if (isComplete) {
            warnEl.innerHTML =
                "<strong>Transaction Threshold Notice:</strong> Due to your" +
                ` minimum transaction threshold` +
                ` (${sym}${res.minBuy.toFixed(2)}),` +
                " calculations may not lead to perfect portfolio balance," +
                " but have been balanced as close as possible given the" +
                " minimum transaction.";
        } else {
            const actionText =
                res.added < 0
                    ? "withdrawal taken from"
                    : "deposit allocated to";
            const dirText = res.added < 0 ? "overweight" : "underweight";
            warnEl.innerHTML =
                "<strong>Transaction Threshold Notice:</strong> All potential" +
                ` allocations were below your minimum transaction threshold` +
                ` (${sym}${res.minBuy.toFixed(2)}). Entire ${actionText} the` +
                ` most ${dirText} holding.`;
        }
        warnEl.style.display = "block";
    } else {
        warnEl.style.display = "none";
    }

    // Normalization Notice
    const normNotice = document.getElementById("normNotice");
    if (normNotice) {
        if (isNormalized) {
            const twPct = (totalWeight * 100).toFixed(1);
            normNotice.innerHTML =
                `<strong>Target Weighting Notice:</strong> Target weights ` +
                `sum to ${twPct}%. Before and after percentages are ` +
                `displayed relative to your ${twPct}% target allocation.`;
            normNotice.style.display = "block";
        } else {
            normNotice.style.display = "none";
        }
    }

    // Allocation Cards with Comparative Progress Bars
    const allocList = document.getElementById("allocationList");
    allocList.innerHTML = "";

    if (isShares && !isFractionalSharesEnabled() && hasWholeShareLeftover) {
        const leftoverTile = document.createElement("div");
        leftoverTile.className = "allocation-item leftover-tile";
        leftoverTile.id = "leftoverTile";
        const leftoverSub =
            res.added < 0 ? "Unallocated withdrawal" : "Unallocated deposit";
        const leftoverWord = res.added < 0 ? "withdrawal" : "deposit";
        leftoverTile.innerHTML = `
            <div class="leftover-tile-top">
                <div class="leftover-identity">
                    <div class="leftover-icon-wrap">
                        <svg viewBox="0 0 24 24" fill="none"
                            stroke="currentColor" stroke-width="2"
                            stroke-linecap="round"
                            stroke-linejoin="round">
                            <circle cx="12" cy="12" r="10"></circle>
                            <path
                                d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8">
                            </path>
                            <path d="M12 18V6"></path>
                        </svg>
                    </div>
                    <div class="leftover-meta">
                        <span class="leftover-title">Cash Leftover</span>
                        <span class="leftover-sub">${leftoverSub}</span>
                    </div>
                </div>
                <div class="allocation-tag-wrap">
                    <span class="cut-badge leftover">
                        ${sym}${leftoverCash.toFixed(2)}
                    </span>
                </div>
            </div>
            <div class="leftover-note shares-whole-warning"
                id="sharesWholeWarning">
                <strong>Notice:</strong> Due to transactions being done in ` +
                `whole shares, not all of the ${leftoverWord} ` +
                `could be allocated.
            </div>
        `;
        allocList.appendChild(leftoverTile);
    }

    res.assets.forEach((a, aIdx) => {
        const item = document.createElement("div");
        const isSell = a.cut < -0.005;
        const isBuy = a.cut > 0.005;
        const isHold = !isSell && !isBuy;

        item.className =
            `allocation-item ${isBuy ? "has-cut" : ""} ` +
            `${isSell ? "has-sell" : ""}`.trim();

        const initialAssetVal = a.value;
        const newAssetVal = a.value + a.cut;

        const scaleFactor = isNormalized ? totalWeight : 1.0;
        const initialPct =
            res.curr_folio_value > 0
                ? (initialAssetVal / res.curr_folio_value) * 100 * scaleFactor
                : 0;
        const newPct =
            res.new_folio_value > 0
                ? (newAssetVal / res.new_folio_value) * 100 * scaleFactor
                : 0;
        const targetPct =
            (a.raw_targ_weight !== undefined
                ? a.raw_targ_weight
                : a.targ_weight) * 100;

        const fmtCutStr = isWhole
            ? Math.round(Math.abs(a.cut)).toLocaleString("en-US")
            : Math.abs(a.cut).toFixed(2);
        const fmtInitStr = isWhole
            ? Math.round(initialAssetVal).toLocaleString("en-US")
            : initialAssetVal.toFixed(2);
        const fmtNewStr = isWhole
            ? Math.round(newAssetVal).toLocaleString("en-US")
            : newAssetVal.toFixed(2);

        let badgeHtml = "";
        if (isSell) {
            const moneyStr = `SELL -${sym}${fmtCutStr}`;
            if (isShares && a.shareQty && a.shareQty !== 0) {
                badgeHtml = formatSharePillHtml(a.shareQty, true, moneyStr);
            } else {
                badgeHtml = `<span class="cut-badge sell">${moneyStr}</span>`;
            }
        } else if (isBuy) {
            const moneyStr = `${isComplete ? "BUY " : ""}+${sym}${fmtCutStr}`;
            if (isShares && a.shareQty && a.shareQty > 0) {
                badgeHtml = formatSharePillHtml(a.shareQty, false, moneyStr);
            } else {
                badgeHtml = `<span class="cut-badge">${moneyStr}</span>`;
            }
        } else {
            badgeHtml =
                `<span class="cut-badge zero">${isComplete ? "HOLD " : ""}` +
                `${sym}${isWhole ? "0" : "0.00"}</span>`;
        }

        const legendColor = isSell ? "#FF7B7B" : "var(--accent)";
        const minInitPct = Math.min(initialPct, 100);
        const minNewPct = Math.min(newPct, 100);
        const minTargPct = Math.min(targetPct, 100);
        const initPctFmt = initialPct.toFixed(1);
        const newPctFmt = newPct.toFixed(1);
        const targPctFmt = targetPct.toFixed(1);
        const sellBg =
            isSell ? "background: rgba(255, 92, 92, 0.35);" : "";

        const dotColor = getHoldingColor(
            a.origIndex !== undefined ? a.origIndex : aIdx
        );
        const dotHtml =
            `<span class="holding-color-dot" ` +
            `style="background: ${dotColor};"></span>`;

        item.innerHTML = `
                    <div class="allocation-item-top">
                        <div class="asset-identity">
                            <span class="ticker-badge">
                                ${dotHtml}${a.name}
                            </span>
                            <div class="asset-details">
                                <span class="asset-val-preview">
                                    ${sym}${fmtInitStr} →
                                    <strong>${sym}${fmtNewStr}</strong>
                                </span>
                            </div>
                        </div>
                        <div class="allocation-tag-wrap">
                            ${badgeHtml}
                        </div>
                    </div>

                    <!-- Comparative Progress Bar -->
                    <div class="allocation-progress-container">
                        <div class="allocation-progress-track">
                            <div class="alloc-bar-start"
                                style="width: ${minInitPct}%; ${sellBg}"></div>
                            <div class="alloc-bar-new"
                                style="width: ${minNewPct}%;"></div>
                            <div class="alloc-target-marker"
                                style="left: ${minTargPct}%;"
                                title="Target: ${targPctFmt}%"></div>
                        </div>
                        <div class="allocation-progress-legend">
                            <span>Before: ` +
                                `<strong>${initPctFmt}%</strong> → ` +
                                `After: <strong style="color: ` +
                                `${legendColor};">${newPctFmt}%` +
                                `</strong></span>
                            <span>Target: <strong>${targPctFmt}%</strong></span>
                        </div>
                    </div>
                `;
        allocList.appendChild(item);
    });

    // Status Pills
    const isPortfolioBalanced =
        !res.isThresholdWarning && (isComplete || res.next_deposit <= 0.005);
    const pillUnderweight = document.getElementById("pillUnderweight");
    const pillOverweight = document.getElementById("pillOverweight");
    const pillBalanced = document.getElementById("pillBalanced");

    if (isPortfolioBalanced) {
        pillUnderweight.style.display = "none";
        pillOverweight.style.display = "none";
        pillBalanced.className = "info-pill balanced";
        pillBalanced.innerHTML = `<strong>Portfolio Balanced ✓</strong>`;
    } else {
        pillUnderweight.style.display = "";
        pillOverweight.style.display = "";
        document.getElementById("valUnderweight").innerText = res.underweight
            ? res.underweight.name
            : "-";
        document.getElementById("valOverweight").innerText = res.overweight
            ? res.overweight.name
            : "-";
        pillBalanced.className = "info-pill";
        const balAmt = isWhole
            ? Math.round(res.next_deposit).toLocaleString("en-US")
            : res.next_deposit.toFixed(2);
        pillBalanced.innerHTML =
            `<span>Needed to Balance:</span> <strong>${sym}${balAmt}</strong>`;
    }

    // Broker Order Ticket & Results Display
    document.getElementById("outputArea").innerText = res.rawOutput;
    const resSec = document.getElementById("resultsSection");
    if (resSec) resSec.style.display = "block";
    const resPh = document.getElementById("resultsPlaceholder");
    if (resPh) resPh.style.display = "none";
    if (
        typeof window !== "undefined" &&
        window.innerWidth < 900 &&
        resSec &&
        resSec.scrollIntoView
    ) {
        resSec.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    res.isPortfolioBalanced = isPortfolioBalanced;
    renderDonutCharts(res);
    setCalcButtonUpToDate(true);
}

function runCompleteRebalanceAlgorithm(added, holdings, minBuy = 0) {
    const MIN_BUY = typeof minBuy === "number" && !isNaN(minBuy) ? minBuy : 0;
    let curr_folio_value = 0;
    for (let h of holdings) {
        curr_folio_value += h.value;
    }

    let new_folio_value = curr_folio_value + added;

    let assets = holdings.map((h, hIdx) => {
        const target_val = h.targ_weight * new_folio_value;
        const ideal_cut = target_val - h.value;
        return {
            name: h.name,
            value: h.value,
            targ_weight: h.targ_weight,
            raw_targ_weight:
                h.raw_targ_weight !== undefined
                    ? h.raw_targ_weight
                    : h.targ_weight,
            sharePrice:
                typeof h.sharePrice === "number" && !isNaN(h.sharePrice)
                    ? h.sharePrice
                    : null,
            target_val: target_val,
            ideal_cut: ideal_cut,
            cut: 0,
            action: "HOLD",
            origIndex: h.origIndex !== undefined ? h.origIndex : hIdx,
        };
    });

    let total_sold = 0;
    let sell_candidates = assets.filter((a) => a.ideal_cut < -0.005);
    let isThresholdWarning = false;

    if (sell_candidates.length > 0) {
        if (MIN_BUY <= 0) {
            for (let a of sell_candidates) {
                a.cut = a.ideal_cut;
                a.action = "SELL";
                total_sold += Math.abs(a.cut);
            }
        } else {
            let eligible_sells = sell_candidates.filter(
                (a) => Math.abs(a.ideal_cut) >= MIN_BUY,
            );
            let ineligible_sells = sell_candidates.filter(
                (a) => Math.abs(a.ideal_cut) < MIN_BUY,
            );

            if (eligible_sells.length === 0) {
                // All candidate sells are below MIN_BUY
                let total_ideal_sold = sell_candidates.reduce(
                    (sum, a) => sum + Math.abs(a.ideal_cut),
                    0,
                );
                let most_overweight_seller = sell_candidates[0];
                for (let a of sell_candidates) {
                    if (a.ideal_cut < most_overweight_seller.ideal_cut) {
                        most_overweight_seller = a;
                    }
                }
                for (let a of sell_candidates) {
                    a.cut = 0;
                    a.action = "HOLD";
                }
                if (total_ideal_sold >= MIN_BUY) {
                    most_overweight_seller.cut = -total_ideal_sold;
                    most_overweight_seller.action = "SELL";
                    total_sold = total_ideal_sold;
                    isThresholdWarning = true;
                } else if (added < 0) {
                    // Making a withdrawal: total sold must at least fund the
                    // withdrawal
                    const W = Math.abs(added);
                    const sell_amount = Math.max(MIN_BUY, W);
                    most_overweight_seller.cut = -sell_amount;
                    most_overweight_seller.action = "SELL";
                    total_sold = sell_amount;
                    isThresholdWarning = true;
                } else {
                    // Candidate sells < MIN_BUY and no withdrawal to force
                    // selling:
                    // Sells cannot reach minimum transaction, so hold
                    total_sold = 0;
                    isThresholdWarning = true;
                }
            } else if (ineligible_sells.length > 0) {
                // Some candidate sells are below MIN_BUY
                let ineligible_sell_sum = 0;
                for (let a of ineligible_sells) {
                    a.cut = 0;
                    a.action = "HOLD";
                    ineligible_sell_sum += Math.abs(a.ideal_cut);
                }

                let most_overweight_eligible_seller = eligible_sells[0];
                for (let a of eligible_sells) {
                    if (
                        a.ideal_cut < most_overweight_eligible_seller.ideal_cut
                    ) {
                        most_overweight_eligible_seller = a;
                    }
                }

                for (let a of eligible_sells) {
                    if (a === most_overweight_eligible_seller) {
                        a.cut = a.ideal_cut - ineligible_sell_sum;
                    } else {
                        a.cut = a.ideal_cut;
                    }
                    a.action = "SELL";
                    total_sold += Math.abs(a.cut);
                }
                isThresholdWarning = true;
            } else {
                // All candidate sells are >= MIN_BUY
                for (let a of sell_candidates) {
                    a.cut = a.ideal_cut;
                    a.action = "SELL";
                    total_sold += Math.abs(a.cut);
                }
            }
        }
    }

    const total_funds_available = Math.max(0, total_sold + added);
    let candidates = assets.filter((a) => a.ideal_cut > 0.005);
    let total_bought = 0;

    if (candidates.length > 0 && total_funds_available > 0.005) {
        if (MIN_BUY <= 0) {
            for (let a of candidates) {
                a.cut = a.ideal_cut;
                a.action = "BUY";
                total_bought += a.cut;
            }
        } else {
            let eligible = candidates.filter((a) => a.ideal_cut >= MIN_BUY);
            let ineligible = candidates.filter((a) => a.ideal_cut < MIN_BUY);

            if (eligible.length === 0) {
                // All candidate buys are below MIN_BUY:
                // Allocate all funds to the single most underweight holding
                let most_underweight = candidates[0];
                for (let a of candidates) {
                    if (a.ideal_cut > most_underweight.ideal_cut) {
                        most_underweight = a;
                    }
                }
                most_underweight.cut = total_funds_available;
                most_underweight.action = "BUY";
                total_bought = total_funds_available;
                isThresholdWarning = true;

                // If more money is needed to meet a minimum buy, take it from
                // assets being sold down
                // distributed proportionally based on each holding's target
                // weight so all sold holdings remain equal distance from
                // balance
                if (most_underweight.cut < MIN_BUY) {
                    let shortfall = MIN_BUY - most_underweight.cut;
                    let selling_assets = assets.filter(
                        (a) => a.action === "SELL",
                    );

                    if (selling_assets.length > 0) {
                        let extra_sold = 0;
                        let available_sellers = selling_assets.filter(
                            (s) => s.value + s.cut > 0.001,
                        );
                        while (
                            shortfall > 0.0001 &&
                            available_sellers.length > 0
                        ) {
                            let total_sellers_weight = available_sellers.reduce(
                                (sum, s) => sum + s.targ_weight,
                                0,
                            );
                            let progress = false;
                            let current_shortfall = shortfall;
                            for (let s of available_sellers) {
                                let weight_fraction =
                                    total_sellers_weight > 0
                                        ? s.targ_weight / total_sellers_weight
                                        : 1 / available_sellers.length;
                                let share = current_shortfall * weight_fraction;
                                let max_extra = s.value + s.cut;
                                let take = Math.min(share, max_extra);
                                if (take > 0.00001) {
                                    s.cut -= take;
                                    shortfall -= take;
                                    extra_sold += take;
                                    progress = true;
                                }
                            }
                            if (!progress) break;
                            available_sellers = selling_assets.filter(
                                (s) => s.value + s.cut > 0.001,
                            );
                        }
                        total_sold += extra_sold;
                        most_underweight.cut += extra_sold;
                        total_bought += extra_sold;
                    }
                }
            } else if (ineligible.length > 0) {
                // Some candidate buys are below MIN_BUY:
                let ineligible_sum = 0;
                for (let a of ineligible) {
                    a.cut = 0;
                    a.action = "HOLD";
                    ineligible_sum += a.ideal_cut;
                }

                // Consolidate into the most underweight eligible holding
                let most_underweight_eligible = eligible[0];
                for (let a of eligible) {
                    if (a.ideal_cut > most_underweight_eligible.ideal_cut) {
                        most_underweight_eligible = a;
                    }
                }

                for (let a of eligible) {
                    if (a === most_underweight_eligible) {
                        a.cut = a.ideal_cut + ineligible_sum;
                    } else {
                        a.cut = a.ideal_cut;
                    }
                    a.action = "BUY";
                    total_bought += a.cut;
                }
                isThresholdWarning = true;
            } else {
                // All candidate buys are >= MIN_BUY
                for (let a of candidates) {
                    a.cut = a.ideal_cut;
                    a.action = "BUY";
                    total_bought += a.cut;
                }
            }
        }
    }

    let underweight = assets[0];
    let overweight = assets[0];
    for (let a of assets) {
        if (a.cut > underweight.cut) underweight = a;
        if (a.cut < overweight.cut) overweight = a;
    }

    let next_deposit = 0;
    if (isThresholdWarning && new_folio_value > 0.005) {
        let max_ratio = 0;
        let max_h = assets[0];
        let min_ratio = Infinity;
        let min_h = assets[0];
        for (let a of assets) {
            const final_val = a.value + a.cut;
            if (a.targ_weight > 0) {
                const ratio = final_val / a.targ_weight;
                if (ratio > max_ratio) {
                    max_ratio = ratio;
                    max_h = a;
                }
                if (ratio < min_ratio) {
                    min_ratio = ratio;
                    min_h = a;
                }
            }
        }
        next_deposit = Math.max(0, max_ratio - new_folio_value);
        underweight = min_h;
        overweight = max_h;
    }

    let out = "";
    out += "----------------------------------------\n";
    out += "      PROPOSED ORDERS: COMPLETE REBALANCE\n";
    out += "----------------------------------------\n";
    out += `Initial Portfolio Value:  ` +
        `$${padLeft(curr_folio_value.toFixed(2), 10)}\n`;
    if (added < 0) {
        out += `Withdrawal Value:         ` +
            `$${padLeft(Math.abs(added).toFixed(2), 10)}\n`;
    } else {
        out += `Deposit Value:            ` +
            `$${padLeft(added.toFixed(2), 10)}\n`;
    }
    out += `Proceeds from Sells:      ` +
        `$${padLeft(total_sold.toFixed(2), 10)}\n`;
    if (added < 0) {
        out += `Re-Allocated to Buys:     ` +
            `$${padLeft(total_bought.toFixed(2), 10)}\n`;
    } else {
        out += `Total Funds Allocated:    ` +
            `$${padLeft(total_bought.toFixed(2), 10)}\n`;
    }
    out += `New Portfolio Value:      ` +
        `$${padLeft(new_folio_value.toFixed(2), 10)}\n`;
    out += "----------------------------------------\n";
    out += "Rebalance Orders:\n";

    if (isThresholdWarning) {
        out += "\n";
        out += "  [WARNING] Purchase Threshold Active.\n";
        out += "  Allocations adjusted to closest balance.\n";
        out += "\n";
    }

    for (let a of assets) {
        if (a.action === "SELL") {
            out +=
                `  ${padRight(a.name, 6)}  SELL    $` +
                `${padLeft(Math.abs(a.cut).toFixed(2), 8)}\n`;
        } else if (a.action === "BUY") {
            out +=
                `  ${padRight(a.name, 6)}  BUY     $` +
                `${padLeft(a.cut.toFixed(2), 8)}\n`;
        } else {
            out +=
                `  ${padRight(a.name, 6)}  HOLD    $` +
                `${padLeft("0.00", 8)}\n`;
        }
    }

    out += "----------------------------------------\n";
    if (isThresholdWarning && next_deposit > 0.005) {
        out += `Most Underweight:  ${underweight.name}\n`;
        out += `Most Overweight:   ${overweight.name}\n`;
        out += `Needed to Balance: $${next_deposit.toFixed(2)}\n`;
    } else {
        out += "Portfolio Status:  Balanced\n";
    }
    out += "----------------------------------------\n";

    return {
        isComplete: true,
        assets,
        curr_folio_value,
        new_folio_value,
        added,
        minBuy: MIN_BUY,
        total_sold,
        total_bought,
        underweight: isThresholdWarning
            ? underweight
            : { name: "None", cut: 0 },
        overweight: isThresholdWarning ? overweight : { name: "None", cut: 0 },
        next_deposit,
        isThresholdWarning,
        rawOutput: out,
    };
}

function runDynaRebAlgorithm(added, holdings, minBuy = 0) {
    const MIN_BUY = typeof minBuy === "number" && !isNaN(minBuy) ? minBuy : 0;
    const NEWLINE = "                                   |\n";

    let assets = holdings.map((h, hIdx) => ({
        name: h.name,
        value: h.value,
        targ_weight: h.targ_weight,
        raw_targ_weight:
            h.raw_targ_weight !== undefined ? h.raw_targ_weight : h.targ_weight,
        sharePrice:
            typeof h.sharePrice === "number" && !isNaN(h.sharePrice)
                ? h.sharePrice
                : null,
        dollars_to_targ: 0,
        cut: 0,
        origIndex: h.origIndex !== undefined ? h.origIndex : hIdx,
    }));

    let curr_folio_value = 0;
    for (let a of assets) {
        curr_folio_value += a.value;
        a.cut = 0;
    }

    if (added < 0) {
        const W = Math.abs(added);
        let new_folio_value = Math.max(0, curr_folio_value - W);

        let r_min = Infinity;
        for (let a of assets) {
            if (a.targ_weight > 0) {
                const r = a.value / a.targ_weight;
                if (r < r_min) r_min = r;
            }
        }
        if (!isFinite(r_min)) r_min = 0;

        const V_bal = r_min;
        const W_bal = Math.max(0, curr_folio_value - V_bal);

        if (W <= W_bal && W_bal > 0.0001) {
            for (let a of assets) {
                const target_at_bal = a.targ_weight * V_bal;
                const excess = Math.max(0, a.value - target_at_bal);
                const sell = (excess / W_bal) * W;
                a.cut = sell > 0.00001 ? -sell : 0;
            }
        } else {
            for (let a of assets) {
                const target_at_new = a.targ_weight * new_folio_value;
                const sell = Math.max(0, a.value - target_at_new);
                a.cut = sell > 0.00001 ? -sell : 0;
            }
        }

        let isWithdrawalThresholdWarning = false;
        if (MIN_BUY > 0) {
            const candidate_sells = assets.filter(
                (a) => Math.abs(a.cut) > 0.005,
            );
            if (candidate_sells.length > 0) {
                const eligible = candidate_sells.filter(
                    (a) => Math.abs(a.cut) >= MIN_BUY,
                );
                const ineligible = candidate_sells.filter(
                    (a) => Math.abs(a.cut) < MIN_BUY,
                );

                if (eligible.length === 0) {
                    // All candidate sells are below MIN_BUY:
                    // Consolidate entire withdrawal W into the single most
                    // overweight holding
                    let most_overweight_asset = candidate_sells[0];
                    for (let a of candidate_sells) {
                        if (
                            Math.abs(a.cut) >
                            Math.abs(most_overweight_asset.cut)
                        ) {
                            most_overweight_asset = a;
                        }
                    }
                    for (let a of assets) {
                        a.cut = 0;
                    }
                    most_overweight_asset.cut = -W;
                    isWithdrawalThresholdWarning = true;
                } else if (ineligible.length > 0) {
                    // Some candidate sells are below MIN_BUY:
                    // Consolidate into the most overweight eligible holding
                    let most_overweight_eligible = eligible[0];
                    for (let a of eligible) {
                        if (
                            Math.abs(a.cut) >
                            Math.abs(most_overweight_eligible.cut)
                        ) {
                            most_overweight_eligible = a;
                        }
                    }
                    let ineligible_sum = 0;
                    for (let a of ineligible) {
                        ineligible_sum += Math.abs(a.cut);
                        a.cut = 0;
                    }
                    most_overweight_eligible.cut -= ineligible_sum;
                    isWithdrawalThresholdWarning = true;
                }
            }
        }

        let max_overweight_ratio = 0;
        let max_holding = assets[0];
        let min_ratio = Infinity;
        let min_holding = assets[0];

        for (let a of assets) {
            const final_val = a.value + a.cut;
            if (a.targ_weight > 0) {
                const ratio = final_val / a.targ_weight;
                if (ratio > max_overweight_ratio) {
                    max_overweight_ratio = ratio;
                    max_holding = a;
                }
                if (ratio < min_ratio) {
                    min_ratio = ratio;
                    min_holding = a;
                }
            }
        }

        let next_deposit = 0;
        if (new_folio_value > 0.005) {
            next_deposit = Math.max(
                0,
                (max_holding.value + max_holding.cut) /
                    max_holding.targ_weight -
                    new_folio_value,
            );
        }

        let out = "";
        out += "----------------------------------------\n";
        out += "     PROPOSED ORDERS: WITHDRAWAL\n";
        out += "----------------------------------------\n";
        out += `Initial Portfolio Value:  ` +
            `$${padLeft(curr_folio_value.toFixed(2), 10)}\n`;
        out += `Withdrawal Value:         ` +
            `$${padLeft(W.toFixed(2), 10)}\n`;
        out += `New Portfolio Value:      ` +
            `$${padLeft(new_folio_value.toFixed(2), 10)}\n`;
        out += "----------------------------------------\n";
        out += "Withdrawal Orders:\n";

        if (isWithdrawalThresholdWarning) {
            out += "\n";
            out += "  [WARNING] All Sells Below Threshold.\n";
            out += "  Entire Withdrawal Taken From Most Overweight.\n";
            out += "\n";
        }

        for (let a of assets) {
            if (a.cut < -0.005) {
                out +=
                    `  ${padRight(a.name, 6)}  SELL    $` +
                    `${padLeft(Math.abs(a.cut).toFixed(2), 8)}\n`;
            } else {
                out +=
                    `  ${padRight(a.name, 6)}  HOLD    $` +
                    `${padLeft("0.00", 8)}\n`;
            }
        }

        out += "----------------------------------------\n";
        if (next_deposit > 0.005) {
            out += `Most Underweight:  ${min_holding.name}\n`;
            out += `Most Overweight:   ${max_holding.name}\n`;
            out += `Needed to Balance: $${next_deposit.toFixed(2)}\n`;
        } else {
            out += "Portfolio Status:  Balanced\n";
        }
        out += "----------------------------------------\n";

        return {
            assets,
            curr_folio_value,
            new_folio_value,
            added,
            minBuy: MIN_BUY,
            underweight: min_holding,
            overweight: max_holding,
            next_deposit: next_deposit,
            isThresholdWarning: isWithdrawalThresholdWarning,
            rawOutput: out,
        };
    }

    let new_folio_value = curr_folio_value + added;

    // goal()
    for (let a of assets) {
        a.dollars_to_targ = a.targ_weight * new_folio_value - a.value;
    }

    function total_gap() {
        let folio_gap = 0;
        for (let a of assets) {
            if (a.dollars_to_targ > 0) {
                folio_gap += a.dollars_to_targ;
            }
        }
        return folio_gap;
    }

    function most_overweight() {
        let max_holding = assets[0];
        for (let a of assets) {
            if (a.dollars_to_targ < max_holding.dollars_to_targ) {
                max_holding = a;
            }
        }
        return max_holding;
    }

    function most_underweight() {
        let min_holding = assets[0];
        for (let a of assets) {
            if (a.dollars_to_targ > min_holding.dollars_to_targ) {
                min_holding = a;
            }
        }
        return min_holding;
    }

    function first_pass_through(folio_gap, addedBudget) {
        let budget = addedBudget;

        for (let a of assets) {
            let pot_cut;
            if (folio_gap > 0) {
                if (a.dollars_to_targ <= 0) {
                    a.cut = 0;
                    continue;
                }
                pot_cut = (a.dollars_to_targ / folio_gap) * addedBudget;
                if (pot_cut >= MIN_BUY) {
                    if (pot_cut > a.dollars_to_targ) {
                        pot_cut = a.dollars_to_targ;
                    }
                    a.cut += pot_cut;
                    a.dollars_to_targ -= pot_cut;
                    budget -= pot_cut;
                }
            } else {
                pot_cut = addedBudget * a.targ_weight;
                a.cut += pot_cut;
                budget -= pot_cut;
            }
        }
        return budget;
    }

    function second_pass_through(folio_gap, budget) {
        let moneyLeft = budget;

        for (let a of assets) {
            let pot_cut;
            if (folio_gap > 0) {
                if (a.dollars_to_targ <= 0) {
                    continue;
                }
                pot_cut = (a.dollars_to_targ / folio_gap) * budget;
                if ((pot_cut >= 0 && a.cut > 0) || pot_cut >= MIN_BUY) {
                    if (pot_cut > a.dollars_to_targ) {
                        pot_cut = a.dollars_to_targ;
                    }
                    a.cut += pot_cut;
                    a.dollars_to_targ -= pot_cut;
                    moneyLeft -= pot_cut;
                }
            } else {
                pot_cut = budget * a.targ_weight;
                a.cut += pot_cut;
                moneyLeft -= pot_cut;
            }
        }

        let underweight = most_underweight();
        if (moneyLeft > 0.005) {
            const activeAssets = assets.filter((a) => a.cut > 0);
            if (activeAssets.length > 0) {
                let best = activeAssets[0];
                for (let a of activeAssets) {
                    if (a.dollars_to_targ > best.dollars_to_targ) {
                        best = a;
                    }
                }
                best.cut += moneyLeft;
            } else {
                underweight.cut += moneyLeft;
            }
        }
    }

    let folio_gap = total_gap();
    let budget = first_pass_through(folio_gap, added);
    let curr_gap = total_gap();
    second_pass_through(curr_gap, budget);

    let underweight = most_underweight();
    let overweight = most_overweight();
    let isThresholdWarning =
        MIN_BUY > 0 &&
        Math.abs(underweight.cut - added) < 0.0001 &&
        assets.length > 0 &&
        added < MIN_BUY;

    let out = "";
    out += "----------------------------------------\n";
    out += "       PROPOSED ORDERS: DEPOSIT\n";
    out += "----------------------------------------\n";
    out += `Initial Portfolio Value:  ` +
        `$${padLeft(curr_folio_value.toFixed(2), 10)}\n`;
    out += `Deposit Value:            ` +
        `$${padLeft(added.toFixed(2), 10)}\n`;
    out += `New Portfolio Value:      ` +
        `$${padLeft(new_folio_value.toFixed(2), 10)}\n`;
    out += "----------------------------------------\n";
    out += "Deposit Allocation:\n";

    if (isThresholdWarning) {
        out += "\n";
        out += "  [WARNING] All Holdings Below Threshold.\n";
        out += `  Allocate $${underweight.cut.toFixed(2)} ` +
            `To: ${underweight.name}\n`;
        out += "\n";
    }

    for (let a of assets) {
        out +=
            `  ${padRight(a.name, 6)}  BUY     $` +
            `${padLeft(a.cut.toFixed(2), 8)}\n`;
    }

    out += "----------------------------------------\n";
    out += `Most Underweight:  ${underweight.name}\n`;
    out += `Most Overweight:   ${overweight.name}\n`;

    let max_holding = overweight;
    let next_deposit =
        max_holding.value / max_holding.targ_weight - new_folio_value;
    if (next_deposit > 0) {
        out += `Needed to Balance: $${next_deposit.toFixed(2)}\n`;
    } else {
        out += "Portfolio Status:  Balanced\n";
    }
    out += "----------------------------------------\n";

    return {
        assets,
        curr_folio_value,
        new_folio_value,
        added,
        minBuy: MIN_BUY,
        underweight,
        overweight,
        next_deposit,
        isThresholdWarning,
        rawOutput: out,
    };
}

if (typeof window !== "undefined") {
    window.openAccountModal = openAccountModal;
    window.closeAccountModal = closeAccountModal;
    window.switchAccountTab = switchAccountTab;
    window.handleAccountBackdropClick = handleAccountBackdropClick;
    window.handleSignInSubmit = handleSignInSubmit;
    window.handleSignUpSubmit = handleSignUpSubmit;
    window.handleSignOut = handleSignOut;
    window.saveSession = saveSession;
    window.clearSession = clearSession;
    window.getSession = getSession;
    window.restoreSession = restoreSession;
    window.onToggleStatusRememberMe = onToggleStatusRememberMe;
    window.updateAccountUI = updateAccountUI;
    window.exportEncryptedBackupData = exportEncryptedBackupData;
    window.importEncryptedBackupData = importEncryptedBackupData;
    window.getCurrentPortfolioState = getCurrentPortfolioState;
    window.loadPortfolioFromState = loadPortfolioFromState;
    window.getCurrentAccount = () => currentAccount;
    window.RebalanceSync = RebalanceSync;
    window.handleGenerateRecoveryKey = handleGenerateRecoveryKey;
    window.copyRecoveryKey = copyRecoveryKey;
    window.downloadRecoveryKit = downloadRecoveryKit;
    window.toggleRecoverySection = toggleRecoverySection;
    window.handleRecoverAccount = handleRecoverAccount;
    window.toggleCleanSlateSection = toggleCleanSlateSection;
    window.resetCleanSlateForm = resetCleanSlateForm;
    window.handleRequestResetCode = handleRequestResetCode;
    window.handleExecuteCleanSlate = handleExecuteCleanSlate;
    window.getStoredAccounts = getStoredAccounts;
    window.setStoredAccounts = setStoredAccounts;
    window.openSettingsModal = openSettingsModal;
    window.closeSettingsModal = closeSettingsModal;
    window.switchSettingsTab = switchSettingsTab;
    window.handleSettingsBackdropClick = handleSettingsBackdropClick;
    window.onSettingThemeToggle = onSettingThemeToggle;
    window.onSettingCurrencyChange = onSettingCurrencyChange;
    window.onSettingRoundingToggle = onSettingRoundingToggle;
    window.saveSyncEndpoint = saveSyncEndpoint;
    window.pingSyncServer = pingSyncServer;
    window.onSettingAutoSyncToggle = onSettingAutoSyncToggle;
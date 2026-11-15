function applyWholeDollarRounding(assets, totalAdded, isComplete) {
    if (!assets || assets.length === 0) return;

    if (!isComplete) {
        const isSell = totalAdded < -0.0001;
        const targetTotal = Math.round(Math.abs(totalAdded));
        let sumFloored = 0;
        const remainders = [];

        assets.forEach((a, idx) => {
            const absCut = Math.abs(a.cut);
            const floored = Math.floor(absCut);
            const rem = absCut - floored;
            remainders.push({ idx, floored, rem });
            sumFloored += floored;
        });

        let leftover = targetTotal - sumFloored;
        remainders.sort((a, b) => b.rem - a.rem);

        for (let i = 0; i < remainders.length && leftover > 0; i++) {
            remainders[i].floored += 1;
            leftover--;
        }

        remainders.forEach((r) => {
            assets[r.idx].cut = (isSell ? -1 : 1) * r.floored;
        });
    } else {
        const sells = [];
        const buys = [];
        let totalSold = 0;
        let totalBought = 0;

        assets.forEach((a, idx) => {
            if (a.cut < -0.005) {
                sells.push({ idx, absVal: Math.abs(a.cut) });
                totalSold += Math.abs(a.cut);
            } else if (a.cut > 0.005) {
                buys.push({ idx, absVal: a.cut });
                totalBought += a.cut;
            }
        });

        const targetSold = Math.round(totalSold);
        const targetBought = targetSold + Math.round(totalAdded);

        let sumSellsFloored = 0;
        const sellRem = sells.map((s) => {
            const floored = Math.floor(s.absVal);
            sumSellsFloored += floored;
            return { idx: s.idx, floored, rem: s.absVal - floored };
        });
        let sellLeftover = targetSold - sumSellsFloored;
        sellRem.sort((a, b) => b.rem - a.rem);
        for (let i = 0; i < sellRem.length && sellLeftover > 0; i++) {
            sellRem[i].floored += 1;
            sellLeftover--;
        }
        sellRem.forEach((r) => {
            assets[r.idx].cut = -r.floored;
        });

        let sumBuysFloored = 0;
        const buyRem = buys.map((b) => {
            const floored = Math.floor(b.absVal);
            sumBuysFloored += floored;
            return { idx: b.idx, floored, rem: b.absVal - floored };
        });
        let buyLeftover = Math.max(0, targetBought) - sumBuysFloored;
        buyRem.sort((a, b) => b.rem - a.rem);
        for (let i = 0; i < buyRem.length && buyLeftover > 0; i++) {
            buyRem[i].floored += 1;
            buyLeftover--;
        }
        buyRem.forEach((r) => {
            assets[r.idx].cut = r.floored;
        });
    }
}

function formatMoney(amount, showSign = false) {
    const sym = getCurrencySymbol();
    const isWhole = isWholeRoundingEnabled();
    const abs = Math.abs(amount);
    const numStr = isWhole
        ? Math.round(abs).toLocaleString("en-US")
        : abs.toLocaleString("en-US", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
          });
    if (showSign) {
        const sign = amount < -0.0001 ? "-" : amount > 0.0001 ? "+" : "";
        return `${sign}${sym}${numStr}`;
    }
    return `${sym}${numStr}`;
}

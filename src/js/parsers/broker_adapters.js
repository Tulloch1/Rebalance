class DeclarativeCsvAdapter {
    constructor({ id, name, mode, headers, guideHtml, filterRow }) {
        this.id = id;
        this.name = name;
        this.mode = mode; // 'shares' | 'value'
        this.headers = headers;
        this.guideHtml = guideHtml;
        this.filterRow = filterRow || (() => true);
    }

    parse(csvText) {
        const rows = parseCsvText(csvText);
        if (!rows || rows.length < 2) {
            return {
                success: false,
                error:
                    "The selected CSV file appears to be empty or contains" +
                    " only a header.",
            };
        }

        // Identify header row among first 5 rows
        let headerRowIdx = -1;
        let colMap = {};
        for (let r = 0; r < Math.min(rows.length, 5); r++) {
            const candidateMap = this._mapHeaders(rows[r]);
            if (this.mode === "shares") {
                if (
                    candidateMap.ticker !== undefined &&
                    (candidateMap.shares !== undefined ||
                        candidateMap.price !== undefined ||
                        candidateMap.value !== undefined)
                ) {
                    headerRowIdx = r;
                    colMap = candidateMap;
                    break;
                }
            } else if (this.mode === "value") {
                if (
                    candidateMap.ticker !== undefined &&
                    candidateMap.value !== undefined
                ) {
                    headerRowIdx = r;
                    colMap = candidateMap;
                    break;
                }
            }
        }

        if (headerRowIdx === -1) {
            const expected =
                this.mode === "shares"
                    ? "Holding, Quantity, Share Price, Weight"
                    : "Holding, Value, Weight";
            return {
                success: false,
                error:
                    `Could not identify required columns. Expected headers ` +
                    `like: ${expected}. Check the guide below.`,
            };
        }

        const holdings = [];
        for (let i = headerRowIdx + 1; i < rows.length; i++) {
            const row = rows[i];
            if (!row || row.length === 0) continue;

            const rawTicker =
                colMap.ticker !== undefined ? row[colMap.ticker] : "";
            const ticker = (rawTicker || "").trim();
            if (!ticker) continue;

            if (!this.filterRow(row, colMap)) continue;

            const rawShares =
                colMap.shares !== undefined
                    ? sanitizeCsvNumber(row[colMap.shares])
                    : "";
            const rawPrice =
                colMap.price !== undefined
                    ? sanitizeCsvNumber(row[colMap.price])
                    : "";
            let rawValue =
                colMap.value !== undefined
                    ? sanitizeCsvNumber(row[colMap.value])
                    : "";
            const rawWeight =
                colMap.weight !== undefined
                    ? sanitizeCsvNumber(row[colMap.weight])
                    : "";

            // In shares mode: auto-calculate value if price & quantity exist
            if (this.mode === "shares" && (!rawValue || rawValue === "")) {
                const p = parseFloat(rawPrice);
                const q = parseFloat(rawShares);
                if (!isNaN(p) && !isNaN(q)) {
                    rawValue = String(Math.round(p * q * 100) / 100);
                }
            }

            holdings.push({
                t: ticker.toUpperCase(),
                p: rawPrice,
                q: rawShares,
                v: rawValue,
                w: rawWeight,
            });
        }

        if (holdings.length === 0) {
            return {
                success: false,
                error:
                    "Matching column headers were found, but no holding rows" +
                    " containing data were detected.",
            };
        }

        return {
            success: true,
            holdings,
            mode: this.mode,
            count: holdings.length,
        };
    }

    _mapHeaders(headerRow) {
        const map = {};
        const normalized = headerRow.map((h) =>
            String(h || "")
                .trim()
                .toLowerCase(),
        );

        for (const [field, aliases] of Object.entries(this.headers)) {
            for (let i = 0; i < normalized.length; i++) {
                if (aliases.includes(normalized[i])) {
                    map[field] = i;
                    break;
                }
            }
        }
        return map;
    }
}

const BrokerRegistry = {
    _adapters: new Map(),

    register(adapter) {
        if (!adapter || !adapter.id) throw new Error("Adapter must have an id");
        this._adapters.set(adapter.id, adapter);
    },

    get(id) {
        return this._adapters.get(id);
    },

    getAll() {
        return Array.from(this._adapters.values());
    },
};

// Register default Generic Adapters
BrokerRegistry.register(
    new DeclarativeCsvAdapter({
        id: "generic_shares",
        name: "Generic Share Price & Quantity Table",
        mode: "shares",
        headers: {
            ticker: [
                "holding",
                "holdings",
                "asset",
                "assets",
                "ticker",
                "tickers",
                "code",
                "security",
                "symbol",
                "name",
            ],
            shares: [
                "quantity",
                "qty",
                "shares",
                "units",
                "number of shares",
                "no. of shares",
                "no of shares",
                "balance",
                "count",
            ],
            price: [
                "share price",
                "shareprice",
                "price",
                "last price",
                "current price",
                "purchase price",
                "unit price",
                "market price",
            ],
            weight: [
                "weight",
                "weighting",
                "weights",
                "target",
                "target %",
                "target weight",
                "target weighting",
                "target allocation",
                "allocation",
                "allocation %",
                "target percentage",
                "target pct",
                "%",
            ],
            value: [
                "value",
                "current value",
                "market value",
                "total value",
                "amount",
            ],
        },
        guideHtml: `
                <p><strong>Required Columns:</strong>
        <code>Holding</code>, <code>Quantity</code>, <code>Share Price</code>,
                    <code>Weight</code></p>
                <p style="margin-top: 4px;">Alternatively accepts
                    <code>Asset</code>, <code>Number of shares</code>,
                    <code>Shareprice</code>, <code>Weighting</code>.</p>
                <ul style="margin: 8px 0 0 18px; padding: 0;
                    font-size: 0.82rem; color: var(--text-secondary);
                    line-height: 1.5;">
                    <li><strong>Holding:</strong> Ticker symbol or asset name
                        (e.g. <code>VOO</code>, <code>VAS</code>,
                        <code>AAPL</code>).</li>
                    <li><strong>Quantity:</strong> Number of shares owned
                        (decimals supported).</li>
                    <li><strong>Share Price:</strong> Current price per share
                        (currency signs like $ are auto-stripped).</li>
                    <li><strong>Weight:</strong> Target allocation percentage
                        (e.g. <code>40</code> or <code>40%</code>, can be added
                        later).</li>
                </ul>
                <p style="margin-top: 8px; font-size: 0.8rem;
                    color: var(--accent);">Note: Importing this file will
                    automatically set the calculator to Share Price &amp;
                    Quantity mode.</p>
                <div style="margin-top: 10px; padding-top: 8px;
                    border-top: 1px solid var(--border-subtle);">
                    <a href="javascript:void(0)" class="csv-template-link"
                        onclick="downloadCsvTemplate(event)">
                        <svg viewBox="0 0 24 24" width="13" height="13"
                            fill="none" stroke="currentColor"
                            stroke-width="2.2" stroke-linecap="round"
                            stroke-linejoin="round"><path
                            d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4">
                            </path><polyline points="7 10 12 15 17 10">
                            </polyline><line x1="12" y1="15" x2="12" y2="3">
                            </line></svg>
                        Download sample Share Price &amp; Quantity
                        template (.csv)
                    </a>
                </div>
            `,
    }),
);

BrokerRegistry.register(
    new DeclarativeCsvAdapter({
        id: "generic_value",
        name: "Generic Value per Holding Table",
        mode: "value",
        headers: {
            ticker: [
                "holding",
                "holdings",
                "asset",
                "assets",
                "ticker",
                "tickers",
                "code",
                "security",
                "symbol",
                "name",
            ],
            value: [
                "value",
                "current value",
                "market value",
                "total value",
                "amount",
                "holding value",
            ],
            weight: [
                "weight",
                "weighting",
                "weights",
                "target",
                "target %",
                "target weight",
                "target weighting",
                "target allocation",
                "allocation",
                "allocation %",
                "target percentage",
                "target pct",
                "%",
            ],
        },
        guideHtml: `
                <p><strong>Required Columns:</strong>
        <code>Holding</code>, <code>Value</code>, <code>Weight</code>
                </p>
                <p style="margin-top: 4px;">Alternatively accepts
                    <code>Asset</code>, <code>Value</code>,
                    <code>Weighting</code>.</p>
                <ul style="margin: 8px 0 0 18px; padding: 0;
                    font-size: 0.82rem; color: var(--text-secondary);
                    line-height: 1.5;">
                    <li><strong>Holding:</strong> Ticker symbol or asset name
                        (e.g. <code>VOO</code>, <code>VAS</code>,
                        <code>AAPL</code>).</li>
                    <li><strong>Value:</strong> Total monetary value of your
                        holding (currency signs like $ are auto-stripped).</li>
                    <li><strong>Weight:</strong> Target allocation percentage
                        (e.g. <code>50</code> or <code>50%</code>).</li>
                </ul>
                <p style="margin-top: 8px; font-size: 0.8rem;
                    color: var(--accent);">Note: Importing this file will
                    set the calculator to Value per Holding mode.</p>
                <div style="margin-top: 10px; padding-top: 8px;
                    border-top: 1px solid var(--border-subtle);">
                    <a href="javascript:void(0)" class="csv-template-link"
                        onclick="downloadCsvTemplate(event)">
                        <svg viewBox="0 0 24 24" width="13" height="13"
                            fill="none" stroke="currentColor"
                            stroke-width="2.2" stroke-linecap="round"
                            stroke-linejoin="round"><path
                            d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4">
                            </path><polyline points="7 10 12 15 17 10">
                            </polyline><line x1="12" y1="15" x2="12" y2="3">
                            </line></svg>
                        Download sample Value per Holding template (.csv)
                    </a>
                </div>
            `,
    }),
);

class SnapshotBrokerAdapter {
    constructor({
        id,
        name,
        expectedShares,
        expectedValue,
        reqSharesColText,
        reqValueColText,
        headers,
        ignoredTickers,
        ignoredPrefixes,
        preferValColumnInShares,
        guideHtml,
    }) {
        this.id = id;
        this.name = name;
        this.expectedShares = expectedShares;
        this.expectedValue = expectedValue;
        this.reqSharesColText = reqSharesColText;
        this.reqValueColText = reqValueColText;
        this.headers = headers;
        this.ignoredTickers = new Set(ignoredTickers || []);
        this.ignoredPrefixes = ignoredPrefixes || ["TOTAL", "CASH"];
        this.preferValColumnInShares = Boolean(preferValColumnInShares);
        this._guideHtml = guideHtml;
    }

    get mode() {
        return isSharesInputMode() ? "shares" : "value";
    }

    get guideHtml() {
        return this._guideHtml;
    }

    parse(csvText) {
        const rows = parseCsvText(csvText);
        if (!rows || rows.length < 2) {
            return {
                success: false,
                error:
                    "The selected CSV file appears to be empty or contains" +
                    " only a header.",
            };
        }

        const isShares = isSharesInputMode();
        const effectiveMode = isShares ? "shares" : "value";

        let headerRowIdx = -1;
        let colMap = {};

        const codeAliases = this.headers.code || [];
        const qtyAliases = this.headers.qty || [];
        const priceAliases = this.headers.price || [];
        const valAliases = this.headers.val || [];

        for (let r = 0; r < Math.min(rows.length, 5); r++) {
            const row = rows[r];
            const normalized = row.map((h) =>
                String(h || "")
                    .trim()
                    .toLowerCase(),
            );
            const currentMap = {};

            for (let i = 0; i < normalized.length; i++) {
                const h = normalized[i];
                if (currentMap.code === undefined && codeAliases.includes(h))
                    currentMap.code = i;
                if (currentMap.qty === undefined && qtyAliases.includes(h))
                    currentMap.qty = i;
                if (currentMap.price === undefined && priceAliases.includes(h))
                    currentMap.price = i;
                if (currentMap.val === undefined && valAliases.includes(h))
                    currentMap.val = i;
            }

            if (isShares) {
                if (
                    currentMap.code !== undefined &&
                    (currentMap.qty !== undefined ||
                        currentMap.price !== undefined)
                ) {
                    headerRowIdx = r;
                    colMap = currentMap;
                    break;
                }
            } else {
                if (
                    currentMap.code !== undefined &&
                    (currentMap.val !== undefined ||
                        (currentMap.qty !== undefined &&
                            currentMap.price !== undefined))
                ) {
                    headerRowIdx = r;
                    colMap = currentMap;
                    break;
                }
            }
        }

        if (headerRowIdx === -1) {
            const expected = isShares
                ? this.expectedShares
                : this.expectedValue;
            return {
                success: false,
                error:
                    `Could not identify required columns in ${this.name} ` +
                    `CSV. Expected headers: ${expected}. Check the ` +
                    `guide below.`,
            };
        }

        if (
            isShares &&
            (colMap.qty === undefined || colMap.price === undefined)
        ) {
            return {
                success: false,
                error:
                    `Could not identify required ` +
                    `${this.reqSharesColText} columns for Share Price & ` +
                    `Quantity mode. Check the guide below.`,
            };
        }

        if (
            !isShares &&
            colMap.val === undefined &&
            (colMap.qty === undefined || colMap.price === undefined)
        ) {
            return {
                success: false,
                error:
                    `Could not identify required ${this.reqValueColText} ` +
                    `column for Value mode. Check the guide below.`,
            };
        }

        const holdings = [];
        for (let i = headerRowIdx + 1; i < rows.length; i++) {
            const row = rows[i];
            if (!row || row.length === 0) continue;

            const rawCode = colMap.code !== undefined ? row[colMap.code] : "";
            const ticker = (rawCode || "").trim();
            if (!ticker) continue;

            const upperTicker = ticker.toUpperCase();
            if (this.ignoredTickers.has(upperTicker)) continue;
            if (this.ignoredPrefixes.some((p) => upperTicker.startsWith(p)))
                continue;

            const rawShares =
                colMap.qty !== undefined
                    ? sanitizeCsvNumber(row[colMap.qty])
                    : "";
            const rawPrice =
                colMap.price !== undefined
                    ? sanitizeCsvNumber(row[colMap.price])
                    : "";
            let rawValue = "";

            const p = parseFloat(rawPrice);
            const q = parseFloat(rawShares);

            if (isShares) {
                if (
                    this.preferValColumnInShares &&
                    colMap.val !== undefined &&
                    row[colMap.val] !== undefined &&
                    String(row[colMap.val]).trim() !== ""
                ) {
                    rawValue = sanitizeCsvNumber(row[colMap.val]);
                }
                if (!rawValue && !isNaN(p) && !isNaN(q)) {
                    rawValue = String(Math.round(p * q * 100) / 100);
                }
            } else {
                if (
                    colMap.val !== undefined &&
                    row[colMap.val] !== undefined &&
                    String(row[colMap.val]).trim() !== ""
                ) {
                    rawValue = sanitizeCsvNumber(row[colMap.val]);
                }
                if (!rawValue && !isNaN(p) && !isNaN(q)) {
                    rawValue = String(Math.round(p * q * 100) / 100);
                }
            }

            holdings.push({
                t: upperTicker,
                p: rawPrice,
                q: rawShares,
                v: rawValue,
                w: "",
            });
        }

        if (holdings.length === 0) {
            return {
                success: false,
                error:
                    `Matching ${this.name} column headers were found, but ` +
                    `no valid holding rows were detected.`,
            };
        }

        return {
            success: true,
            holdings,
            mode: effectiveMode,
            count: holdings.length,
        };
    }
}

class NabtradeCsvAdapter extends SnapshotBrokerAdapter {
    constructor() {
        super({
            id: "nabtrade",
            name: "Nabtrade",
            expectedShares: "Code, Quantity, Mkt.Price",
            expectedValue: "Code, Market value",
            reqSharesColText: "'Quantity' and 'Mkt.Price'",
            reqValueColText: "'Market value'",
            headers: {
                code: [
                    "code",
                    "asx code",
                    "security code",
                    "holding",
                    "ticker",
                ],
                qty: ["quantity", "qty", "units", "shares", "number of shares"],
                price: [
                    "mkt.price",
                    "mkt price",
                    "market price",
                    "price",
                    "last price",
                    "unit price",
                ],
                val: [
                    "market value",
                    "mkt value",
                    "marketvalue",
                    "value",
                    "current value",
                    "total value",
                ],
            },
            ignoredTickers: [
                "TOTAL",
                "TOTALS",
                "TOTAL PORTFOLIO",
                "PORTFOLIO TOTAL",
                "CASH",
                "AUD CASH",
                "CASH ACCOUNT",
                "USD CASH",
                "AUD",
                "USD",
            ],
            ignoredPrefixes: ["TOTAL", "CASH"],
            guideHtml: `
                        <p><strong>Nabtrade Portfolio CSV Export</strong></p>
                        <p style="margin-top: 4px;">In Nabtrade, navigate to
                            <em>Trading &gt; Portfolio</em> and click
                            <strong>Export CSV</strong>.</p>
                        <ul style="margin: 8px 0 0 18px; padding: 0;
                            font-size: 0.82rem; color: var(--text-secondary);
                            line-height: 1.5;">
                            <li><strong>Code:</strong> Mapped to
                                <code>Holding</code> (e.g. <code>VAS</code>,
                                <code>BHP</code>).</li>
                            <li><strong>Share Price &amp; Quantity Mode
                                (Enabled):</strong> Automatically maps
                                <code>Quantity</code> and
                                <code>Mkt.Price</code> (Share Price).</li>
                            <li><strong>Value per Holding Mode
                                (Disabled):</strong> Automatically maps
                                <code>Market value</code> (Value).</li>
                            <li><strong>Target Allocation:</strong> Weights are
                                left blank so you can enter target percentages
                                after importing.</li>
                        </ul>
                        <p style="margin-top: 8px; font-size: 0.8rem;
                            color: var(--accent);">Note: Cash accounts and
                            portfolio summary rows are automatically
                            filtered out.</p>
                    `,
        });
    }
}

class VanguardCsvAdapter extends SnapshotBrokerAdapter {
    constructor() {
        super({
            id: "vanguard",
            name: "Vanguard",
            expectedShares: "Product ID, Quantity, Price",
            expectedValue: "Product ID, Value",
            reqSharesColText: "'Quantity' and 'Price'",
            reqValueColText: "'Value'",
            headers: {
                code: [
                    "product id",
                    "product_id",
                    "holding",
                    "code",
                    "security code",
                    "ticker",
                    "symbol",
                ],
                qty: ["quantity", "qty", "units", "shares", "number of shares"],
                price: [
                    "price",
                    "unit price",
                    "share price",
                    "mkt.price",
                    "mkt price",
                    "market price",
                    "last price",
                ],
                val: [
                    "value",
                    "market value",
                    "mkt value",
                    "current value",
                    "total value",
                    "estimated value",
                ],
            },
            ignoredTickers: [
                "TOTAL",
                "TOTALS",
                "TOTAL PORTFOLIO",
                "PORTFOLIO TOTAL",
                "CASH",
                "AUD CASH",
                "CASH ACCOUNT",
                "USD CASH",
                "AUD",
                "USD",
                "VANGUARD CASH ACCOUNT",
                "VANGUARD CASH",
            ],
            ignoredPrefixes: ["TOTAL", "CASH", "VANGUARD CASH"],
            preferValColumnInShares: true,
            guideHtml: `
                        <p><strong>Vanguard Portfolio CSV Export</strong></p>
                        <p style="margin-top: 4px;">In Vanguard, navigate to
                            your Holdings or Portfolio screen and export your
                            CSV.</p>
                        <ul style="margin: 8px 0 0 18px; padding: 0;
                            font-size: 0.82rem; color: var(--text-secondary);
                            line-height: 1.5;">
                            <li><strong>Product ID:</strong> Mapped to
                                <code>Holding</code> (e.g. <code>VAS</code>,
                                <code>VGS</code>).</li>
                            <li><strong>Share Price &amp; Quantity Mode
                                (Enabled):</strong> Automatically maps
                                <code>Quantity</code> and <code>Price</code>
                                (Share Price).</li>
                            <li><strong>Value per Holding Mode
                                (Disabled):</strong> Automatically maps
                                <code>Value</code>, while retaining Quantity
                                and Price if present.</li>
                            <li><strong>Target Allocation:</strong> Weights are
                                left blank so you can enter target percentages
                                after importing.</li>
                        </ul>
                        <p style="margin-top: 8px; font-size: 0.8rem;
                            color: var(--accent);">Note: Cash accounts and
                            portfolio total rows are automatically
                            filtered out.</p>
                    `,
        });
    }
}

class TransactionLedgerAdapter {
    constructor(config) {
        this.id = config.id;
        this.name = config.name;
        this.mode = config.mode || "shares";
        this.isTransactionStrategy = true;
        this.headers = config.headers || {};
        this.actionMap = config.actionMap || {};
        // 'latest' | 'blank'
        this.priceStrategy = config.priceStrategy || "latest";
        this.isDescendingOrder =
            config.isDescendingOrder !== undefined
                ? config.isDescendingOrder
                : true;
        this.filterRow =
            typeof config.filterRow === "function" ? config.filterRow : null;
        this.guideHtml = config.guideHtml || "";
    }

    classifyAction(rawAction) {
        if (!rawAction) return 0;
        const normalized = String(rawAction)
            .trim()
            .toUpperCase()
            .replace(/\s+/g, " ");
        if (typeof this.actionMap === "function") {
            return this.actionMap(normalized);
        }
        if (Object.prototype.hasOwnProperty.call(this.actionMap, normalized)) {
            return this.actionMap[normalized];
        }

        // 1. Reinvestments and DRP always count as buys (+1)
        if (/\b(REINVEST|REINVESTMENT|DRP)\b/.test(normalized)) {
            return 1;
        }

        // 2. Disqualify non-trade activities before verb checks
        // (prevents "INVESTMENT FEE" or "BUY-IN REVERSAL" mutating shares)
        const isNonTrade =
            /\b(FEE|INTEREST|DIVIDEND|DISTRIBUTION|DEPOSIT)\b/.test(
                normalized
            ) ||
            /\b(WITHDRAWAL|REVERSAL|CANCEL)\b/.test(normalized);
        if (isNonTrade) {
            return 0;
        }

        // 3. Word-boundary trading verbs
        if (
            /\b(BUY|PURCHASE|APPLICATION)\b/.test(normalized) ||
            /\bAUTO[- ]?INVEST\b/.test(normalized)
        ) {
            return 1;
        }
        if (/\b(SELL|DISPOSAL|REDEMPTION)\b/.test(normalized)) {
            return -1;
        }

        return 0;
    }

    parse(csvText) {
        const rows = parseCsvText(csvText);
        if (!rows || rows.length < 2) {
            return {
                success: false,
                error:
                    "The selected CSV file appears to be empty or contains" +
                    " only a header.",
            };
        }

        // Detect headers in top 5 rows
        let headerRowIdx = -1;
        let colMap = {};

        const tickerAliases = this.headers.ticker || [
            "symbol",
            "ticker",
            "code",
            "security code",
            "holding",
        ];
        const actionAliases = this.headers.action || [
            "activity type",
            "activity",
            "type",
            "action",
            "transaction type",
            "description",
        ];
        const qtyAliases = this.headers.units || [
            "quantity",
            "units",
            "qty",
            "shares",
            "number of shares",
        ];
        const priceAliases = this.headers.price || [
            "price",
            "unit price",
            "trade price",
            "execution price",
        ];
        const dateAliases = this.headers.date || [
            "date",
            "trade date",
            "transaction date",
            "settlement date",
            "time",
        ];

        for (let r = 0; r < Math.min(rows.length, 5); r++) {
            const row = rows[r];
            const normalized = row.map((h) =>
                String(h || "")
                    .trim()
                    .toLowerCase(),
            );
            const currentMap = {};

            for (let i = 0; i < normalized.length; i++) {
                const h = normalized[i];
                if (
                    currentMap.ticker === undefined &&
                    tickerAliases.includes(h)
                )
                    currentMap.ticker = i;
                if (
                    currentMap.action === undefined &&
                    actionAliases.includes(h)
                )
                    currentMap.action = i;
                if (currentMap.units === undefined && qtyAliases.includes(h))
                    currentMap.units = i;
                if (currentMap.price === undefined && priceAliases.includes(h))
                    currentMap.price = i;
                if (currentMap.date === undefined && dateAliases.includes(h))
                    currentMap.date = i;
            }

            if (
                currentMap.ticker !== undefined &&
                currentMap.units !== undefined
            ) {
                headerRowIdx = r;
                colMap = currentMap;
                break;
            }
        }

        if (
            headerRowIdx === -1 ||
            colMap.ticker === undefined ||
            colMap.units === undefined
        ) {
            return {
                success: false,
                error:
                    `Could not identify required transaction columns in ` +
                    `${this.name} CSV. Expected columns for ` +
                    `Symbol/Ticker and Quantity/Units. Check the guide ` +
                    `below.`,
            };
        }

        const ledger = new Map();

        for (let i = headerRowIdx + 1; i < rows.length; i++) {
            const row = rows[i];
            if (!row || row.length === 0) continue;

            if (this.filterRow && !this.filterRow(row, colMap)) {
                continue;
            }

            const rawTicker =
                colMap.ticker !== undefined ? row[colMap.ticker] : "";
            const ticker = (rawTicker || "").trim().toUpperCase();
            if (
                !ticker ||
                ticker === "TOTAL" ||
                ticker === "CASH" ||
                ticker === "AUD" ||
                ticker === "USD"
            ) {
                continue;
            }

            const rawAction =
                colMap.action !== undefined ? row[colMap.action] : "";
            let direction = this.classifyAction(rawAction);
            if (direction === 0 && colMap.action === undefined) {
                const rawVal = parseFloat(
                    colMap.units !== undefined
                        ? sanitizeCsvNumber(row[colMap.units])
                        : "0",
                );
                if (!isNaN(rawVal)) {
                    direction = rawVal >= 0 ? 1 : -1;
                }
            }

            if (direction === 0) {
                continue;
            }

            const rawQtyStr =
                colMap.units !== undefined
                    ? sanitizeCsvNumber(row[colMap.units])
                    : "0";
            const qty = Math.abs(parseFloat(rawQtyStr));
            if (isNaN(qty) || qty === 0) continue;

            const rawPriceStr =
                colMap.price !== undefined
                    ? sanitizeCsvNumber(row[colMap.price])
                    : "";
            const price = parseFloat(rawPriceStr);
            const validPrice = !isNaN(price) && price > 0 ? String(price) : "";

            if (!ledger.has(ticker)) {
                ledger.set(ticker, {
                    units: 0,
                    latestPrice: validPrice,
                });
            }

            const entry = ledger.get(ticker);
            entry.units += direction * qty;

            if (this.isDescendingOrder) {
                if (!entry.latestPrice && validPrice) {
                    entry.latestPrice = validPrice;
                }
            } else {
                if (validPrice) {
                    entry.latestPrice = validPrice;
                }
            }
        }

        const holdings = [];
        for (const [ticker, data] of ledger.entries()) {
            const roundedUnits = Math.round(data.units * 1000000) / 1000000;
            if (roundedUnits <= 0.0001) {
                continue;
            }

            const qtyStr = parseFloat(roundedUnits.toFixed(6)).toString();
            const priceStr =
                this.priceStrategy === "latest" && data.latestPrice
                    ? data.latestPrice
                    : "";

            let valueStr = "";
            const p = parseFloat(priceStr);
            const q = parseFloat(qtyStr);
            if (!isNaN(p) && !isNaN(q) && p > 0 && q > 0) {
                valueStr = String(Math.round(p * q * 100) / 100);
            }

            holdings.push({
                t: ticker,
                q: qtyStr,
                p: priceStr,
                v: valueStr,
                w: "",
            });
        }

        if (holdings.length === 0) {
            return {
                success: false,
                error:
                    `Matching columns were found in ${this.name} CSV, ` +
                    `but no open holdings were detected after ` +
                    `processing transactions.`,
            };
        }

        return {
            success: true,
            holdings,
            mode: "shares",
            count: holdings.length,
        };
    }
}

BrokerRegistry.register(new NabtradeCsvAdapter());
BrokerRegistry.register(
    new TransactionLedgerAdapter({
        id: "betashares_direct",
        name: "Betashares Direct",
        isDescendingOrder: true,
        priceStrategy: "latest",
        headers: {
            ticker: ["symbol", "ticker", "code", "security code", "holding"],
            action: [
                "activity type",
                "activity",
                "type",
                "action",
                "transaction type",
                "description",
            ],
            units: ["quantity", "units", "qty", "shares", "number of shares"],
            price: ["price", "unit price", "trade price", "execution price"],
            date: [
                "effective date",
                "date",
                "trade date",
                "transaction date",
                "settlement date",
                "time",
            ],
        },
        actionMap: {
            "DISTRIBUTION REINVESTMENT": 1,
            "DISTRIBUTION RE-INVESTMENT": 1,
            "DIVIDEND REINVESTMENT": 1,
            "AUTO-INVEST": 1,
            "AUTO INVEST": 1,
            REINVESTMENT: 1,
            DRP: 1,
            BUY: 1,
            PURCHASE: 1,
            APPLICATION: 1,
            "TRANSFER IN": 1,
            SELL: -1,
            DISPOSAL: -1,
            "TRANSFER OUT": -1,
            REDEMPTION: -1,
            DISTRIBUTION: 0,
            DIVIDEND: 0,
            DEPOSIT: 0,
            WITHDRAWAL: 0,
            INTEREST: 0,
            FEE: 0,
            CASH: 0,
        },
        filterRow: (row, colMap) => {
            const rawTicker =
                colMap.ticker !== undefined
                    ? (row[colMap.ticker] || "").trim().toUpperCase()
                    : "";
            return (
                rawTicker !== "" &&
                rawTicker !== "AUD" &&
                rawTicker !== "CASH" &&
                rawTicker !== "TOTAL"
            );
        },
        guideHtml: `
                <p><strong>Betashares Direct Activity CSV Export</strong></p>
                <p style="margin-top: 4px;">In Betashares Direct, navigate to
                    <em>Activity &gt; Transactions</em> and click
                    <strong>Export CSV</strong>.</p>
                <ul style="margin: 8px 0 0 18px; padding: 0;
                    font-size: 0.82rem; color: var(--text-secondary);
                    line-height: 1.5;">
                    <li><strong>Symbol:</strong> Mapped to <code>Holding</code>
                        (e.g. <code>DHHF</code>, <code>BGBL</code>,
                        <code>A200</code>).</li>
                    <li><strong>Activity Type:</strong> Aggregates
                        <code>Buy</code>, <code>Auto-Invest</code>, and
                        <code>Distribution Reinvestment</code> as additions,
                        and <code>Sell</code> as disposals. Cash-only
                        distributions are ignored.</li>
                    <li><strong>Quantity:</strong> Automatically calculates
                        your net holdings, including fractional shares.</li>
                    <li><strong>Share Price:</strong> Pre-fills with the
                        execution price of your latest transaction as an
                        editable starting point.</li>
                </ul>
                <p style="margin-top: 8px; font-size: 0.8rem;
                    color: var(--accent);">Note: Fully closed positions
                    (0 units remaining) are automatically excluded.</p>
            `,
    }),
);

BrokerRegistry.register(
    new TransactionLedgerAdapter({
        id: "commsec",
        name: "CommSec",
        isDescendingOrder: true,
        priceStrategy: "latest",
        headers: {
            ticker: [
                "security",
                "security code",
                "symbol",
                "ticker",
                "code",
                "holding",
            ],
            action: [
                "buy/sell",
                "buy / sell",
                "b/s",
                "activity type",
                "activity",
                "type",
                "action",
                "transaction type",
                "description",
            ],
            units: ["units", "quantity", "qty", "shares", "number of shares"],
            price: [
                "average price",
                "average price ($)",
                "avg price",
                "avg. price",
                "price",
                "unit price",
                "trade price",
                "execution price",
            ],
            date: [
                "date",
                "trade date",
                "transaction date",
                "settlement date",
                "time",
            ],
        },
        actionMap: {
            BUY: 1,
            B: 1,
            PURCHASE: 1,
            SELL: -1,
            S: -1,
            DISPOSAL: -1,
            DIVIDEND: 0,
            DEPOSIT: 0,
            WITHDRAWAL: 0,
            INTEREST: 0,
            FEE: 0,
            CASH: 0,
        },
        filterRow: (row, colMap) => {
            const rawTicker =
                colMap.ticker !== undefined
                    ? (row[colMap.ticker] || "").trim().toUpperCase()
                    : "";
            return (
                rawTicker !== "" &&
                rawTicker !== "AUD" &&
                rawTicker !== "CASH" &&
                rawTicker !== "TOTAL"
            );
        },
        guideHtml: `
                <p>
            <strong>CommSec Confirmations / Transactions CSV Export</strong>
                </p>
                <p style="margin-top: 4px;">In CommSec, navigate to
                    <em>Portfolio &gt; Transactions</em> or
                    <em>Trading &gt; Confirmations</em> and export your CSV.</p>
                <ul style="margin: 8px 0 0 18px; padding: 0;
                    font-size: 0.82rem; color: var(--text-secondary);
                    line-height: 1.5;">
                    <li><strong>Security:</strong> Mapped to
                        <code>Holding</code> (e.g. <code>VAS</code>,
                        <code>CBA</code>).</li>
                    <li><strong>Buy/Sell:</strong> Aggregates <code>Buy</code>
                        orders as additions and <code>Sell</code> orders as
                        disposals.</li>
                    <li><strong>Units:</strong> Calculates your net holding
                        quantity.</li>
                    <li><strong>Average Price:</strong> Pre-fills with the
                        execution price of your latest transaction as an
                        editable starting point.</li>
                </ul>
                <p style="margin-top: 8px; font-size: 0.8rem;
                    color: var(--accent);">Note: Fully closed positions
                    (0 units remaining) are automatically excluded.</p>
            `,
    }),
);

BrokerRegistry.register(
    new TransactionLedgerAdapter({
        id: "pearler",
        name: "Pearler",
        isDescendingOrder: false,
        priceStrategy: "latest",
        headers: {
            ticker: ["symbol", "ticker", "code", "security", "holding"],
            action: [
                "trade type",
                "tradetype",
                "type",
                "activity type",
                "action",
                "description",
            ],
            units: ["quantity", "units", "qty", "shares", "number of shares"],
            price: [
                "price",
                "unit price",
                "trade price",
                "execution price",
                "average price",
            ],
            date: [
                "date",
                "trade date",
                "transaction date",
                "settlement date",
                "time",
            ],
        },
        actionMap: {
            BUY: 1,
            B: 1,
            PURCHASE: 1,
            "AUTO-INVEST": 1,
            "AUTO INVEST": 1,
            REINVESTMENT: 1,
            DRP: 1,
            SELL: -1,
            S: -1,
            DISPOSAL: -1,
            DIVIDEND: 0,
            DISTRIBUTION: 0,
            DEPOSIT: 0,
            WITHDRAWAL: 0,
            INTEREST: 0,
            FEE: 0,
            CASH: 0,
        },
        filterRow: (row, colMap) => {
            const rawTicker =
                colMap.ticker !== undefined
                    ? (row[colMap.ticker] || "").trim().toUpperCase()
                    : "";
            return (
                rawTicker !== "" &&
                rawTicker !== "AUD" &&
                rawTicker !== "CASH" &&
                rawTicker !== "TOTAL"
            );
        },
        guideHtml: `
                <p><strong>Pearler Transactions CSV Export</strong></p>
                <p style="margin-top: 4px;">In Pearler, navigate to
                    <em>Track &gt; Transactions</em> and click
                    <strong>Export CSV</strong>.</p>
                <ul style="margin: 8px 0 0 18px; padding: 0;
                    font-size: 0.82rem; color: var(--text-secondary);
                    line-height: 1.5;">
                    <li><strong>Symbol:</strong> Mapped to <code>Holding</code>
                        (e.g. <code>DHHF</code>, <code>VGS</code>).</li>
                    <li><strong>Trade Type:</strong> Aggregates <code>Buy</code>
                        orders as additions and <code>Sell</code> orders as
                        disposals.</li>
                    <li><strong>Quantity:</strong> Automatically calculates
                        your net holdings, including fractional shares.</li>
                    <li><strong>Price:</strong> Pre-fills with the execution
                        price of your latest transaction as an editable
                        starting point.</li>
                </ul>
                <p style="margin-top: 8px; font-size: 0.8rem;
                    color: var(--accent);">Note: Fully closed positions
                    (0 units remaining) are automatically excluded.</p>
            `,
    }),
);

BrokerRegistry.register(new VanguardCsvAdapter());

// CSV Modal & Staged State
let stagedCsvHoldings = null;
let stagedCsvMode = null;
let stagedCsvText = null;
let stagedCsvFileName = null;

function populateCsvFormatDropdown() {
    const select = document.getElementById("csvFormatSelect");
    if (!select) return;
    const currentVal = select.value;
    select.innerHTML = "";
    const adapters = BrokerRegistry.getAll();
    adapters.forEach((adapter) => {
        const opt = document.createElement("option");
        opt.value = adapter.id;
        opt.textContent = adapter.name;
        select.appendChild(opt);
    });
    if (currentVal && BrokerRegistry.get(currentVal)) {
        select.value = currentVal;
    } else if (adapters.length > 0) {
        select.value = adapters[0].id;
    }
}

function downloadCsvTemplate(event, formatOverride) {
    if (event && typeof event.preventDefault === "function") {
        event.preventDefault();
        event.stopPropagation();
    }
    const select = document.getElementById("csvFormatSelect");
    const formatId =
        formatOverride || (select ? select.value : "generic_shares");

    let csvContent = "";
    if (formatId === "generic_value") {
        csvContent =
            ",Holding,Value,Weight\r\n" +
            "1,,,\r\n2,,,\r\n3,,,\r\n4,,,\r\n5,,,\r\n" +
            "6,,,\r\n7,,,\r\n8,,,\r\n9,,,\r\n10,,,\r\n";
        fileName = "rebalance_template_value.csv";
    } else {
        // generic_shares or default
        csvContent =
            ",Holding,Quantity,Share price,Weight\r\n" +
            "1,,,,\r\n2,,,,\r\n3,,,,\r\n4,,,,\r\n5,,,,\r\n" +
            "6,,,,\r\n7,,,,\r\n8,,,,\r\n9,,,,\r\n10,,,,\r\n";
        fileName = "rebalance_template_shares.csv";
    }

    if (
        typeof Blob !== "undefined" &&
        typeof URL !== "undefined" &&
        typeof URL.createObjectURL === "function"
    ) {
        const blob = new Blob([csvContent], {
            type: "text/csv;charset=utf-8;",
        });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.setAttribute("download", fileName);
        if (document.body && typeof document.body.appendChild === "function") {
            document.body.appendChild(link);
        }
        if (typeof link.click === "function") {
            link.click();
        }
        if (document.body && typeof document.body.removeChild === "function") {
            document.body.removeChild(link);
        }
        if (typeof URL.revokeObjectURL === "function") {
            setTimeout(() => URL.revokeObjectURL(url), 500);
        }
    }
    return { fileName, csvContent };
}

function buildGenericCsvExampleHtml(formatId) {
    let columns = null;
    let tableClass = "";
    let ariaLabel = "";
    if (formatId === "generic_shares") {
        columns = ["Holding", "Quantity", "Share Price", "Weight"];
        tableClass = "csv-example-table csv-example-shares";
        ariaLabel =
            "Blank example spreadsheet for Generic Share Price " +
            "and Quantity Table";
    } else if (formatId === "generic_value") {
        columns = ["Holding", "Value", "Weight"];
        tableClass = "csv-example-table csv-example-value";
        ariaLabel =
            "Blank example spreadsheet for Generic Value per " +
            "Holding Table";
    } else {
        return "";
    }

    const headCols = columns
        .map((col) => `<th scope="col">${col}</th>`)
        .join("");
    const emptyCells = columns.map(() => "<td></td>").join("");
    const bodyRows = [1, 2, 3]
        .map(
            (num) =>
                `<tr><th scope="row" class="csv-example-row-num">` +
                `${num}</th>${emptyCells}</tr>`,
        )
        .join("");

    return (
        `<table class="${tableClass}" aria-label="${ariaLabel}">` +
        `<thead><tr>` +
        `<th scope="col" class="csv-example-corner" ` +
        `aria-label="Row number"></th>` +
        `${headCols}` +
        `</tr></thead>` +
        `<tbody>${bodyRows}</tbody>` +
        `</table>`
    );
}

function updateCsvGuide(formatId) {
    const guideEl = document.getElementById("csvGuideContent");
    if (!guideEl) return;
    const adapter = BrokerRegistry.get(formatId);
    if (adapter && adapter.guideHtml) {
        guideEl.innerHTML = adapter.guideHtml;
    } else {
        guideEl.innerHTML =
            "<p>Select a format above to view expected CSV columns and " +
            "export instructions.</p>";
    }
    const noteEl = document.getElementById("csvStrategyNote");
    if (noteEl) {
        noteEl.style.display =
            adapter && adapter.isTransactionStrategy ? "block" : "none";
    }
    const isGeneric =
        formatId === "generic_shares" || formatId === "generic_value";
    const templateLink = document.getElementById("csvTemplateLink");
    if (templateLink) {
        templateLink.style.display = isGeneric ? "inline-flex" : "none";
        if (isGeneric) {
            const textEl = document.getElementById("csvTemplateLinkText");
            if (textEl) {
                textEl.textContent =
                    formatId === "generic_value"
                        ? "Download Template (.csv)"
                        : "Download Template (.csv)";
            }
            templateLink.setAttribute(
                "title",
                formatId === "generic_value"
                    ? "Download sample Value per Holding template CSV"
                    : "Download sample Share Price & Quantity template CSV",
            );
        }
    }
    const exampleBox = document.getElementById("csvFormatExampleBox");
    const exampleWrap = document.getElementById("csvFormatExampleWrap");
    if (exampleBox && exampleWrap) {
        exampleBox.style.display = isGeneric ? "block" : "none";
        exampleWrap.innerHTML = isGeneric
            ? buildGenericCsvExampleHtml(formatId)
            : "";
    }
}

function openCsvModal() {
    ModalManager.open("csvModalOverlay", () => {
        populateCsvFormatDropdown();
        const select = document.getElementById("csvFormatSelect");
        if (select) {
            updateCsvGuide(select.value);
        }
    });
}

function closeCsvModal() {
    if (
        typeof isOnboardingUploadActive === "function" &&
        isOnboardingUploadActive()
    ) {
        closeOnboardingUploadView();
        return;
    }
    ModalManager.close("csvModalOverlay", () => {
        resetCsvDropState();
        hideCsvError();
    });
}

function handleCsvBackdropClick(event) {
    ModalManager.handleBackdrop(event, "csvModalOverlay", closeCsvModal);
}

function onCsvFormatChange(formatId) {
    const select = document.getElementById("csvFormatSelect");
    if (select && formatId && select.value !== formatId) {
        select.value = formatId;
    }
    updateCsvGuide(formatId);
    const supportedEl = document.getElementById("csvSupportedFormats");
    if (supportedEl) {
        supportedEl.textContent =
            "File formats supported: .csv .xlsx .xlsm .xls";
        supportedEl.classList.remove("detected");
    }
    if (stagedCsvText) {
        const nameEl = document.getElementById("csvFileName");
        const fileName = nameEl ? nameEl.textContent : "holdings.csv";
        processCsvText(stagedCsvText, fileName, 0);
    }
}

function triggerCsvFileInput(event) {
    if (
        event &&
        event.target &&
        event.target.closest &&
        event.target.closest(".csv-file-remove-btn")
    ) {
        return;
    }
    const fileInput = document.getElementById("csvFileInput");
    if (fileInput) fileInput.click();
}

function handleCsvFileChange(event) {
    if (
        event &&
        event.target &&
        event.target.files &&
        event.target.files.length > 0
    ) {
        handleCsvFileSelect(event.target.files[0]);
    }
}

function handleCsvDragOver(event) {
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }
    const dropZone = document.getElementById("csvDropZone");
    if (dropZone) dropZone.classList.add("dragover");
}

function handleCsvDragLeave(event) {
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }
    const dropZone = document.getElementById("csvDropZone");
    if (dropZone) dropZone.classList.remove("dragover");
}

function handleCsvDrop(event) {
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }
    const dropZone = document.getElementById("csvDropZone");
    if (dropZone) dropZone.classList.remove("dragover");

    if (
        event &&
        event.dataTransfer &&
        event.dataTransfer.files &&
        event.dataTransfer.files.length > 0
    ) {
        handleCsvFileSelect(event.dataTransfer.files[0]);
    }
}

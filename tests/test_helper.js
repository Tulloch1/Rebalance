const fs = require('fs');
const path = require('path');
const vm = require('vm');

const htmlPath = path.resolve(__dirname, '..', 'index.html');
const htmlContent = fs.readFileSync(htmlPath, 'utf8');

const configPath = path.resolve(__dirname, '..', 'config.js');
let appConfig = null;
if (fs.existsSync(configPath)) {
    try {
        appConfig = require(configPath);
    } catch (e) {}
}

const scriptMatches = Array.from(
    htmlContent.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)
);
if (scriptMatches.length === 0) {
    throw new Error("Could not find inline <script> tag in index.html");
}
const scriptCode = scriptMatches[scriptMatches.length - 1][1];

function createTestEnv() {
    const elements = {};

    function getOrCreateElement(id) {
        if (!elements[id]) {
            elements[id] = {
                _id: id,
                get id() { return this._id; },
                set id(val) {
                    if (this._id && elements[this._id] === this) {
                        delete elements[this._id];
                    }
                    this._id = val;
                    if (val) elements[val] = this;
                },
                value: '',
                innerText: '',
                get textContent() { return this.innerText; },
                set textContent(val) { this.innerText = String(val); },
                _innerHTML: '',
                get innerHTML() { return this._innerHTML; },
                set innerHTML(val) {
                    this._innerHTML = String(val);
                    if (!val) {
                        this.children = [];
                    } else {
                        const idRegex = /id=["']([^"']+)["']/g;
                        let m;
                        while ((m = idRegex.exec(val)) !== null) {
                            const childId = m[1];
                            const childEl = getOrCreateElement(childId);
                            const tRegex = new RegExp(
                                'id=["\']' + childId + '["\'][^>]*>([^<]*)<'
                            );
                            const tMatch = tRegex.exec(val);
                            if (tMatch) {
                                childEl.textContent = tMatch[1].trim();
                            }
                        }
                    }
                },
                style: {},
                classList: {
                    classes: new Set(),
                    add(c) { this.classes.add(c); },
                    remove(c) { this.classes.delete(c); },
                    toggle(c, force) {
                        if (force !== undefined) {
                            if (force) this.classes.add(c);
                            else this.classes.delete(c);
                        } else {
                            if (this.classes.has(c)) this.classes.delete(c);
                            else this.classes.add(c);
                        }
                    },
                    contains(c) { return this.classes.has(c); }
                },
                get className() { return Array.from(this.classList.classes).join(' '); },
                set className(val) {
                    this.classList.classes.clear();
                    if (val) String(val).split(/\s+/).filter(Boolean).forEach(c => this.classList.classes.add(c));
                },
                disabled: false,
                checked: false,
                setAttribute(attr, val) { this[attr] = val; },
                getAttribute(attr) { return this[attr] || null; },
                appendChild(child) {
                    this.children = this.children || [];
                    this.children.push(child);
                    const tag = child.tagName || 'div';
                    const cls = child.className
                        ? ` class="${child.className}"`
                        : '';
                    const idAttr = child.id ? ` id="${child.id}"` : '';
                    if (child.innerHTML) {
                        this.innerHTML +=
                            `<${tag}${idAttr}${cls}>` +
                            `${child.innerHTML}</${tag}>`;
                    }
                },
                scrollIntoView() {},
                reset() {},
                focus() {
                    if (sandbox && sandbox.document) {
                        sandbox.document.activeElement = this;
                    }
                },
                blur() {
                    if (sandbox && sandbox.document && sandbox.document.activeElement === this) {
                        sandbox.document.activeElement = null;
                    }
                },
                select() {
                    this._selected = true;
                }
            };
        }
        return elements[id];
    }

    const envConfig = appConfig
        ? JSON.parse(JSON.stringify(appConfig))
        : null;
    const documentListeners = {};
    const sandbox = {
        console,
        Math,
        parseFloat,
        parseInt,
        isNaN,
        isFinite,
        String,
        Array,
        JSON,
        Promise,
        Uint8Array,
        ArrayBuffer,
        DataView,
        Response: typeof Response !== 'undefined' ? Response : undefined,
        DecompressionStream: typeof DecompressionStream !== 'undefined' ? DecompressionStream : undefined,
        process: typeof process !== 'undefined' ? process : undefined,
        Buffer: typeof Buffer !== 'undefined' ? Buffer : undefined,
        require: typeof require !== 'undefined' ? require : undefined,
        btoa,
        atob,
        TextEncoder,
        TextDecoder,
        setTimeout,
        clearTimeout,
        setInterval,
        clearInterval,
        crypto: globalThis.crypto,
        document: {
            body: { style: {} },
            activeElement: null,
            getElementById: (id) => getOrCreateElement(id),
            documentElement: { setAttribute() {} },
            addEventListener() {},
            querySelector: (sel) =>
                getOrCreateElement(sel.replace(/^[.#]/, '')),
            querySelectorAll: (sel) => {
                if (sel && sel.startsWith('.holding-row')) {
                    const container = elements["portfolioContainer"];
                    if (container && container.children) {
                        if (sel === ".holding-row") {
                            return container.children;
                        }
                        const classes = sel.split('.').filter(Boolean);
                        return container.children.filter(el =>
                            el && el.classList &&
                            classes.every(c => el.classList.contains(c))
                        );
                    }
                }
                if (sel && sel.startsWith('.')) {
                    const classes = sel.split('.').filter(Boolean);
                    const unique =
                        Array.from(new Set(Object.values(elements)));
                    const matches = unique.filter(el =>
                        el && el.classList &&
                        classes.every(c => el.classList.contains(c))
                    );
                    if (matches.length > 0) return matches;
                }
                return [getOrCreateElement(sel.replace(/^[.#]/, ''))];
            },
            documentElement: {
                _attrs: { "data-theme": "light" },
                setAttribute(attr, val) { this._attrs[attr] = val; },
                getAttribute(attr) { return this._attrs[attr] || null; }
            },
            addEventListener(event, fn) {
                if (!documentListeners[event]) documentListeners[event] = [];
                documentListeners[event].push(fn);
            },
            dispatchEvent(event) {
                const fns = documentListeners[event.type] || [];
                fns.forEach(fn => fn(event));
            },
            createElement: () => getOrCreateElement('temp_' + Math.random()),
            createElementNS: (ns, tag) =>
                getOrCreateElement('temp_' + Math.random())
        },
        REBALANCE_CONFIG: envConfig,
        window: {
            crypto: globalThis.crypto,
            REBALANCE_CONFIG: envConfig,
            addEventListener() {},
            scrollBy() {},
            getSelection: () => ({ removeAllRanges() {}, addRange() {} })
        },
        localStorage: {
            _store: {},
            getItem(key) { return this._store[key] || null; },
            setItem(key, val) { this._store[key] = String(val); },
            removeItem(key) { delete this._store[key]; }
        },
        sessionStorage: {
            _store: {},
            getItem(key) { return this._store[key] || null; },
            setItem(key, val) { this._store[key] = String(val); },
            removeItem(key) { delete this._store[key]; }
        },
        navigator: {
            clipboard: { writeText: () => Promise.resolve() }
        },
        FileReader: class {
            readAsText(file) {
                setTimeout(() => {
                    if (this.onload) {
                        this.onload({ target: { result: file && file.content !== undefined ? file.content : '' } });
                    }
                }, 0);
            }
            readAsArrayBuffer(file) {
                setTimeout(() => {
                    if (this.onload) {
                        let res = file && file.content !== undefined ? file.content : new ArrayBuffer(0);
                        if (typeof Buffer !== 'undefined' && Buffer.isBuffer(res)) {
                            res = res.buffer.slice(res.byteOffset, res.byteOffset + res.byteLength);
                        }
                        this.onload({ target: { result: res } });
                    }
                }, 0);
            }
        },
        setTimeout: (fn) => fn(),
        clearTimeout: () => {}
    };

    vm.createContext(sandbox);
    vm.runInContext(scriptCode, sandbox);

    return {
        sandbox,
        elements,
        getEl: getOrCreateElement,
        runDynaRebAlgorithm: sandbox.runDynaRebAlgorithm,
        runCompleteRebalanceAlgorithm: sandbox.runCompleteRebalanceAlgorithm,
        updateMinBuyState: sandbox.updateMinBuyState,
        calculateRebalance: sandbox.calculateRebalance,
        openInfoModal: sandbox.openInfoModal,
        closeInfoModal: sandbox.closeInfoModal,
        handleModalBackdropClick: sandbox.handleModalBackdropClick,
        switchInfoTab: sandbox.switchInfoTab,
        openAccountModal: sandbox.openAccountModal,
        closeAccountModal: sandbox.closeAccountModal,
        handleAccountBackdropClick: sandbox.handleAccountBackdropClick,
        switchAccountTab: sandbox.switchAccountTab,
        handleSignInSubmit: sandbox.handleSignInSubmit,
        handleSignUpSubmit: sandbox.handleSignUpSubmit,
        handleSignOut: sandbox.handleSignOut,
        saveSession: sandbox.saveSession,
        clearSession: sandbox.clearSession,
        getSession: sandbox.getSession,
        restoreSession: sandbox.restoreSession,
        onToggleStatusRememberMe: sandbox.onToggleStatusRememberMe,
        updateAccountUI: sandbox.updateAccountUI,
        exportEncryptedBackupData: sandbox.exportEncryptedBackupData,
        importEncryptedBackupData: sandbox.importEncryptedBackupData,
        getCurrentAccount: () => vm.runInContext('currentAccount', sandbox),
        setCurrentAccount: (val) => { vm.runInContext(`currentAccount = ${val ? JSON.stringify(val) : 'null'};`, sandbox); },
        getCurrentPortfolioState: sandbox.getCurrentPortfolioState,
        loadPortfolioFromState: sandbox.loadPortfolioFromState,
        deserializePortfolioState: sandbox.deserializePortfolioState,
        RebalanceCrypto: vm.runInContext('RebalanceCrypto', sandbox),
        RebalanceSync: vm.runInContext('RebalanceSync', sandbox),
        handleGenerateRecoveryKey: sandbox.handleGenerateRecoveryKey,
        copyRecoveryKey: sandbox.copyRecoveryKey,
        downloadRecoveryKit: sandbox.downloadRecoveryKit,
        toggleRecoverySection: sandbox.toggleRecoverySection,
        handleRecoverAccount: sandbox.handleRecoverAccount,
        toggleCleanSlateSection: sandbox.toggleCleanSlateSection,
        resetCleanSlateForm: sandbox.resetCleanSlateForm,
        handleRequestResetCode: sandbox.handleRequestResetCode,
        handleExecuteCleanSlate: sandbox.handleExecuteCleanSlate,
        getStoredAccounts: sandbox.getStoredAccounts,
        setStoredAccounts: sandbox.setStoredAccounts,
        openConfigModal: sandbox.openConfigModal,
        closeConfigModal: sandbox.closeConfigModal,
        handleConfigBackdropClick: sandbox.handleConfigBackdropClick,
        updateConfigIndicator: sandbox.updateConfigIndicator,
        showInfoTooltip: sandbox.showInfoTooltip,
        hideInfoTooltip: sandbox.hideInfoTooltip,
        openSettingsModal: sandbox.openSettingsModal,
        closeSettingsModal: sandbox.closeSettingsModal,
        switchSettingsTab: sandbox.switchSettingsTab,
        handleSettingsBackdropClick: sandbox.handleSettingsBackdropClick,
        initTheme: sandbox.initTheme,
        onSettingThemeToggle: sandbox.onSettingThemeToggle,
        onSettingCurrencyChange: sandbox.onSettingCurrencyChange,
        onSettingRoundingToggle: sandbox.onSettingRoundingToggle,
        saveSyncEndpoint: sandbox.saveSyncEndpoint,
        pingSyncServer: sandbox.pingSyncServer,
        onSettingAutoSyncToggle: sandbox.onSettingAutoSyncToggle,
        handleManualSyncNow: sandbox.handleManualSyncNow,
        handleResetToExample: sandbox.handleResetToExample,
        handleClearAllHoldings: sandbox.handleClearAllHoldings,
        resetPage: sandbox.resetPage,
        getCurrencySymbol: sandbox.getCurrencySymbol,
        updateCurrencySymbols: sandbox.updateCurrencySymbols,
        isWholeRoundingEnabled: sandbox.isWholeRoundingEnabled,
        formatMoney: sandbox.formatMoney,
        applyWholeDollarRounding: sandbox.applyWholeDollarRounding,
        isSharesInputMode: sandbox.isSharesInputMode,
        onSettingInputModeToggle: sandbox.onSettingInputModeToggle,
        isFractionalSharesEnabled: sandbox.isFractionalSharesEnabled,
        onSettingFractionalSharesToggle:
            sandbox.onSettingFractionalSharesToggle,
        cleanShareQuantity: sandbox.cleanShareQuantity,
        formatShareQuantity: sandbox.formatShareQuantity,
        formatSharePillHtml: sandbox.formatSharePillHtml,
        toggleSharePillPrecision: sandbox.toggleSharePillPrecision,
        renderTableHeaders: sandbox.renderTableHeaders,
        renderRows: sandbox.renderRows,
        onSortFieldChange: sandbox.onSortFieldChange,
        onToggleSortDirection: sandbox.onToggleSortDirection,
        onHeaderSortClick: sandbox.onHeaderSortClick,
        onHeaderSortKeyDown: sandbox.onHeaderSortKeyDown,
        initBrandConfig: sandbox.initBrandConfig,
        initFeedbackConfig: sandbox.initFeedbackConfig,
        getAppConfig: sandbox.getAppConfig,
        applyHoldingsSort: sandbox.applyHoldingsSort,
        getCurrentSortField: sandbox.getCurrentSortField,
        getCurrentSortDirection: sandbox.getCurrentSortDirection,
        setCurrentSortState: (field, dir) => {
            vm.runInContext(`currentSortField = ${JSON.stringify(field)}; currentSortDirection = ${JSON.stringify(dir || 'desc')};`, sandbox);
        },
        updateHolding: sandbox.updateHolding,
        addHolding: sandbox.addHolding,
        removeHolding: sandbox.removeHolding,
        dispatchDocumentEvent: (event) => sandbox.document.dispatchEvent(event),
        setHoldings(holdings) {
            const formatted = holdings.map((h, idx) => ({
                t: h.t !== undefined ? h.t : (h.name || ""),
                v: h.v !== undefined ? h.v : (h.value !== undefined ? String(h.value) : ""),
                p: h.p !== undefined ? h.p : (h.price !== undefined ? String(h.price) : ""),
                q: h.q !== undefined ? h.q : (h.quantity !== undefined ? String(h.quantity) : (h.shares !== undefined ? String(h.shares) : "")),
                w: h.w !== undefined ? h.w : (h.weight !== undefined ? String(h.weight) : (h.targ_weight !== undefined ? String(h.targ_weight * 100) : "")),
                _originalIndex: h._originalIndex !== undefined ? h._originalIndex : idx
            }));
            vm.runInContext(`holdingsData = ${JSON.stringify(formatted)};`, sandbox);
            if (typeof sandbox.clearError === "function") {
                sandbox.clearError();
            }
        },
        getHoldings() {
            return vm.runInContext(`holdingsData;`, sandbox);
        },
        setInputs({ deposit = "", minBuy = "", complete = false, mode = "deposit" }) {
            const nextMode = mode === "withdraw" ? "withdraw" : "deposit";
            vm.runInContext(
                `if (typeof capitalMode !== "undefined") capitalMode = ${JSON.stringify(nextMode)};`,
                sandbox
            );
            if (typeof sandbox.updateCapitalModeUI === "function") {
                sandbox.updateCapitalModeUI();
            }
            getOrCreateElement("deposit").value = String(deposit);
            getOrCreateElement("minBuy").value = String(minBuy);
            getOrCreateElement("completeRebalance").checked = Boolean(complete);
            if (typeof sandbox.clearError === "function") {
                sandbox.clearError();
            }
            if (typeof sandbox.updateMinBuyState === "function") {
                sandbox.updateMinBuyState();
            }
        },
        clearError: sandbox.clearError,
        showError: sandbox.showError,
        getLowestSharePrice: sandbox.getLowestSharePrice,
        updateLowestSharePriceCache: sandbox.updateLowestSharePriceCache,
        checkLowestSharePriceCondition:
            sandbox.checkLowestSharePriceCondition,
        preventNegativeInput: sandbox.preventNegativeInput,
        getCapitalMode: sandbox.getCapitalMode,
        isWithdrawMode: sandbox.isWithdrawMode,
        setCapitalMode: sandbox.setCapitalMode,
        updateCapitalModeUI: sandbox.updateCapitalModeUI,
        sanitizeDepositInput: sandbox.sanitizeDepositInput,
        getSignedCapitalAmount: sandbox.getSignedCapitalAmount,
        onDepositInput: sandbox.onDepositInput,
        onMinBuyInput: sandbox.onMinBuyInput,
        getCalcButtonState() {
            const btn = getOrCreateElement("btnCalc");
            const notice = getOrCreateElement("calcNotice");
            return {
                disabled: Boolean(btn.disabled || btn.classList.contains("disabled")),
                noticeText: notice.innerText || "",
                noticeVisible: notice.style.display !== "none" && Boolean(notice.innerText)
            };
        },
        getErrorMessages() {
            const errEl = getOrCreateElement("errorMessage");
            if (errEl.style.display === "none" || (!errEl.innerHTML && !errEl.innerText)) {
                return [];
            }
            if (errEl.innerHTML.includes("<div>")) {
                const matches = errEl.innerHTML.match(/<div>(.*?)<\/div>/g);
                if (matches) {
                    return matches.map(m => m.replace(/<\/?div>/g, ''));
                }
            }
            return errEl.innerText ? [errEl.innerText] : [];
        },
        openCsvModal: sandbox.openCsvModal,
        closeCsvModal: sandbox.closeCsvModal,
        handleCsvBackdropClick: sandbox.handleCsvBackdropClick,
        populateCsvFormatDropdown: sandbox.populateCsvFormatDropdown,
        onCsvFormatChange: sandbox.onCsvFormatChange,
        updateCsvGuide: sandbox.updateCsvGuide,
        buildGenericCsvExampleHtml: sandbox.buildGenericCsvExampleHtml,
        triggerCsvFileInput: sandbox.triggerCsvFileInput,
        handleCsvFileChange: sandbox.handleCsvFileChange,
        handleCsvDragOver: sandbox.handleCsvDragOver,
        handleCsvDragLeave: sandbox.handleCsvDragLeave,
        handleCsvDrop: sandbox.handleCsvDrop,
        handleCsvFileSelect: sandbox.handleCsvFileSelect,
        processCsvText: sandbox.processCsvText,
        removeSelectedCsv: sandbox.removeSelectedCsv,
        resetCsvDropState: sandbox.resetCsvDropState,
        executeCsvImport: sandbox.executeCsvImport,
        parseCsvText: sandbox.parseCsvText,
        sanitizeCsvNumber: sandbox.sanitizeCsvNumber,
        parseXlsxToCsv: sandbox.parseXlsxToCsv,
        parseXlsxNative: sandbox.parseXlsxNative,
        parseXlsToCsv: sandbox.parseXlsToCsv,
        parseHtmlTableToCsv: sandbox.parseHtmlTableToCsv,
        BrokerRegistry: vm.runInContext('BrokerRegistry', sandbox),
        DeclarativeCsvAdapter: vm.runInContext('DeclarativeCsvAdapter', sandbox),
        NabtradeCsvAdapter: vm.runInContext('NabtradeCsvAdapter', sandbox),
        VanguardCsvAdapter: vm.runInContext('VanguardCsvAdapter', sandbox),
        TransactionLedgerAdapter: vm.runInContext('TransactionLedgerAdapter', sandbox),
        downloadCsvTemplate: sandbox.downloadCsvTemplate,
        extractPdfTextNative: sandbox.extractPdfTextNative,
        parsePdfToCsv: sandbox.parsePdfToCsv,
        decompressPdfBytes: sandbox.decompressPdfBytes,
        getCsvStrategyNoteState: () => {
            const el = getOrCreateElement("csvStrategyNote");
            return {
                display: el.style.display || 'none',
                innerHTML: el.innerHTML || '',
                innerText: el.innerText || ''
            };
        },
        getStagedCsvHoldings: () =>
            vm.runInContext('stagedCsvHoldings', sandbox),
        getStagedCsvMode: () => vm.runInContext('stagedCsvMode', sandbox),
        handleGridKeyNavigation: (e) => sandbox.handleGridKeyNavigation(e),
        renderDonutCharts: sandbox.renderDonutCharts,
        renderDonutSvg: sandbox.renderDonutSvg,
        renderDonutLegend: sandbox.renderDonutLegend,
        getHoldingColor: sandbox.getHoldingColor,
        highlightDonutAsset: sandbox.highlightDonutAsset,
        resetDonutHighlight: sandbox.resetDonutHighlight,
        handleDonutAssetClick: sandbox.handleDonutAssetClick,
        onDonutAssetMouseLeave: sandbox.onDonutAssetMouseLeave,
        updateDonutTooltip: sandbox.updateDonutTooltip,
        buildDonutSlicePath: sandbox.buildDonutSlicePath,
        getPolarPoint: sandbox.getPolarPoint,
        isAllowDuplicatesEnabled: sandbox.isAllowDuplicatesEnabled,
        setAllowDuplicates: sandbox.setAllowDuplicates,
        onSettingAllowDuplicatesToggle: sandbox.onSettingAllowDuplicatesToggle,
        checkDuplicateHoldings: sandbox.checkDuplicateHoldings,
        handleMergeDuplicate: sandbox.handleMergeDuplicate,
        handleIgnoreDuplicate: sandbox.handleIgnoreDuplicate,
        handleAllowDuplicates: sandbox.handleAllowDuplicates,
        hasLocalSavedData: sandbox.hasLocalSavedData,
        hasSavedVaultHoldings: sandbox.hasSavedVaultHoldings,
        getSavedOnboardingStep: sandbox.getSavedOnboardingStep,
        shouldStartOnboarding: sandbox.shouldStartOnboarding,
        isOnboardingOpen: sandbox.isOnboardingOpen,
        isOnboardingStepActive: sandbox.isOnboardingStepActive,
        openOnboardingModal: sandbox.openOnboardingModal,
        setOnboardingStep: sandbox.setOnboardingStep,
        onboardingNextStep: sandbox.onboardingNextStep,
        onboardingPrevStep: sandbox.onboardingPrevStep,
        handleContinueAsGuest: sandbox.handleContinueAsGuest,
        toggleOnboardingAuthMode: sandbox.toggleOnboardingAuthMode,
        setOnboardingInputMode: sandbox.setOnboardingInputMode,
        updateOnboardingInputModeUI: sandbox.updateOnboardingInputModeUI,
        isOnboardingUploadActive: sandbox.isOnboardingUploadActive,
        openOnboardingUploadView: sandbox.openOnboardingUploadView,
        closeOnboardingUploadView: sandbox.closeOnboardingUploadView,
        showOnboardingImportNotice: sandbox.showOnboardingImportNotice,
        onOnboardingAuthSuccess: sandbox.onOnboardingAuthSuccess,
        completeOnboarding: sandbox.completeOnboarding,
        unmountOnboardingContent: sandbox.unmountOnboardingContent,
        isLiveQuotesEnabled: sandbox.isLiveQuotesEnabled,
        getDefaultMarket: sandbox.getDefaultMarket,
        onSettingDefaultMarketChange: sandbox.onSettingDefaultMarketChange,
        lookupCoreQuote: sandbox.lookupCoreQuote,
        handleTickerBlur: sandbox.handleTickerBlur,
        handleRefreshCoreQuotes: sandbox.handleRefreshCoreQuotes,
        updateRefreshQuotesButtonVisibility:
            sandbox.updateRefreshQuotesButtonVisibility,
        showQuoteStatusNotice: sandbox.showQuoteStatusNotice,
        hideQuoteStatusNotice: sandbox.hideQuoteStatusNotice
    };
}

module.exports = {
    createTestEnv,
    htmlPath
};

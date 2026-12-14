// --- Theme Management ---
function initTheme() {
    let savedTheme = "light";
    try {
        const stored = localStorage.getItem("rebalancer_theme");
        if (stored === "dark" || stored === "light") {
            savedTheme = stored;
        }
    } catch (e) {}
    setTheme(savedTheme);
}

function setTheme(theme) {
    const normalized = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", normalized);
    try {
        localStorage.setItem("rebalancer_theme", normalized);
    } catch (e) {}
    updateThemeIcon(normalized);
    const themeCheckbox = document.getElementById("settingThemeToggle");
    if (themeCheckbox) {
        themeCheckbox.checked = normalized === "dark";
    }
}

function toggleTheme() {
    const current =
        document.documentElement.getAttribute("data-theme") || "light";
    const next = current === "dark" ? "light" : "dark";
    setTheme(next);
}

function onSettingThemeToggle(isDark) {
    setTheme(isDark ? "dark" : "light");
}

function updateThemeIcon(theme) {
    const btn = document.getElementById("themeToggleBtn");
    if (!btn) return;
    if (theme === "dark") {
        btn.innerHTML = `
                    <svg viewBox="0 0 24 24" fill="none"
                        stroke="currentColor" stroke-width="2"
                        stroke-linecap="round" stroke-linejoin="round">
                        <circle cx="12" cy="12" r="5"></circle>
                        <line x1="12" y1="1" x2="12" y2="3"></line>
                        <line x1="12" y1="21" x2="12" y2="23"></line>
                        <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line>
                        <line x1="18.36" y1="18.36"
                            x2="19.78" y2="19.78"></line>
                        <line x1="1" y1="12" x2="3" y2="12"></line>
                        <line x1="21" y1="12" x2="23" y2="12"></line>
                        <line x1="4.22" y1="19.78"
                            x2="5.64" y2="18.36"></line>
                        <line x1="18.36" y1="5.64"
                            x2="19.78" y2="4.22"></line>
                    </svg>
                `;
    } else {
        btn.innerHTML = `
                    <svg viewBox="0 0 24 24" fill="none"
                        stroke="currentColor" stroke-width="2"
                        stroke-linecap="round" stroke-linejoin="round">
                        <path
                            d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z">
                        </path>
                    </svg>
                `;
    }
}

function initBrandConfig() {
    const config = getAppConfig();
    const emailEl = document.getElementById("feedbackEmail");
    if (emailEl && config.brand && config.brand.feedbackEmail) {
        emailEl.textContent = config.brand.feedbackEmail;
    }
    const versionEl =
        document.getElementById("brandVersionTag") ||
        document.getElementById("brandVersion") ||
        document.querySelector(".info-version-footer .brand-tag");
    if (versionEl && config.brand && config.brand.version) {
        versionEl.textContent = config.brand.version;
    }
}

// Hydrate brand identifiers immediately upon script execution
initBrandConfig();

function initFeedbackConfig() {
    initBrandConfig();
}

const DEFAULT_MARKET_STORAGE_KEY = "rebalancer_default_market";

function getDefaultMarket() {
    try {
        if (typeof localStorage !== "undefined") {
            const val = localStorage.getItem(DEFAULT_MARKET_STORAGE_KEY);
            if (val === "ASX" || val === "US") {
                return val;
            }
        }
    } catch (e) {}
    return "US";
}

function onSettingDefaultMarketChange(newMarket) {
    const normalized =
        String(newMarket || "").trim().toUpperCase() === "ASX" ? "ASX" : "US";
    try {
        if (typeof localStorage !== "undefined") {
            localStorage.setItem(DEFAULT_MARKET_STORAGE_KEY, normalized);
        }
    } catch (e) {}
    const sel = document.getElementById("settingDefaultMarketSelect");
    if (sel) {
        sel.value = normalized;
    }
}

window.addEventListener("DOMContentLoaded", () => {
    const needsOnboarding =
        typeof shouldStartOnboarding === "function" &&
        shouldStartOnboarding();
    const initialStep =
        needsOnboarding && typeof getSavedOnboardingStep === "function"
            ? getSavedOnboardingStep()
            : 0;
    initTheme();
    updateCurrencySymbols();
    loadFormData();
    if (typeof updateRefreshQuotesButtonVisibility === "function") {
        updateRefreshQuotesButtonVisibility();
    }
    restoreSession();
    initBrandConfig();
    if (typeof initOtpInputs === "function") {
        initOtpInputs();
    }
    if (needsOnboarding && typeof openOnboardingModal === "function") {
        openOnboardingModal(initialStep);
    }
});

// Prevent mouse wheel from incrementing/decrementing number inputs when
// scrolling the page
document.addEventListener("wheel", function (e) {
    if (document.activeElement && document.activeElement.type === "number") {
        document.activeElement.blur();
    }
});

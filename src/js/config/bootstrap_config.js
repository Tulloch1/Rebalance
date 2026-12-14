function getAppConfig() {
    if (typeof window !== "undefined" && window.REBALANCE_CONFIG) {
        return window.REBALANCE_CONFIG;
    }
    if (typeof REBALANCE_CONFIG !== "undefined") {
        return REBALANCE_CONFIG;
    }
    return {
        brand: {
            appName: "Rebalance",
            version: "v1.2.2",
            supportEmail: "support@rebalanceapp.com",
            feedbackEmail: "support@rebalanceapp.com",
        },
        api: {
            productionUrl:
                "https://rebalance-api.portfolio-calculator.workers.dev",
            legacyEndpoints: [],
        },
        crypto: {
            defaultGuestSalt: "guest_backup@rebalance.local",
            defaultBackupSalt: "backup@rebalance.local",
        },
        features: {
            enableCloudSync: true,
            enableEmergencyRecovery: true,
            enableCsvBrokerAdapters: true,
            enableNativePdfParser: true,
            enableLiveQuotes: false,
        },
    };
}

let holdingsData = [];
let capitalMode = "deposit";

/**
 * Headless Quote Proxy Web App for CoreQuotes Google Sheet.
 * Deploy as Web App: Execute as "Me", Who has access "Anyone".
 * Set Script Property PROXY_TOKEN to match Worker secret SHEETS_PROXY_TOKEN.
 */
function timingSafeEqualStr(a, b) {
    if (typeof a !== "string" || typeof b !== "string") return false;
    var len = Math.max(a.length, b.length);
    var diff = a.length ^ b.length;
    for (var i = 0; i < len; i++) {
        var ca = i < a.length ? a.charCodeAt(i) : 0;
        var cb = i < b.length ? b.charCodeAt(i) : 0;
        diff |= ca ^ cb;
    }
    return diff === 0;
}

function jsonOut(payload) {
    return ContentService
        .createTextOutput(JSON.stringify(payload))
        .setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
    var props = PropertiesService.getScriptProperties();
    var expected = props.getProperty("PROXY_TOKEN") || "";
    var provided = (e && e.parameter && e.parameter.token)
        ? String(e.parameter.token)
        : "";
    if (!expected || !timingSafeEqualStr(provided, expected)) {
        return jsonOut({ ok: false, error: "Unauthorized" });
    }

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName("CoreQuotes") || ss.getActiveSheet();
    var lastRow = sheet.getLastRow();
    var quotes = {};
    var fx = {};

    if (lastRow >= 2) {
        var rows = sheet.getRange(2, 1, lastRow - 1, 6).getValues();
        for (var i = 0; i < rows.length; i++) {
            var r = rows[i];
            var ticker = String(r[0] || "").trim().toUpperCase();
            var exchange = String(r[2] || "").trim().toUpperCase();
            var currency = String(r[3] || "").trim().toUpperCase();
            var price = r[4];
            if (
                !ticker ||
                typeof price !== "number" ||
                !isFinite(price) ||
                price <= 0
            ) {
                continue;
            }
            if (exchange === "FX") {
                fx[ticker] = price;
            } else {
                quotes[ticker] = {
                    p: price,
                    c: currency,
                    ex: exchange
                };
            }
        }
    }

    return jsonOut({
        ok: true,
        source: "sheets_proxy",
        updatedAt: new Date().toISOString(),
        count: Object.keys(quotes).length,
        fx: fx,
        quotes: quotes
    });
}

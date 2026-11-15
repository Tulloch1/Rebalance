// =========================================================================
// SUB-SYSTEM 5: CLIENT-SIDE DOCUMENT PARSERS & EXTENSIBLE BROKER ADAPTERS
// - RFC-4180 CSV Tokenizer & Sanitizer (parseCsvText)
// - Native OpenXML/XLSX Unzipper & Worksheet XML Parser (parseXlsxToCsv)
// ----------------------------------------------------------------------------
// ----------------------------------------------------------------------------
// - CSV/Excel/PDF Drag-and-Drop Zone Controller & Signature Auto-Detectors
// =========================================================================

function parseCsvText(text) {
    if (!text || typeof text !== "string") return [];
    const clean = text.replace(/^\uFEFF/, "").trim();
    if (!clean) return [];

    const lines = [];
    let currentRow = [];
    let currentField = "";
    let insideQuotes = false;

    for (let i = 0; i < clean.length; i++) {
        const char = clean[i];
        const nextChar = clean[i + 1];

        if (char === '"') {
            if (insideQuotes && nextChar === '"') {
                currentField += '"';
                i++; // skip escaped quote
            } else {
                insideQuotes = !insideQuotes;
            }
        } else if (char === "," && !insideQuotes) {
            currentRow.push(currentField.trim());
            currentField = "";
        } else if ((char === "\r" || char === "\n") && !insideQuotes) {
            if (char === "\r" && nextChar === "\n") {
                i++; // skip \n in CRLF
            }
            currentRow.push(currentField.trim());
            currentField = "";
            if (currentRow.some((c) => c.length > 0)) {
                lines.push(currentRow);
            }
            currentRow = [];
        } else {
            currentField += char;
        }
    }
    if (currentField.length > 0 || currentRow.length > 0) {
        currentRow.push(currentField.trim());
        if (currentRow.some((c) => c.length > 0)) {
            lines.push(currentRow);
        }
    }
    return lines;
}

function sanitizeCsvNumber(str) {
    if (str === null || str === undefined) return "";
    let cleaned = String(str)
        .trim()
        .replace(/[$€£¥₹]/g, "")
        .replace(/\bCHF\b/gi, "")
        .replace(/%/g, "")
        .replace(/,/g, "")
        .trim();
    return cleaned;
}

function formatBytes(bytes) {
    if (!bytes || bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
}

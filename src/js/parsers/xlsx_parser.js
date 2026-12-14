// --- Native OpenXML Excel (.xlsx) Parser & Decompressor ---
function colLetterToIndex(col) {
    let index = 0;
    for (let i = 0; i < col.length; i++) {
        index = index * 26 + (col.charCodeAt(i) - 64);
    }
    return index - 1;
}

function unescapeXml(str) {
    if (!str) return "";
    return str
        .replace(/&quot;/g, '"')
        .replace(/&apos;/g, "'")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&amp;/g, "&")
        .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(parseInt(n, 10)))
        .replace(/&#x([0-9a-fA-F]+);/g, (_, h) =>
            String.fromCharCode(parseInt(h, 16)),
        );
}

async function decompressDeflateRaw(compressedBytes) {
    if (typeof DecompressionStream !== "undefined") {
        const ds = new DecompressionStream("deflate-raw");
        const writer = ds.writable.getWriter();
        writer.write(compressedBytes);
        writer.close();
        const reader = ds.readable.getReader();
        const chunks = [];
        while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            chunks.push(value);
        }
        const totalLen = chunks.reduce((acc, c) => acc + c.length, 0);
        const result = new Uint8Array(totalLen);
        let offset = 0;
        for (const c of chunks) {
            result.set(c, offset);
            offset += c.length;
        }
        return result;
    }
    if (typeof require !== "undefined") {
        try {
            const zlib = require("zlib");
            const buf = zlib.inflateRawSync(compressedBytes);
            return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
        } catch (e) {}
    }
    throw new Error(
        "DecompressionStream is not supported in this environment.",
    );
}

async function unzipEntries(arrayBuffer) {
    const bytes = new Uint8Array(arrayBuffer);
    const view = new DataView(arrayBuffer);
    const entries = {};

    let eocdOffset = -1;
    for (
        let i = bytes.length - 22;
        i >= Math.max(0, bytes.length - 65536);
        i--
    ) {
        if (view.getUint32(i, true) === 0x06054b50) {
            eocdOffset = i;
            break;
        }
    }
    if (eocdOffset === -1) throw new Error("Invalid ZIP file: EOCD not found");

    const cdCount = view.getUint16(eocdOffset + 10, true);
    const cdOffset = view.getUint32(eocdOffset + 16, true);

    let p = cdOffset;
    for (let i = 0; i < cdCount; i++) {
        if (view.getUint32(p, true) !== 0x02014b50) break;
        const method = view.getUint16(p + 10, true);
        const compSize = view.getUint32(p + 20, true);
        const uncompSize = view.getUint32(p + 24, true);
        const nameLen = view.getUint16(p + 28, true);
        const extraLen = view.getUint16(p + 30, true);
        const commentLen = view.getUint16(p + 32, true);
        const localOffset = view.getUint32(p + 42, true);

        const nameBytes = bytes.slice(p + 46, p + 46 + nameLen);
        let fileName = new TextDecoder("utf-8").decode(nameBytes);
        fileName = fileName.replace(/\\/g, "/");

        const locNameLen = view.getUint16(localOffset + 26, true);
        const locExtraLen = view.getUint16(localOffset + 28, true);
        const dataStart = localOffset + 30 + locNameLen + locExtraLen;
        const compressedData = bytes.slice(dataStart, dataStart + compSize);

        entries[fileName] = {
            method,
            compSize,
            uncompSize,
            compressedData,
        };

        p += 46 + nameLen + extraLen + commentLen;
    }

    async function getFileText(path) {
        const norm = path.replace(/\\/g, "/").toLowerCase();
        let entry = entries[path];
        if (!entry) {
            const key = Object.keys(entries).find(
                (k) => k.toLowerCase() === norm,
            );
            if (key) entry = entries[key];
        }
        if (!entry) return null;

        let uncompressedBytes;
        if (entry.method === 0) {
            uncompressedBytes = entry.compressedData;
        } else if (entry.method === 8) {
            uncompressedBytes = await decompressDeflateRaw(
                entry.compressedData,
            );
        } else {
            throw new Error(
                `Unsupported ZIP compression method: ${entry.method}`,
            );
        }
        return new TextDecoder("utf-8").decode(uncompressedBytes);
    }

    return { entries, getFileText };
}

function parseSharedStrings(xml) {
    if (!xml) return [];
    const strings = [];
    const siRegex = /<si\b[^>]*>([\s\S]*?)<\/si>/gi;
    let match;
    while ((match = siRegex.exec(xml)) !== null) {
        const siBody = match[1];
        const tRegex = /<t\b[^>]*>([\s\S]*?)<\/t>/gi;
        let textParts = [];
        let tMatch;
        while ((tMatch = tRegex.exec(siBody)) !== null) {
            textParts.push(unescapeXml(tMatch[1]));
        }
        strings.push(textParts.join(""));
    }
    return strings;
}

function parseSheetXmlToRows(sheetXml, sharedStrings) {
    const rows = [];
    const rowRegex = /<row\b([^>]*)>([\s\S]*?)<\/row>/gi;
    let rowMatch;

    while ((rowMatch = rowRegex.exec(sheetXml)) !== null) {
        const rowAttrs = rowMatch[1];
        const rowBody = rowMatch[2];
        const rAttrMatch = /r="(\d+)"/.exec(rowAttrs);
        const rowIndex = rAttrMatch
            ? parseInt(rAttrMatch[1], 10) - 1
            : rows.length;

        const cellRegex = /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/gi;
        let cellMatch;
        const rowCells = [];

        while ((cellMatch = cellRegex.exec(rowBody)) !== null) {
            const cAttrs = cellMatch[1];
            const cBody = cellMatch[2] || "";

            const refMatch = /r="([A-Za-z]+)(\d+)"/.exec(cAttrs);
            const typeMatch = /t="([^"]+)"/.exec(cAttrs);
            const cellType = typeMatch ? typeMatch[1] : "n";

            let colIndex = rowCells.length;
            if (refMatch) {
                colIndex = colLetterToIndex(refMatch[1].toUpperCase());
            }

            let val = "";
            if (cellType === "s") {
                const vMatch = /<v>(\d+)<\/v>/.exec(cBody);
                if (vMatch) {
                    const sIndex = parseInt(vMatch[1], 10);
                    val = sharedStrings[sIndex] || "";
                }
            } else if (cellType === "inlineStr") {
                const tMatch = /<t\b[^>]*>([\s\S]*?)<\/t>/.exec(cBody);
                if (tMatch) val = unescapeXml(tMatch[1]);
            } else if (cellType === "str") {
                const vMatch = /<v>([\s\S]*?)<\/v>/.exec(cBody);
                if (vMatch) val = unescapeXml(vMatch[1]);
            } else if (cellType === "b") {
                const vMatch = /<v>([01])<\/v>/.exec(cBody);
                val = vMatch && vMatch[1] === "1" ? "TRUE" : "FALSE";
            } else {
                const vMatch = /<v>([\s\S]*?)<\/v>/.exec(cBody);
                if (vMatch) val = vMatch[1].trim();
            }

            while (rowCells.length < colIndex) {
                rowCells.push("");
            }
            rowCells[colIndex] = val;
        }

        while (rows.length < rowIndex) {
            rows.push([]);
        }
        rows[rowIndex] = rowCells;
    }

    return rows;
}

function rowsToCsv(rows) {
    return rows
        .map((row) => {
            return row
                .map((cell) => {
                    const str = String(cell == null ? "" : cell);
                    if (
                        str.includes(",") ||
                        str.includes('"') ||
                        str.includes("\n") ||
                        str.includes("\r")
                    ) {
                        return '"' + str.replace(/"/g, '""') + '"';
                    }
                    return str;
                })
                .join(",");
        })
        .join("\n");
}

async function parseXlsxNative(arrayBuffer) {
    const zip = await unzipEntries(arrayBuffer);
    const sharedStringsXml = await zip.getFileText("xl/sharedStrings.xml");
    const sharedStrings = parseSharedStrings(sharedStringsXml);

    let sheetXml = await zip.getFileText("xl/worksheets/sheet1.xml");
    if (!sheetXml) {
        const sheetPath = Object.keys(zip.entries).find(
            (p) =>
                p.toLowerCase().includes("worksheets/sheet") &&
                p.toLowerCase().endsWith(".xml"),
        );
        if (sheetPath) {
            sheetXml = await zip.getFileText(sheetPath);
        }
    }
    if (!sheetXml) {
        throw new Error("Could not find any worksheet inside Excel workbook.");
    }

    const rows = parseSheetXmlToRows(sheetXml, sharedStrings);
    return rowsToCsv(rows);
}

async function parseXlsxToCsv(arrayBuffer) {
    if (
        typeof XLSX !== "undefined" &&
        typeof XLSX.read === "function" &&
        XLSX.utils &&
        typeof XLSX.utils.sheet_to_csv === "function"
    ) {
        try {
            const workbook = XLSX.read(new Uint8Array(arrayBuffer), {
                type: "array",
            });
            if (
                workbook &&
                workbook.SheetNames &&
                workbook.SheetNames.length > 0
            ) {
                const sheet = workbook.Sheets[workbook.SheetNames[0]];
                const csv = XLSX.utils.sheet_to_csv(sheet);
                if (csv && csv.trim()) return csv;
            }
        } catch (e) {
            console.warn("SheetJS fallback failed, using native parser:", e);
        }
    }
    return await parseXlsxNative(arrayBuffer);
}

async function decompressPdfBytes(bytes) {
    if (
        typeof Response !== "undefined" &&
        typeof DecompressionStream !== "undefined"
    ) {
        try {
            const stream = new Response(bytes).body.pipeThrough(
                new DecompressionStream("deflate"),
            );
            const ab = await new Response(stream).arrayBuffer();
            return new Uint8Array(ab);
        } catch (e1) {
            try {
                const stream = new Response(bytes).body.pipeThrough(
                    new DecompressionStream("deflate-raw"),
                );
                const ab = await new Response(stream).arrayBuffer();
                return new Uint8Array(ab);
            } catch (e2) {}
        }
    }
    if (typeof require !== "undefined") {
        try {
            const zlib = require("zlib");
            let buf;
            try {
                buf = zlib.inflateSync(bytes);
            } catch (e) {
                buf = zlib.inflateRawSync(bytes);
            }
            return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
        } catch (e3) {}
    }
    return bytes;
}

async function extractPdfTextNative(arrayBuffer) {
    const bytes = new Uint8Array(arrayBuffer);
    const latin = new TextDecoder("latin1").decode(bytes);

    const objRegex = /(\d+)\s+(\d+)\s+obj/g;
    let m;
    const objectStarts = [];
    while ((m = objRegex.exec(latin)) !== null) {
        objectStarts.push({ id: m[1], pos: m.index });
    }

    const objects = new Map();
    for (let i = 0; i < objectStarts.length; i++) {
        const cur = objectStarts[i];
        const nextPos =
            i + 1 < objectStarts.length
                ? objectStarts[i + 1].pos
                : latin.length;
        const body = latin.substring(cur.pos, nextPos);
        objects.set(cur.id, { body, pos: cur.pos });
    }

    async function getStreamData(obj) {
        if (!obj) return null;
        const { body, pos } = obj;
        const relStream = body.indexOf("stream");
        if (relStream === -1) return null;
        let dStart = pos + relStream + 6;
        if (bytes[dStart] === 0x0d && bytes[dStart + 1] === 0x0a) dStart += 2;
        else if (bytes[dStart] === 0x0a || bytes[dStart] === 0x0d) dStart += 1;

        let len = -1;
        const lenMatch = body.match(/\/Length\s+(\d+)/);
        if (lenMatch) len = parseInt(lenMatch[1], 10);

        let rawBytes;
        if (len > 0) {
            rawBytes = bytes.slice(dStart, dStart + len);
        } else {
            const relEnd = body.indexOf("endstream");
            if (relEnd === -1) return null;
            let dEnd = pos + relEnd;
            while (
                dEnd > dStart &&
                (bytes[dEnd - 1] === 0x0a ||
                    bytes[dEnd - 1] === 0x0d ||
                    bytes[dEnd - 1] === 0x20)
            ) {
                dEnd--;
            }
            rawBytes = bytes.slice(dStart, dEnd);
        }

        if (body.includes("/FlateDecode")) {
            return await decompressPdfBytes(rawBytes);
        }
        return rawBytes;
    }

    const fontToCMap = new Map();
    for (const [id, obj] of objects.entries()) {
        const body = obj.body;
        if (
            body.includes("/Type /Font") ||
            body.includes("/Type/Font") ||
            body.includes("/ToUnicode")
        ) {
            const uMatch = body.match(/\/ToUnicode\s+(\d+)\s+\d+\s+R/);
            if (uMatch) {
                const cmapStream = await getStreamData(objects.get(uMatch[1]));
                if (cmapStream) {
                    const cmapText = new TextDecoder("latin1").decode(
                        cmapStream,
                    );
                    const charMap = new Map();

                    const bfcharRegex = /beginbfchar([\s\S]*?)endbfchar/g;
                    let bfMatch;
                    while ((bfMatch = bfcharRegex.exec(cmapText)) !== null) {
                        const lines = bfMatch[1].trim().split(/\s+/);
                        for (let i = 0; i < lines.length - 1; i += 2) {
                            const src = lines[i]
                                .replace(/[<>]/g, "")
                                .toLowerCase();
                            const dstHex = lines[i + 1].replace(/[<>]/g, "");
                            let str = "";
                            for (let j = 0; j < dstHex.length; j += 4) {
                                str += String.fromCharCode(
                                    parseInt(dstHex.substr(j, 4), 16),
                                );
                            }
                            charMap.set(src, str);
                        }
                    }

                    const bfrangeRegex = /beginbfrange([\s\S]*?)endbfrange/g;
                    let bfrMatch;
                    while ((bfrMatch = bfrangeRegex.exec(cmapText)) !== null) {
                        const tokens = bfrMatch[1].trim().split(/\s+/);
                        let ti = 0;
                        while (ti < tokens.length) {
                            const start = tokens[ti++].replace(/[<>]/g, "");
                            const end = tokens[ti++].replace(/[<>]/g, "");
                            const target = tokens[ti++];
                            if (!start || !end || !target) break;
                            const sCode = parseInt(start, 16);
                            const eCode = parseInt(end, 16);
                            let tCode = parseInt(
                                target.replace(/[<>]/g, ""),
                                16,
                            );
                            for (let c = sCode; c <= eCode; c++) {
                                charMap.set(
                                    c
                                        .toString(16)
                                        .padStart(start.length, "0")
                                        .toLowerCase(),
                                    String.fromCharCode(tCode++),
                                );
                            }
                        }
                    }

                    fontToCMap.set(id, charMap);
                }
            }
        }
    }

    const fontResRegex = /\/([Ff]\d+)\s+(\d+)\s+\d+\s+R/g;
    const fontResMap = new Map();
    while ((m = fontResRegex.exec(latin)) !== null) {
        fontResMap.set(m[1], m[2]);
    }

    const contentIds = [];
    for (const [id, obj] of objects.entries()) {
        const body = obj.body;
        const cMatch = body.match(
            /\/Contents\s+(?:\[([^\]]+)\]|(\d+)\s+\d+\s+R)/,
        );
        if (cMatch) {
            if (cMatch[2]) {
                contentIds.push(cMatch[2]);
            } else if (cMatch[1]) {
                const sub = cMatch[1].match(/\d+/g);
                if (sub) {
                    for (let s of sub) contentIds.push(s);
                }
            }
        }
    }

    let fullText = "";
    for (const cId of contentIds) {
        const stream = await getStreamData(objects.get(cId));
        if (!stream) continue;
        const contentStr = new TextDecoder("latin1").decode(stream);

        let currentFont = null;
        const opRegex = new RegExp(
            "/([Ff]\\d+)\\s+[\\d.]+\\s+Tf|" +
                "<([0-9a-fA-F]+)>\\s*Tj|" +
                "\\(([^)]*)\\)\\s*Tj|" +
                "\\[([^\\]]*)\\]\\s*TJ|" +
                "(-?[\\d.]+)\\s+(-?[\\d.]+)\\s+(?:Tm|Td|TD)|" +
                "T\\*|/ActualText\\s*<([0-9a-fA-F]+)>\\s*>>\\s*BDC|EMC",
            "g",
        );
        let m2;
        let inActual = false;
        let actualText = "";
        let lastY = null;
        let curLine = "";

        while ((m2 = opRegex.exec(contentStr)) !== null) {
            const [
                full,
                fontName,
                hexTj,
                strTj,
                arrayTJ,
                xVal,
                yVal,
                actualHex,
            ] = m2;
            if (fontName) {
                const fId = fontResMap.get(fontName);
                currentFont = fId ? fontToCMap.get(fId) : null;
            } else if (actualHex) {
                inActual = true;
                actualText = "";
                for (let i = 0; i < actualHex.length; i += 4) {
                    actualText += String.fromCharCode(
                        parseInt(actualHex.substr(i, 4), 16),
                    );
                }
            } else if (full === "EMC") {
                if (inActual) {
                    curLine += actualText;
                    inActual = false;
                }
            } else if (hexTj) {
                if (inActual) continue;
                const h = hexTj.toLowerCase();
                if (currentFont) {
                    for (let i = 0; i < h.length; i += 2) {
                        curLine += currentFont.get(h.substr(i, 2)) || "";
                    }
                }
            } else if (strTj) {
                if (inActual) continue;
                curLine += strTj;
            } else if (arrayTJ) {
                if (inActual) continue;
                const sub = /<([0-9a-fA-F]+)>|\(([^)]*)\)|(-?[\d.]+)/g;
                let sm;
                while ((sm = sub.exec(arrayTJ)) !== null) {
                    if (sm[1] && currentFont) {
                        const h = sm[1].toLowerCase();
                        for (let i = 0; i < h.length; i += 2) {
                            curLine += currentFont.get(h.substr(i, 2)) || "";
                        }
                    } else if (sm[2]) {
                        curLine += sm[2];
                    } else if (sm[3]) {
                        if (parseFloat(sm[3]) < -180 && !curLine.endsWith(" "))
                            curLine += " ";
                    }
                }
            } else if (yVal !== undefined) {
                const y = parseFloat(yVal);
                if (lastY !== null && Math.abs(y - lastY) > 4) {
                    if (curLine.trim()) fullText += curLine.trim() + "\n";
                    curLine = "";
                } else if (curLine && !curLine.endsWith(" ")) {
                    curLine += " ";
                }
                lastY = y;
            } else if (full === "T*") {
                if (curLine.trim()) fullText += curLine.trim() + "\n";
                curLine = "";
            }
        }
        if (curLine.trim()) fullText += curLine.trim() + "\n";
    }

    return fullText;
}

async function parsePdfToCsv(arrayBuffer, fileName) {
    const extractedText = await extractPdfTextNative(arrayBuffer);
    if (!extractedText || !extractedText.trim()) {
        throw new Error(
            "Could not extract readable text from PDF. The file may be" +
                " image-only or encrypted.",
        );
    }

    const noSpaces = extractedText.replace(/\s+/g, "").toLowerCase();
    const isPearler =
        noSpaces.includes("pearler") ||
        (noSpaces.includes("transactionstatement") &&
            (noSpaces.includes("accountno") ||
                noSpaces.includes("statementdate")));

    if (isPearler) {
        if (
            noSpaces.includes("notransactions") ||
            noSpaces.includes("0transactions")
        ) {
            return (
                "PEARLER_STATEMENT_EMPTY:" +
                (fileName || "pearler-transaction-statement.pdf")
            );
        }

        const rows = [];
        const lines = extractedText.split("\n");
        let inTransactions = false;

        for (let line of lines) {
            const l = line.trim();
            if (!l) continue;
            if (
                l.toLowerCase().includes("date") &&
                l.toLowerCase().includes("description")
            ) {
                inTransactions = true;
                continue;
            }
            if (inTransactions) {
                if (
                    l.toLowerCase().includes("generated on") ||
                    l.toLowerCase().includes("total") ||
                    l.toLowerCase().includes("page ")
                ) {
                    break;
                }
                const dateMatch = l.match(
                    /\b(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})\b/,
                );
                const date = dateMatch ? dateMatch[1] : "";
                const lineWithoutDate = dateMatch
                    ? l.replace(dateMatch[0], "")
                    : l;

                const isBuy = /\b(buy|purchase|auto-invest|reinvest)\b/i.test(
                    lineWithoutDate,
                );
                const isSell = /\b(sell|disposal)\b/i.test(lineWithoutDate);

                const tickerCandidates =
                    lineWithoutDate.match(/\b([A-Za-z0-9]{3,5})\b/g) || [];
                const reservedWords = new Set([
                    "BUY",
                    "SELL",
                    "UNIT",
                    "UNITS",
                    "SHARE",
                    "SHARES",
                    "DATE",
                    "PRICE",
                    "TOTAL",
                    "AUD",
                    "USD",
                    "CASH",
                ]);
                let ticker = "";
                for (const cand of tickerCandidates) {
                    if (
                        !/^\d+$/.test(cand) &&
                        !reservedWords.has(cand.toUpperCase())
                    ) {
                        ticker = cand.toUpperCase();
                        break;
                    }
                }

                const qtyMatch =
                    lineWithoutDate.match(
                        /(\d+(?:\.\d+)?)\s*(?:units|shares|@)/i,
                    ) ||
                    lineWithoutDate.match(/(?:buy|sell)\s+(\d+(?:\.\d+)?)/i);
                const priceMatch =
                    lineWithoutDate.match(/@\s*\$?(\d+(?:\.\d+)?)/i) ||
                    lineWithoutDate.match(/\$(\d+(?:\.\d+)?)/);

                if (ticker && (isBuy || isSell)) {
                    const tradeType = isSell ? "Sell" : "Buy";
                    const qty = qtyMatch ? qtyMatch[1] : "";
                    const price = priceMatch ? priceMatch[1] : "";
                    rows.push(`${date},${ticker},${tradeType},${qty},${price}`);
                }
            }
        }

        if (rows.length > 0) {
            return "Date,Symbol,Trade Type,Quantity,Price\n" + rows.join("\n");
        }
        return (
            "PEARLER_STATEMENT_EMPTY:" +
            (fileName || "pearler-transaction-statement.pdf")
        );
    }

    return extractedText;
}

let sheetJsLoadingPromise = null;
async function loadSheetJs() {
    if (typeof XLSX !== "undefined" && typeof XLSX.read === "function") {
        return window.XLSX;
    }
    if (typeof document === "undefined") {
        if (typeof require !== "undefined") {
            try {
                return require("xlsx");
            } catch (e) {}
        }
        return null;
    }
    // Zero-knowledge & offline integrity guarantee: do not inject remote CDN
    // scripts into client runtime.
    return null;
}

function parseHtmlTableToCsv(html) {
    const rows = [];
    const trRegex = /<tr\b[^>]*>([\s\S]*?)<\/tr>/gi;
    let trMatch;
    while ((trMatch = trRegex.exec(html)) !== null) {
        const cellRegex = /<(?:td|th)\b[^>]*>([\s\S]*?)<\/(?:td|th)>/gi;
        let cMatch;
        const row = [];
        while ((cMatch = cellRegex.exec(trMatch[1])) !== null) {
            let text = cMatch[1].replace(/<[^>]+>/g, "").trim();
            text = unescapeXml(text);
            row.push(text);
        }
        if (row.length > 0) rows.push(row);
    }
    return rowsToCsv(rows);
}

async function parseXlsToCsv(arrayBuffer, rawText) {
    let text = rawText;
    if (!text && arrayBuffer) {
        try {
            const headBytes = new Uint8Array(
                arrayBuffer,
                0,
                Math.min(512, arrayBuffer.byteLength),
            );
            const headStr = new TextDecoder("utf-8").decode(headBytes);
            if (
                headStr.includes("<html") ||
                headStr.includes("<table") ||
                headStr.includes("<!DOCTYPE")
            ) {
                text = new TextDecoder("utf-8").decode(arrayBuffer);
            }
        } catch (e) {}
    }

    if (text && (text.includes("<table") || text.includes("<html"))) {
        const csv = parseHtmlTableToCsv(text);
        if (csv && csv.trim()) return csv;
    }

    const xlsxLib = await loadSheetJs();
    if (xlsxLib && typeof xlsxLib.read === "function" && xlsxLib.utils) {
        const workbook = xlsxLib.read(new Uint8Array(arrayBuffer), {
            type: "array",
        });
        if (workbook && workbook.SheetNames && workbook.SheetNames.length > 0) {
            const sheet = workbook.Sheets[workbook.SheetNames[0]];
            const csv = xlsxLib.utils.sheet_to_csv(sheet);
            if (csv && csv.trim()) return csv;
        }
    }

    throw new Error(
        "Binary Excel (.xls) files are not supported in offline mode. " +
            "Please convert to modern Excel (.xlsx) or CSV format.",
    );
}

async function readFileAsArrayBuffer(file) {
    if (typeof file.arrayBuffer === "function") {
        return await file.arrayBuffer();
    }
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () =>
            reject(new Error("Failed to read file as ArrayBuffer"));
        reader.readAsArrayBuffer(file);
    });
}

async function readFileAsText(file) {
    if (typeof file.text === "function") {
        return await file.text();
    }
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error("Failed to read file as text"));
        reader.readAsText(file);
    });
}

async function handleCsvFileSelect(file) {
    if (!file) return;
    hideCsvError();

    const name = file.name || "";
    const lowerName = name.toLowerCase();
    const isXlsxOrXlsm =
        lowerName.endsWith(".xlsx") ||
        lowerName.endsWith(".xlsm") ||
        (file.type && file.type.includes("spreadsheetml"));
    const isXls =
        lowerName.endsWith(".xls") ||
        (file.type && file.type.includes("ms-excel"));
    const isPdf =
        lowerName.endsWith(".pdf") || (file.type && file.type.includes("pdf"));
    const isCsv =
        lowerName.endsWith(".csv") ||
        (file.type &&
            (file.type.includes("csv") || file.type.includes("text"))) ||
        (!lowerName.includes(".") && !isXlsxOrXlsm && !isXls && !isPdf);

    if (!isCsv && !isXlsxOrXlsm && !isXls && !isPdf) {
        showCsvError(
            "Please select a valid CSV (.csv), Excel (.xlsx, .xls, .xlsm)," +
                " or PDF (.pdf) file.",
        );
        return;
    }

    try {
        const fileSize =
            file.size ||
            (file.content &&
                (file.content.byteLength || file.content.length)) ||
            0;
        if (isPdf) {
            let arrayBuffer;
            if (file.content instanceof ArrayBuffer) {
                arrayBuffer = file.content;
            } else if (
                typeof Buffer !== "undefined" &&
                Buffer.isBuffer(file.content)
            ) {
                arrayBuffer = file.content.buffer.slice(
                    file.content.byteOffset,
                    file.content.byteOffset + file.content.byteLength,
                );
            } else {
                arrayBuffer = await readFileAsArrayBuffer(file);
            }
            const csvText = await parsePdfToCsv(arrayBuffer, file.name);
            processCsvText(csvText, file.name, fileSize);
        } else if (isXlsxOrXlsm) {
            let arrayBuffer;
            if (file.content instanceof ArrayBuffer) {
                arrayBuffer = file.content;
            } else if (
                typeof Buffer !== "undefined" &&
                Buffer.isBuffer(file.content)
            ) {
                arrayBuffer = file.content.buffer.slice(
                    file.content.byteOffset,
                    file.content.byteOffset + file.content.byteLength,
                );
            } else {
                arrayBuffer = await readFileAsArrayBuffer(file);
            }
            const csvText = await parseXlsxToCsv(arrayBuffer);
            if (!csvText || !csvText.trim()) {
                showCsvError(
                    "The Excel spreadsheet contains no data or could not" +
                        " be read.",
                );
                resetCsvDropState();
                return;
            }
            processCsvText(csvText, file.name, fileSize);
        } else if (isXls) {
            let arrayBuffer = null;
            let text = null;
            if (typeof file.content === "string") {
                text = file.content;
            } else if (file.content instanceof ArrayBuffer) {
                arrayBuffer = file.content;
            } else if (
                typeof Buffer !== "undefined" &&
                Buffer.isBuffer(file.content)
            ) {
                arrayBuffer = file.content.buffer.slice(
                    file.content.byteOffset,
                    file.content.byteOffset + file.content.byteLength,
                );
            } else {
                arrayBuffer = await readFileAsArrayBuffer(file);
            }
            const csvText = await parseXlsToCsv(arrayBuffer, text);
            if (!csvText || !csvText.trim()) {
                showCsvError(
                    "The Excel (.xls) file contains no data or could not" +
                        " be read.",
                );
                resetCsvDropState();
                return;
            }
            processCsvText(csvText, file.name, fileSize);
        } else {
            let text;
            if (typeof file.content === "string") {
                text = file.content;
            } else {
                text = await readFileAsText(file);
            }
            processCsvText(text, file.name, fileSize);
        }
    } catch (err) {
        console.error("Error processing file:", err);
        showCsvError(
            "Failed to parse file: " + (err.message || "Unknown error"),
        );
        resetCsvDropState();
    }
}

function processCsvText(text, fileName, fileSize) {
    hideCsvError();
    const select = document.getElementById("csvFormatSelect");
    let formatId = select && select.value ? select.value : "generic_shares";

    if (
        typeof text === "string" &&
        text.startsWith("PEARLER_STATEMENT_EMPTY:")
    ) {
        if (select) {
            select.value = "pearler";
        }
        updateCsvGuide("pearler");
        const supportedEl = document.getElementById("csvSupportedFormats");
        if (supportedEl) {
            supportedEl.textContent = "Pearler PDF Statement Detected";
            supportedEl.classList.add("detected");
        }
        displayCsvFileLoaded(fileName, fileSize, 0);
        const btnImport = document.getElementById("btnImportCsv");
        if (btnImport) btnImport.disabled = true;
        stagedCsvHoldings = null;
        stagedCsvMode = null;
        stagedCsvText = null;
        stagedCsvFileName = fileName || "pearler-transaction-statement.pdf";
        showCsvError(
            "This Pearler statement contains no transactions or trade" +
                " history to calculate holdings from.",
        );
        return;
    }

    let adapter = BrokerRegistry.get(formatId);

    if (!adapter) {
        showCsvError("Selected format parser was not found.");
        return;
    }

    const isGenericMode =
        formatId === "generic_shares" || formatId === "generic_value";
    let autoDetected = null;
    let autoResult = null;

    // 1. Signature-based targeted detection for confirmed broker formats
    // Runs ONLY when a generic format is selected, BEFORE generic parse runs.
    // This prevents loose generic aliases (Symbol, Code, Quantity, Price) from
    // eagerly
    // misinterpreting transaction histories (like Betashares Direct) as
    // hundreds of holdings.
    if (isGenericMode) {
        const parsedRows = parseCsvText(text);
        if (parsedRows && parsedRows.length > 0) {
            for (let r = 0; r < Math.min(parsedRows.length, 5); r++) {
                const row = parsedRows[r];
                if (!row || row.length === 0) continue;
                const normalized = row.map((c) =>
                    String(c || "")
                        .trim()
                        .toLowerCase(),
                );

                // Pearler signature: contains "trade type" column header
                if (
                    normalized.includes("trade type") ||
                    normalized.includes("trade_type")
                ) {
                    const pAdapter = BrokerRegistry.get("pearler");
                    if (pAdapter) {
                        const pRes = pAdapter.parse(text);
                        if (pRes && pRes.success) {
                            autoDetected = pAdapter;
                            autoResult = pRes;
                            break;
                        }
                    }
                }

                // Betashares Direct signature: leftmost column has title
                // "Effective Date"
                if (
                    normalized.length > 0 &&
                    normalized[0] === "effective date"
                ) {
                    const bAdapter = BrokerRegistry.get("betashares_direct");
                    if (bAdapter) {
                        const bRes = bAdapter.parse(text);
                        if (bRes && bRes.success) {
                            autoDetected = bAdapter;
                            autoResult = bRes;
                            break;
                        }
                    }
                }

                // CommSec signature: leftmost column has title "Confirmation
                // Number"
                if (
                    normalized.length > 0 &&
                    (normalized[0] === "confirmation number" ||
                        normalized[0] === "confirmation no" ||
                        normalized[0] === "confirmation no.")
                ) {
                    const cAdapter = BrokerRegistry.get("commsec");
                    if (cAdapter) {
                        const cRes = cAdapter.parse(text);
                        if (cRes && cRes.success) {
                            autoDetected = cAdapter;
                            autoResult = cRes;
                            break;
                        }
                    }
                }

                // Nabtrade signature: column to the right of "Quantity" is
                // titled "Available"
                const qtyIdx = normalized.indexOf("quantity");
                if (
                    qtyIdx !== -1 &&
                    qtyIdx + 1 < normalized.length &&
                    normalized[qtyIdx + 1] === "available"
                ) {
                    const nAdapter = BrokerRegistry.get("nabtrade");
                    if (nAdapter) {
                        const nRes = nAdapter.parse(text);
                        if (nRes && nRes.success) {
                            autoDetected = nAdapter;
                            autoResult = nRes;
                            break;
                        }
                    }
                }

                // Vanguard signature: contains "product id" column header
                if (
                    normalized.includes("product id") ||
                    normalized.includes("product_id")
                ) {
                    const vAdapter = BrokerRegistry.get("vanguard");
                    if (vAdapter) {
                        const vRes = vAdapter.parse(text);
                        if (vRes && vRes.success) {
                            autoDetected = vAdapter;
                            autoResult = vRes;
                            break;
                        }
                    }
                }
            }
        }
    }

    let result = null;
    if (autoDetected && autoResult) {
        formatId = autoDetected.id;
        adapter = autoDetected;
        result = autoResult;
        if (select) {
            select.value = formatId;
        }
        updateCsvGuide(formatId);

        const supportedEl = document.getElementById("csvSupportedFormats");
        if (supportedEl) {
            supportedEl.textContent = `${adapter.name} Format Detected`;
            supportedEl.classList.add("detected");
        }
    } else {
        result = adapter.parse(text);
        if (!result.success) {
            showCsvError(result.error || "Failed to parse CSV file.");
            resetCsvDropState();
            return;
        }
    }

    stagedCsvHoldings = result.holdings;
    stagedCsvMode = result.mode;
    stagedCsvText = text;
    stagedCsvFileName = fileName || "holdings.csv";

    displayCsvFileLoaded(fileName, fileSize, result.holdings.length);
}

function displayCsvFileLoaded(fileName, fileSize, count) {
    const dropZone = document.getElementById("csvDropZone");
    const idleState = document.getElementById("csvDropIdleState");
    const activeState = document.getElementById("csvDropActiveState");
    const nameEl = document.getElementById("csvFileName");
    const sizeEl = document.getElementById("csvFileSize");
    const countEl = document.getElementById("csvHoldingCountText");
    const btnImport = document.getElementById("btnImportCsv");

    if (dropZone) dropZone.classList.add("has-file");
    if (idleState) idleState.style.display = "none";
    if (activeState) activeState.style.display = "flex";

    if (nameEl) {
        nameEl.textContent = fileName || "holdings.csv";
        nameEl.innerText = fileName || "holdings.csv";
    }
    if (sizeEl) {
        sizeEl.textContent = formatBytes(fileSize);
        sizeEl.innerText = formatBytes(fileSize);
    }
    if (countEl) {
        const s = count === 1 ? "" : "s";
        const countStr = `${count} holding${s} ready to import`;
        countEl.textContent = countStr;
        countEl.innerText = countStr;
    }
    if (btnImport) btnImport.disabled = false;
}

function removeSelectedCsv(event) {
    if (event) event.stopPropagation();
    resetCsvDropState();
    hideCsvError();
}

function resetCsvDropState() {
    stagedCsvHoldings = null;
    stagedCsvMode = null;
    stagedCsvText = null;
    stagedCsvFileName = null;

    const dropZone = document.getElementById("csvDropZone");
    const idleState = document.getElementById("csvDropIdleState");
    const activeState = document.getElementById("csvDropActiveState");
    const btnImport = document.getElementById("btnImportCsv");
    const fileInput = document.getElementById("csvFileInput");
    const supportedEl = document.getElementById("csvSupportedFormats");

    if (dropZone) {
        dropZone.classList.remove("has-file");
        dropZone.classList.remove("dragover");
    }
    if (idleState) idleState.style.display = "flex";
    if (activeState) activeState.style.display = "none";
    if (btnImport) btnImport.disabled = true;
    if (fileInput) fileInput.value = "";
    if (supportedEl) {
        supportedEl.textContent =
            "File formats supported: .csv .xlsx .xlsm .xls .pdf";
        supportedEl.classList.remove("detected");
    }
}

function showCsvError(msg) {
    const banner = document.getElementById("csvErrorBanner");
    if (banner) {
        banner.textContent = msg;
        banner.innerText = msg;
        banner.style.display = "flex";
    }
}

function hideCsvError() {
    const banner = document.getElementById("csvErrorBanner");
    if (banner) {
        banner.textContent = "";
        banner.innerText = "";
        banner.style.display = "none";
    }
}

function executeCsvImport() {
    if (!stagedCsvHoldings || stagedCsvHoldings.length === 0) {
        showCsvError("No holdings ready to import.");
        return;
    }

    // Build a lookup map of existing target weights by normalized ticker
    const existingWeightMap = new Map();
    if (Array.isArray(holdingsData)) {
        holdingsData.forEach((h) => {
            const ticker = (h.t || "").trim().toUpperCase();
            if (
                ticker &&
                h.w !== undefined &&
                h.w !== null &&
                String(h.w).trim() !== ""
            ) {
                existingWeightMap.set(ticker, String(h.w).trim());
            }
        });
    }

    currentSortField = "none";
    currentSortDirection = "desc";
    holdingsData = stagedCsvHoldings.map((h, idx) => {
        const ticker = (h.t || "").trim().toUpperCase();
        let weight =
            h.w !== undefined && h.w !== null ? String(h.w).trim() : "";

        // If imported holding has no weight specified, preserve existing
        // weight if holding matches
        if (weight === "" && existingWeightMap.has(ticker)) {
            weight = existingWeightMap.get(ticker);
        }

        return {
            t: h.t || "",
            v: h.v || "",
            p: h.p || "",
            q: h.q || "",
            w: weight,
            _originalIndex: idx,
        };
    });

    if (stagedCsvMode === "shares") {
        onSettingInputModeToggle(true);
        const toggle = document.getElementById("settingInputModeToggle");
        if (toggle) toggle.checked = true;
    } else if (stagedCsvMode === "value") {
        onSettingInputModeToggle(false);
        const toggle = document.getElementById("settingInputModeToggle");
        if (toggle) toggle.checked = false;
    }

    renderTableHeaders();
    renderRows();
    updateWeightSummary();
    saveFormData();

    const count = holdingsData.length;
    const isExcel =
        stagedCsvFileName &&
        (stagedCsvFileName.toLowerCase().endsWith(".xlsx") ||
            stagedCsvFileName.toLowerCase().endsWith(".xlsm") ||
            stagedCsvFileName.toLowerCase().endsWith(".xls"));
    const fileTypeLabel = isExcel ? "Excel" : "CSV";

    closeCsvModal();

    const s = count === 1 ? "" : "s";
    const msg =
        `Successfully imported ${count} holding${s} from ` +
        fileTypeLabel;
    if (
        typeof isOnboardingOpen === "function" &&
        isOnboardingOpen() &&
        typeof showOnboardingImportNotice === "function"
    ) {
        showOnboardingImportNotice(msg);
        return;
    }

    const noticeEl = document.getElementById("calcNotice");
    if (noticeEl) {
        noticeEl.style.display = "block";
        noticeEl.style.color = "var(--accent)";
        noticeEl.textContent = msg;
        noticeEl.innerText = msg;
        setTimeout(() => {
            if (noticeEl.textContent.includes("Successfully imported")) {
                noticeEl.style.display = "none";
                noticeEl.style.color = "";
            }
        }, 4000);
    }
}

// Close active modals on Escape key
document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" || e.keyCode === 27) {
        ModalManager.closeTopmostOnEscape();
    }
});

// =========================================================================
// SUB-SYSTEM 3: ZERO-KNOWLEDGE CRYPTO & CLOUD SYNC ENGINE
// - PBKDF2 (100k iter SHA-256) Key Derivation & AES-256-GCM Vault Encryption
// - Emergency Recovery Keys & Clean Slate OTP Reset Verification
// - Cloudflare D1 Sync Service Adapter (Syncing, Conflict Resolution)
// =========================================================================
const RebalanceCrypto = {
    // Helper: Convert ArrayBuffer / Uint8Array to base64 string
    bufferToBase64(buffer) {
        const bytes = new Uint8Array(buffer);
        let binary = "";
        for (let i = 0; i < bytes.byteLength; i++) {
            binary += String.fromCharCode(bytes[i]);
        }
        return btoa(binary);
    },

    // Helper: Convert base64 string to Uint8Array
    base64ToBuffer(base64) {
        const binary = atob(base64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
            bytes[i] = binary.charCodeAt(i);
        }
        return bytes;
    },

    // Helper: Convert ArrayBuffer / Uint8Array to Hex string
    bufferToHex(buffer) {
        const bytes = new Uint8Array(buffer);
        return Array.from(bytes)
            .map((b) => b.toString(16).padStart(2, "0"))
            .join("");
    },

    // Helper: Convert Hex string to Uint8Array
    hexToBuffer(hex) {
        if (!hex || typeof hex !== "string") return new Uint8Array(0);
        const cleanHex = hex.trim();
        const bytes = new Uint8Array(cleanHex.length / 2);
        for (let i = 0; i < bytes.length; i++) {
            bytes[i] = parseInt(cleanHex.substr(i * 2, 2), 16);
        }
        return bytes;
    },

    // Get Web Crypto instance (window.crypto in browser, globalThis.crypto in
    // Node/workers)
    getCrypto() {
        if (
            typeof window !== "undefined" &&
            window.crypto &&
            window.crypto.subtle
        ) {
            return window.crypto;
        }
        if (
            typeof globalThis !== "undefined" &&
            globalThis.crypto &&
            globalThis.crypto.subtle
        ) {
            return globalThis.crypto;
        }
        throw new Error("Web Crypto API (crypto.subtle) is not available.");
    },

    /**
     * Dual-Key Derivation
     * Derives an authentication hash (for server verification) and an
     * encryption key (for local AES-GCM encryption).
     * @param {string} email
     * @param {string} password
     * @param {number} [iterations=100000]
     * @returns {Promise<{ authHash: string, encryptionKey: CryptoKey }>}
     */
    async deriveKeys(email, password, iterations = 100000) {
        if (!email || typeof email !== "string")
            throw new Error(
                "A valid email string is required for key derivation.",
            );
        if (!password || typeof password !== "string")
            throw new Error(
                "A valid password string is required for key derivation.",
            );

        const cryptoObj = this.getCrypto();
        const subtle = cryptoObj.subtle;
        const encoder = new TextEncoder();
        const normalizedEmail = email.toLowerCase().trim();

        // 1. Import raw master password as PBKDF2 base key material
        const baseKey = await subtle.importKey(
            "raw",
            encoder.encode(password),
            { name: "PBKDF2" },
            false,
            ["deriveKey", "deriveBits"],
        );

        // 2. Derive Auth Hash (256-bit hex, sent to server to verify identity)
        const authSalt = encoder.encode(normalizedEmail + ":rebalance:auth");
        const authBits = await subtle.deriveBits(
            {
                name: "PBKDF2",
                salt: authSalt,
                iterations: iterations,
                hash: "SHA-256",
            },
            baseKey,
            256,
        );
        const authHash = this.bufferToHex(authBits);

        // 3. Derive Data Encryption Key (AES-GCM 256-bit, stays in client
        // memory only)
        const encSalt = encoder.encode(normalizedEmail + ":rebalance:encrypt");
        const encBits = await subtle.deriveBits(
            {
                name: "PBKDF2",
                salt: encSalt,
                iterations: iterations,
                hash: "SHA-256",
            },
            baseKey,
            256,
        );
        const rawKeyHex = this.bufferToHex(encBits);
        const encryptionKey = await subtle.importKey(
            "raw",
            encBits,
            { name: "AES-GCM", length: 256 },
            false,
            ["encrypt", "decrypt"],
        );

        return { authHash, encryptionKey, rawKeyHex };
    },

    /**
     * Import Raw Key Hex as CryptoKey (used for persistent session restore)
     */
    async importEncryptionKey(rawKeyHex) {
        if (!rawKeyHex || typeof rawKeyHex !== "string") {
            throw new Error(
                "A valid hex key string is required to import encryption key.",
            );
        }
        const cryptoObj = this.getCrypto();
        const bytes = this.hexToBuffer(rawKeyHex);
        return await cryptoObj.subtle.importKey(
            "raw",
            bytes,
            { name: "AES-GCM", length: 256 },
            false,
            ["encrypt", "decrypt"],
        );
    },

    /**
     * Encrypt Portfolio Data
     * Serializes portfolio data and encrypts it with AES-GCM (256-bit) using a
     * fresh random 12-byte IV.
     * @param {Object} portfolioData
     * @param {CryptoKey} encryptionKey
     * @returns {Promise<{ v: number, iv: string, data: string }>}
     */
    async encryptPortfolio(portfolioData, encryptionKey) {
        if (!portfolioData || typeof portfolioData !== "object") {
            throw new Error("Portfolio data must be an object.");
        }
        if (!encryptionKey) {
            throw new Error("Encryption key is required.");
        }

        const cryptoObj = this.getCrypto();
        const subtle = cryptoObj.subtle;
        const encoder = new TextEncoder();

        // Generate fresh 12-byte (96-bit) random IV for IND-CPA semantic
        // security
        const iv = cryptoObj.getRandomValues(new Uint8Array(12));

        const plaintext = JSON.stringify(portfolioData);
        const ciphertext = await subtle.encrypt(
            { name: "AES-GCM", iv: iv },
            encryptionKey,
            encoder.encode(plaintext),
        );

        return {
            v: 1,
            iv: this.bufferToBase64(iv),
            data: this.bufferToBase64(ciphertext),
        };
    },

    /**
     * Decrypt Portfolio Data
     * Validates envelope and decrypts AES-GCM ciphertext using the encryption
     * key.
     * Throws error if ciphertext is tampered with or key is invalid.
     * @param {{ v: number, iv: string, data: string }} envelope
     * @param {CryptoKey} encryptionKey
     * @returns {Promise<Object>}
     */
    async decryptPortfolio(envelope, encryptionKey) {
        if (!envelope || typeof envelope !== "object") {
            throw new Error("Invalid envelope: expected object.");
        }
        if (envelope.v !== 1 || !envelope.iv || !envelope.data) {
            throw new Error("Invalid envelope format or unsupported version.");
        }
        if (!encryptionKey) {
            throw new Error("Encryption key is required for decryption.");
        }

        const cryptoObj = this.getCrypto();
        const subtle = cryptoObj.subtle;
        const decoder = new TextDecoder();

        const iv = this.base64ToBuffer(envelope.iv);
        const ciphertext = this.base64ToBuffer(envelope.data);

        try {
            const decrypted = await subtle.decrypt(
                { name: "AES-GCM", iv: iv },
                encryptionKey,
                ciphertext,
            );
            const jsonString = decoder.decode(decrypted);
            return JSON.parse(jsonString);
        } catch (err) {
            throw new Error(
                "Decryption failed: incorrect key, tampered data, or" +
                    " corrupted envelope.",
            );
        }
    },

    /**
     * Generate 24-character high-entropy Emergency Recovery Key (formatted in
     * blocks of 4)
     * e.g., "7K9M-P3W8-X2R4-B5Y7-C9D2-H4F8"
     * @returns {string}
     */
    generateRecoveryKey() {
        const charset = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
        const cryptoObj = this.getCrypto();
        const bytes = cryptoObj.getRandomValues(new Uint8Array(24));
        let key = "";
        for (let i = 0; i < 24; i++) {
            key += charset[bytes[i] % charset.length];
            if ((i + 1) % 4 === 0 && i < 23) {
                key += "-";
            }
        }
        return key;
    },

    /**
     * Derive AES-GCM 256-bit encryption key from an Emergency Recovery Key
     * @param {string} email
     * @param {string} recoveryKey
     * @param {number} [iterations=100000]
     * @returns {Promise<CryptoKey>}
     */
    async deriveRecoveryEncryptionKey(email, recoveryKey, iterations = 100000) {
        if (!email || typeof email !== "string")
            throw new Error("A valid email is required.");
        if (!recoveryKey || typeof recoveryKey !== "string")
            throw new Error("A valid recovery key is required.");
        const cleanKey = recoveryKey.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
        if (cleanKey.length < 16) throw new Error("Recovery key is too short.");

        const cryptoObj = this.getCrypto();
        const subtle = cryptoObj.subtle;
        const encoder = new TextEncoder();
        const normalizedEmail = email.toLowerCase().trim();

        const baseKey = await subtle.importKey(
            "raw",
            encoder.encode(cleanKey),
            { name: "PBKDF2" },
            false,
            ["deriveKey"],
        );

        const recSalt = encoder.encode(normalizedEmail + ":rebalance:recovery");
        return await subtle.deriveKey(
            {
                name: "PBKDF2",
                salt: recSalt,
                iterations: iterations,
                hash: "SHA-256",
            },
            baseKey,
            { name: "AES-GCM", length: 256 },
            false,
            ["encrypt", "decrypt"],
        );
    },

    /**
     * Derive zero-knowledge recovery proof (sent to edge backend during
     * recovery to prove key ownership)
     * @param {string} email
     * @param {string} recoveryKey
     * @returns {Promise<string>}
     */
    async deriveRecoveryProof(email, recoveryKey) {
        if (!email || !recoveryKey) return "";
        const cleanKey = recoveryKey.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
        const normalizedEmail = email.toLowerCase().trim();
        const cryptoObj = this.getCrypto();
        const encoder = new TextEncoder();
        const data = encoder.encode(
            cleanKey + ":rebalance:recovery_proof:" + normalizedEmail,
        );
        const hashBuf = await cryptoObj.subtle.digest("SHA-256", data);
        return this.bufferToHex(hashBuf);
    },

    /**
     * Check if platform biometrics / WebAuthn Passkeys are supported on the
     * client
     * @returns {Promise<boolean>}
     */
    async isPasskeySupported() {
        if (typeof window === "undefined" || !window.PublicKeyCredential)
            return false;
        if (
            typeof window.PublicKeyCredential
                .isUserVerifyingPlatformAuthenticatorAvailable !== "function"
        )
            return false;
        try {
            const pkc = window.PublicKeyCredential;
            return await pkc.isUserVerifyingPlatformAuthenticatorAvailable();
        } catch (e) {
            return false;
        }
    },
};
if (typeof window !== "undefined") {
    window.RebalanceCrypto = RebalanceCrypto;
}

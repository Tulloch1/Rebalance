/**
 * =========================================================================
 * Portfolio Rebalancer - Development Source Watcher
 * =========================================================================
 * Watches the src/ directory for changes and triggers native compilation
 * into standalone index.html via scripts/build.js in real time.
 */

const fs = require('fs');
const path = require('path');
const { build } = require('./build');

const SRC_DIR = path.resolve(__dirname, '..', 'src');

let debounceTimer = null;
const DEBOUNCE_DELAY_MS = 100;

console.log('=================================================');
console.log('   PORTFOLIO REBALANCER - DEVELOPMENT WATCHER    ');
console.log('=================================================');
console.log(`Watching for changes in: ${SRC_DIR}`);
console.log('Press Ctrl+C to terminate watcher.\n');

// Perform initial build
try {
    build();
} catch (err) {
    console.error('Initial build failed:', err.message);
}

function onFileChange(eventType, filename) {
    if (!filename) return;

    if (debounceTimer) {
        clearTimeout(debounceTimer);
    }

    debounceTimer = setTimeout(() => {
        const timeStr = new Date().toLocaleTimeString();
        console.log(`\n[${timeStr}] Change detected in: ${filename}`);
        try {
            build();
        } catch (err) {
            console.error('Build error:', err.message);
        }
    }, DEBOUNCE_DELAY_MS);
}

try {
    fs.watch(SRC_DIR, { recursive: true }, onFileChange);
} catch (e) {
    console.error('Error starting fs.watch:', e.message);
    process.exit(1);
}

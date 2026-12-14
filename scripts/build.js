/**
 * =========================================================================
 * Portfolio Rebalancer - Native Zero-Dependency Build Pipeline
 * =========================================================================
 * Compiles modular sources from src/ into a standalone, single-file
 * offline distribution (index.html). Strictly enforces the 80-character
 * hard line-length limit across all inputs and output.
 */

const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..');

const STYLE_MODULES = [
    'src/styles/01_tokens.css',
    'src/styles/02_base.css',
    'src/styles/03_layout.css',
    'src/styles/04_components.css',
    'src/styles/05_modals.css',
    'src/styles/06_visualizer.css'
];

const MARKUP_MODULES = {
    shellHead: 'src/markup/shell_head.html',
    header: 'src/markup/header.html',
    workspace: 'src/markup/workspace.html',
    visualizer: 'src/markup/visualizer.html',
    ticket: 'src/markup/ticket.html',
    modals: [
        'src/markup/modals/info_modal.html',
        'src/markup/modals/account_modal.html',
        'src/markup/modals/config_modal.html',
        'src/markup/modals/settings_modal.html',
        'src/markup/modals/csv_modal.html',
        'src/markup/modals/onboarding_modal.html'
    ]
};

const SCRIPT_MODULES = [
    'src/js/config/bootstrap_config.js',
    'src/js/crypto/crypto_engine.js',
    'src/js/state/preferences.js',
    'src/js/ui/modal_view.js',
    'src/js/api/worker_client.js',
    'src/js/api/reset_client.js',
    'src/js/ui/sort_headers.js',
    'src/js/engine/rounding.js',
    'src/js/state/store.js',
    'src/js/parsers/csv_tokenizer.js',
    'src/js/parsers/broker_adapters.js',
    'src/js/parsers/xlsx_parser.js',
    'src/js/ui/keyboard_grid.js',
    'src/js/ui/table_view.js',
    'src/js/ui/donut_view.js',
    'src/js/ui/onboarding_view.js',
    'src/js/engine/rebalance_math.js',
    'src/js/app.js'
];

function checkLineLengths(filePath, content) {
    const lines = content.split('\n');
    const violations = [];
    lines.forEach((line, idx) => {
        const clean = line.replace(/\r$/, '');
        if (clean.length > 80) {
            violations.push({
                file: filePath,
                line: idx + 1,
                len: clean.length,
                preview: clean.slice(0, 60) + '...'
            });
        }
    });
    return violations;
}

function readSourceFile(relPath) {
    const fullPath = path.join(ROOT_DIR, relPath);
    if (!fs.existsSync(fullPath)) {
        throw new Error(`Required module not found: ${relPath}`);
    }
    const content = fs.readFileSync(fullPath, 'utf8');
    const violations = checkLineLengths(relPath, content);
    if (violations.length > 0) {
        console.error(`\n[LINTER ERROR] 80-char limit exceeded in ${relPath}:`);
        violations.forEach(v => {
            console.error(`  Line ${v.line}: ${v.len} chars -> ${v.preview}`);
        });
        process.exit(1);
    }
    return content;
}

function build() {
    const startTime = Date.now();
    console.log('Building Portfolio Rebalancer standalone distribution...');

    // 1. Compile CSS
    const stylesCombined = STYLE_MODULES
        .map(readSourceFile)
        .join('\n');

    // 2. Assemble Head & Styles
    const shellHead = readSourceFile(MARKUP_MODULES.shellHead);
    const headSection = [
        shellHead,
        '    <style>',
        stylesCombined,
        '    </style>',
        '</head>',
        '<!-- ' + '='.repeat(73),
        '   SUB-SYSTEM 2: HTML DOM STRUCTURE & APPLICATION SHELL',
        '   - Application Shell, Header, Currency & Mode Selectors',
        '   - Portfolio Holdings Table & Action Bar',
        '   - Modals: Info, Account, Settings, CSV/Excel/PDF Import, ' +
            'Clean Slate',
        '   ' + '='.repeat(73) + ' -->',
        '<body>',
        '',
        '    <div class="container">',
        '        '
    ].join('\n');

    // 3. Assemble Body Components
    const headerMarkup = readSourceFile(MARKUP_MODULES.header);
    const workspaceOpen = [
        '',
        '        <!-- Workspace Grid (Desktop 2-Pane Split / Mobile Stack) -->',
        '        <main class="workspace-grid">',
        '            <div class="workspace-left">'
    ].join('\n');

    const workspaceMarkup = readSourceFile(MARKUP_MODULES.workspace);
    const visualizerMarkup = readSourceFile(MARKUP_MODULES.visualizer);
    const leftClose = '    </div>\n';

    const ticketMarkup = readSourceFile(MARKUP_MODULES.ticket) +
        '\n\n    </div>\n';

    const modalsMarkup = MARKUP_MODULES.modals
        .map(readSourceFile)
        .join('\n');

    // 4. Compile JavaScript
    const jsCombined = SCRIPT_MODULES
        .map(readSourceFile)
        .join('\n');

    const scriptSection = [
        '',
        '    <!-- Floating Info Tooltip Portal -->',
        '    <div',
        '        id="infoTooltipPopover"',
        '        class="info-tooltip-popover"',
        '        role="tooltip"',
        '        aria-hidden="true"',
        '    ></div>',
        '',
        '    <script src="config.js"></script>',
        '    <script>',
        jsCombined,
        '</script>',
        '</body>',
        '</html>',
        ''
    ].join('\n');

    // 5. Assemble Complete Distribution
    const assembledHtml = [
        headSection,
        headerMarkup,
        workspaceOpen,
        workspaceMarkup,
        '',
        visualizerMarkup,
        leftClose,
        ticketMarkup,
        modalsMarkup,
        scriptSection
    ].join('\n');

    // 6. Verify Line Lengths on Assembled Output
    const outputViolations = checkLineLengths('index.html', assembledHtml);
    if (outputViolations.length > 0) {
        console.error(
            `\n[LINTER ERROR] 80-char limit exceeded in assembled index.html:`
        );
        outputViolations.forEach(v => {
            console.error(`  Line ${v.line}: ${v.len} chars -> ${v.preview}`);
        });
        process.exit(1);
    }

    // 7. Write Distribution
    const outPath = path.join(ROOT_DIR, 'index.html');
    fs.writeFileSync(outPath, assembledHtml, 'utf8');

    const elapsed = Date.now() - startTime;
    const totalLines = assembledHtml.split('\n').length;
    const sizeKb = (Buffer.byteLength(assembledHtml, 'utf8') / 1024).toFixed(1);

    console.log(`✓ Built index.html successfully (${totalLines} lines, ` +
        `${sizeKb} KB) in ${elapsed}ms`);
    console.log(`✓ Strict 80-character limit verified (0 violations)`);
}

if (require.main === module) {
    build();
}

module.exports = { build, checkLineLengths };

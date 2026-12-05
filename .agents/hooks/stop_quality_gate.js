const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const REPO_ROOT = path.resolve(__dirname, '..', '..');

function readStdin() {
    try {
        return fs.readFileSync(0, 'utf8');
    } catch (e) {
        return '';
    }
}

function allowStop() {
    process.stdout.write('{}\n');
}

function continueWithReason(reason) {
    process.stdout.write(
        JSON.stringify({ decision: 'continue', reason }) + '\n'
    );
}

function getDirtyCodeFiles() {
    let out = '';
    try {
        out = execFileSync('git', ['status', '--porcelain'], {
            cwd: REPO_ROOT,
            encoding: 'utf8',
            timeout: 5000
        });
    } catch (e) {
        return [];
    }

    const codePrefixes = [
        'src/',
        'backend/src/',
        'scripts/',
        'tests/'
    ];
    const codeFiles = new Set([
        'config.js',
        'index.html',
        'backend/schema.sql'
    ]);

    return out
        .split(/\r?\n/)
        .filter(Boolean)
        .map(line => {
            const raw = line.slice(3).trim().replace(/^"|"$/g, '');
            const renamed = raw.split(' -> ').pop();
            return renamed.replace(/\\/g, '/');
        })
        .filter(rel =>
            codeFiles.has(rel) ||
            codePrefixes.some(prefix => rel.startsWith(prefix))
        );
}

function collectFilesRecursive(dir, exts, acc) {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            collectFilesRecursive(full, exts, acc);
        } else if (exts.some(ext => entry.name.endsWith(ext))) {
            acc.push(full);
        }
    }
}

function findLineLengthViolations() {
    const targets = [];
    collectFilesRecursive(
        path.join(REPO_ROOT, 'src'),
        ['.js', '.css', '.html'],
        targets
    );
    [
        'config.js',
        'backend/src/index.js',
        'backend/schema.sql'
    ].forEach(rel => {
        const full = path.join(REPO_ROOT, rel);
        if (fs.existsSync(full)) targets.push(full);
    });

    const violations = [];
    for (const file of targets) {
        const rel = path.relative(REPO_ROOT, file).replace(/\\/g, '/');
        const lines = fs.readFileSync(file, 'utf8').split('\n');
        lines.forEach((line, idx) => {
            const clean = line.replace(/\r$/, '');
            if (clean.length > 80) {
                violations.push(`${rel}:${idx + 1} (${clean.length} chars)`);
            }
        });
    }
    return violations;
}

function runBuildCheck() {
    const scriptPath = path.join(REPO_ROOT, 'scripts', 'build.js');
    try {
        execFileSync(process.execPath, [scriptPath], {
            cwd: REPO_ROOT,
            encoding: 'utf8',
            stdio: 'pipe',
            timeout: 10000
        });
        return { ok: true, output: '' };
    } catch (err) {
        const out = [err.stdout, err.stderr, err.message]
            .filter(Boolean)
            .join('\n')
            .trim();
        const tail = out.split(/\r?\n/).slice(-10).join('\n');
        return { ok: false, output: tail };
    }
}

function main() {
    const raw = readStdin();
    let payload = {};
    try {
        if (raw) payload = JSON.parse(raw);
    } catch (e) {
        payload = {};
    }

    if (payload.fullyIdle === false || payload.continuationActive) {
        allowStop();
        return;
    }
    if (
        payload.terminationReason &&
        payload.terminationReason !== 'NO_TOOL_CALL'
    ) {
        allowStop();
        return;
    }

    const dirty = getDirtyCodeFiles();
    if (dirty.length === 0) {
        allowStop();
        return;
    }

    const issues = [];
    const over80 = findLineLengthViolations();
    if (over80.length > 0) {
        const sample = over80.slice(0, 8).join(', ');
        issues.push(
            `80-char limit exceeded (${over80.length}): ${sample}`
        );
    }

    if (dirty.some(f => f.startsWith('src/'))) {
        const buildRes = runBuildCheck();
        if (!buildRes.ok) {
            issues.push(`scripts/build.js failed:\n${buildRes.output}`);
        }
    }

    if (issues.length > 0) {
        continueWithReason(
            'Quality gate failed before completion:\n' + issues.join('\n\n')
        );
        return;
    }

    allowStop();
}

main();

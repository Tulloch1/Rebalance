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

function isSrcPath(rawPath, cwd) {
    if (!rawPath || typeof rawPath !== 'string') return false;
    const baseDir = cwd || REPO_ROOT;
    const absPath = path.isAbsolute(rawPath)
        ? path.resolve(rawPath)
        : path.resolve(baseDir, rawPath);
    const rel = path.relative(REPO_ROOT, absPath).replace(/\\/g, '/');
    return rel.startsWith('src/');
}

function main() {
    const raw = readStdin();
    let payload = {};
    try {
        if (raw) payload = JSON.parse(raw);
    } catch (e) {
        payload = {};
    }

    const args = (payload.toolCall && payload.toolCall.args) || {};
    const targetPath = args.Path || args.path || '';

    if (isSrcPath(targetPath, payload.cwd)) {
        const buildScript = path.join(REPO_ROOT, 'scripts', 'build.js');
        if (fs.existsSync(buildScript)) {
            try {
                execFileSync(process.execPath, [buildScript], {
                    cwd: REPO_ROOT,
                    stdio: 'pipe',
                    timeout: 8000
                });
            } catch (err) {
                // Stop hook reports build/lint issues cleanly at turn end.
            }
        }
    }

    process.stdout.write('{}\n');
}

main();

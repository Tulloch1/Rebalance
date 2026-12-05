---
name: build-parity-release
description: >-
  Build and verification runbook for compiling modular src/ files into
  standalone index.html, checking the 80-character line limit, running all
  test suites, and syncing 0-diff parity with the parent distribution. Use
  this skill when building, releasing, verifying test gates, or syncing
  index.html and config.js.
---

# Build, Parity & Release Runbook

Use this workflow whenever modifying `src/`, `config.js`, `scripts/build.js`,
or preparing a local commit.

## Steps

1. **Verify 80-Character Compliance & Compile `index.html`:**
   Run the zero-dependency assembler from the repository root:
   ```powershell
   node scripts/build.js
   ```
   Confirm it prints `0 violations` and builds `index.html` cleanly.
   *Note:* Never edit `index.html` directly; edit files under `src/` and
   check module ordering in [scripts/build.js](../../../scripts/build.js).

2. **Check `tests/test_helper.js` Contract:**
   If `<script>` tags or `config.js` loading changed, verify
   [tests/test_helper.js](../../../tests/test_helper.js) still extracts the
   main inline `<script>` block cleanly via its non-`src` regex.

3. **Run All Automated Test Suites:**
   ```powershell
   node tests/run_all.js
   ```
   Confirm all 275 master tests, 3,000 fuzz simulations, and 28 backend tests
   pass (`100%`).

4. **Mirror & Verify 0-Diff Binary Parity:**
   Because `tests/run_all.js` resolves `GitHub/Rebalance/index.html` relative to
   its parent directory, it skips the parity check when run inside
   `GitHub/Rebalance/`. Always mirror and verify parity explicitly:
   ```powershell
   Copy-Item -Path "index.html" -Destination "..\..\index.html" -Force
   fc.exe /b "..\..\index.html" "index.html"
   ```
   If `config.js` changed, mirror and verify it as well:
   ```powershell
   Copy-Item -Path "config.js" -Destination "..\..\config.js" -Force
   fc.exe /b "..\..\config.js" "config.js"
   ```
   *(If running inside a restricted sandbox, ask the user or use unsandboxed
   execution only for the parent-folder copy/verify step.)*

5. **Local Commit Only:**
   Stage and commit locally on `dev` or `main` only when requested. **Never
   push to remote git.**

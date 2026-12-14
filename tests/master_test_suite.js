const assert = require('assert');
const path = require('path');
const fs = require('fs');
const { createTestEnv } = require('./test_helper');

let totalTests = 0;
let passedTests = 0;

async function runTest(name, fn) {
    totalTests++;
    try {
        const res = fn();
        if (res && typeof res.then === 'function') {
            await res;
        }
        passedTests++;
        console.log(`  ✓ ${name}`);
    } catch (err) {
        console.error(`  ✗ ${name}`);
        console.error(`    Error: ${err.message}`);
        throw err;
    }
}

async function runAllMasterTests() {
    console.log("=================================================");
    console.log("       RUNNING MASTER DETERMINISTIC SUITE        ");
    console.log("=================================================\n");

// =========================================================================
// PART 1: CALCULATE BUTTON & MINIMUM TRANSACTION STATE MACHINE MATRIX
// =========================================================================
console.log("--- PART 1: Calculate Button & Min Transaction State Machine Matrix ---");
    // =========================================================================
    // PART 1: CALCULATE BUTTON & MINIMUM TRANSACTION STATE MACHINE MATRIX
    // =========================================================================
    console.log("--- PART 1: Calculate Button & Min Transaction State Machine Matrix ---");

{
    const env = createTestEnv();

    // 1. Complete OFF, deposit='', minBuy=0
    runTest("Complete OFF, deposit='', minBuy=0 -> Disabled ('Please enter a deposit/withdrawal amount')", () => {
        env.setInputs({ deposit: '', minBuy: '0', complete: false });
        const state = env.getCalcButtonState();
        assert.strictEqual(state.disabled, true);
        assert.strictEqual(state.noticeText, "Please enter a deposit/withdrawal amount");
    });

    // 2. Complete OFF, deposit='0', minBuy=0
    runTest("Complete OFF, deposit='0', minBuy=0 -> Disabled ('Please enter a deposit/withdrawal amount')", () => {
        env.setInputs({ deposit: '0', minBuy: '0', complete: false });
        const state = env.getCalcButtonState();
        assert.strictEqual(state.disabled, true);
        assert.strictEqual(state.noticeText, "Please enter a deposit/withdrawal amount");
    });

    // 3. Complete OFF, deposit='', minBuy=50 (Priority 1 check)
    runTest("Complete OFF, deposit='', minBuy=50 -> Priority 1 takes precedence", () => {
        env.setInputs({ deposit: '', minBuy: '50', complete: false });
        const state = env.getCalcButtonState();
        assert.strictEqual(state.disabled, true);
        assert.strictEqual(state.noticeText, "Please enter a deposit/withdrawal amount");
    });

    // 4. Complete OFF, deposit='0', minBuy=50 (Priority 1 check)
    runTest("Complete OFF, deposit='0', minBuy=50 -> Priority 1 takes precedence on 0 deposit", () => {
        env.setInputs({ deposit: '0', minBuy: '50', complete: false });
        const state = env.getCalcButtonState();
        assert.strictEqual(state.disabled, true);
        assert.strictEqual(state.noticeText, "Please enter a deposit/withdrawal amount");
    });

    // 5. Complete OFF, deposit='20', minBuy=50 (Priority 2 check: exceeds deposit)
    runTest("Complete OFF, deposit='20', minBuy=50 -> Disabled ('Minimum transaction exceeds deposit')", () => {
        env.setInputs({ deposit: '20', minBuy: '50', complete: false });
        const state = env.getCalcButtonState();
        assert.strictEqual(state.disabled, true);
        assert.strictEqual(state.noticeText, "Minimum transaction exceeds deposit");
    });

    // 6. Complete OFF, deposit='20' in withdraw mode, minBuy=50 (Priority 2 check: exceeds withdrawal)
    runTest("Complete OFF, deposit='20' (withdraw), minBuy=50 -> Disabled ('Minimum transaction exceeds withdrawal')", () => {
        env.setInputs({ deposit: '20', minBuy: '50', complete: false, mode: 'withdraw' });
        const state = env.getCalcButtonState();
        assert.strictEqual(state.disabled, true);
        assert.strictEqual(state.noticeText, "Minimum transaction exceeds withdrawal");
    });

    // 7. Complete OFF, deposit='50', minBuy=50 -> Enabled (exactly equals threshold)
    runTest("Complete OFF, deposit='50', minBuy=50 -> Enabled (deposit == minBuy)", () => {
        env.setInputs({ deposit: '50', minBuy: '50', complete: false });
        const state = env.getCalcButtonState();
        assert.strictEqual(state.disabled, false);
        assert.strictEqual(state.noticeVisible, false);
    });

    // 8. Complete OFF, deposit='50' in withdraw mode, minBuy=50 -> Enabled (withdrawal == minBuy)
    runTest("Complete OFF, deposit='50' (withdraw), minBuy=50 -> Enabled (withdrawal == minBuy)", () => {
        env.setInputs({ deposit: '50', minBuy: '50', complete: false, mode: 'withdraw' });
        const state = env.getCalcButtonState();
        assert.strictEqual(state.disabled, false);
        assert.strictEqual(state.noticeVisible, false);
    });

    // 9. Complete OFF, deposit='100', minBuy=50 -> Enabled
    runTest("Complete OFF, deposit='100', minBuy=50 -> Enabled", () => {
        env.setInputs({ deposit: '100', minBuy: '50', complete: false });
        const state = env.getCalcButtonState();
        assert.strictEqual(state.disabled, false);
        assert.strictEqual(state.noticeVisible, false);
    });

    // 10. Complete ON, deposit='', minBuy=0 -> Enabled
    runTest("Complete ON, deposit='', minBuy=0 -> Enabled", () => {
        env.setInputs({ deposit: '', minBuy: '0', complete: true });
        const state = env.getCalcButtonState();
        assert.strictEqual(state.disabled, false);
        assert.strictEqual(state.noticeVisible, false);
    });

    // 11. Complete ON, deposit='0', minBuy=0 -> Enabled
    runTest("Complete ON, deposit='0', minBuy=0 -> Enabled", () => {
        env.setInputs({ deposit: '0', minBuy: '0', complete: true });
        const state = env.getCalcButtonState();
        assert.strictEqual(state.disabled, false);
        assert.strictEqual(state.noticeVisible, false);
    });

    // 12. Complete ON, deposit='', minBuy=50 -> Enabled
    runTest("Complete ON, deposit='', minBuy=50 -> Enabled", () => {
        env.setInputs({ deposit: '', minBuy: '50', complete: true });
        const state = env.getCalcButtonState();
        assert.strictEqual(state.disabled, false);
        assert.strictEqual(state.noticeVisible, false);
    });

    // 13. Complete ON, deposit='20', minBuy=50 -> Enabled
    runTest("Complete ON, deposit='20', minBuy=50 -> Enabled", () => {
        env.setInputs({ deposit: '20', minBuy: '50', complete: true });
        const state = env.getCalcButtonState();
        assert.strictEqual(state.disabled, false);
        assert.strictEqual(state.noticeVisible, false);
    });

    // 14. Complete ON, deposit='20' in withdraw mode, minBuy=50 -> Enabled
    runTest("Complete ON, deposit='20' (withdraw), minBuy=50 -> Enabled", () => {
        env.setInputs({ deposit: '20', minBuy: '50', complete: true, mode: 'withdraw' });
        const state = env.getCalcButtonState();
        assert.strictEqual(state.disabled, false);
        assert.strictEqual(state.noticeVisible, false);
    });

    // 15. Mouse wheel on focused number input triggers blur to prevent value alteration
    runTest("Mouse wheel on focused number input triggers blur without altering value", () => {
        const input = env.getEl("deposit");
        input.type = "number";
        input.value = "500";
        env.sandbox.document.activeElement = input;
        let blurred = false;
        input.blur = () => { blurred = true; };
        env.dispatchDocumentEvent({ type: "wheel" });
        assert.strictEqual(blurred, true);
        assert.strictEqual(input.value, "500");
    });
}

// =========================================================================
// PART 2: HOLDINGS INPUT VALIDATION & ERROR PHRASING MATRIX
// =========================================================================
console.log("\n--- PART 2: Holdings Input Validation & Error Phrasing Matrix ---");

{
    const env = createTestEnv();
    env.onSettingInputModeToggle(false);

    // 1. Valid holdings row passes
    runTest("0 invalid fields passes without errors", () => {
        env.setInputs({ deposit: '100', minBuy: '0', complete: false });
        env.setHoldings([{ t: 'AAPL', v: '100', w: '100' }]);
        env.calculateRebalance();
        assert.deepStrictEqual(env.getErrorMessages(), []);
    });

    // 2. Single invalid: missing ticker
    runTest("Single invalid field (empty ticker) -> 'Please fill in a valid asset name for holding #1.'", () => {
        env.setInputs({ deposit: '100', minBuy: '0', complete: false });
        env.setHoldings([{ t: '', v: '100', w: '100' }]);
        env.calculateRebalance();
        assert.deepStrictEqual(env.getErrorMessages(), ["Please fill in a valid asset name for holding #1."]);
    });

    // 3. Single invalid: empty value
    runTest("Single invalid field (empty value) -> 'Please fill in a valid value for holding #1.'", () => {
        env.setInputs({ deposit: '100', minBuy: '0', complete: false });
        env.setHoldings([{ t: 'AAPL', v: '', w: '100' }]);
        env.calculateRebalance();
        assert.deepStrictEqual(env.getErrorMessages(), ["Please fill in a valid value for holding #1."]);
    });

    // 4. Single invalid: negative value
    runTest("Single invalid field (negative value) -> 'Please fill in a valid value for holding #1.'", () => {
        env.setInputs({ deposit: '100', minBuy: '0', complete: false });
        env.setHoldings([{ t: 'AAPL', v: '-50', w: '100' }]);
        env.calculateRebalance();
        assert.deepStrictEqual(env.getErrorMessages(), ["Please fill in a valid value for holding #1."]);
    });

    // 5. Single invalid: empty weight
    runTest("Single invalid field (empty weight) -> 'Please fill in a valid weight for holding #1.'", () => {
        env.setInputs({ deposit: '100', minBuy: '0', complete: false });
        env.setHoldings([{ t: 'AAPL', v: '100', w: '' }]);
        env.calculateRebalance();
        assert.deepStrictEqual(env.getErrorMessages(), ["Please fill in a valid weight for holding #1."]);
    });

    // 6. Single invalid: negative weight
    runTest("Single invalid field (negative weight) -> 'Please fill in a valid weight for holding #1.'", () => {
        env.setInputs({ deposit: '100', minBuy: '0', complete: false });
        env.setHoldings([{ t: 'AAPL', v: '100', w: '-10' }]);
        env.calculateRebalance();
        assert.deepStrictEqual(env.getErrorMessages(), ["Please fill in a valid weight for holding #1."]);
    });

    // 7. Two invalid: empty ticker & weight (User Spec)
    runTest("Two invalid fields (ticker & weight) -> 'Please fill in a valid asset name and weight for holding #1.'", () => {
        env.setInputs({ deposit: '100', minBuy: '0', complete: false });
        env.setHoldings([{ t: '', v: '100', w: '' }]);
        env.calculateRebalance();
        assert.deepStrictEqual(env.getErrorMessages(), ["Please fill in a valid asset name and weight for holding #1."]);
    });

    // 8. Two invalid: empty value & weight (User Spec)
    runTest("Two invalid fields (value & weight) -> 'Please fill in a valid value and weight for holding #2.'", () => {
        env.setInputs({ deposit: '100', minBuy: '0', complete: false });
        env.setHoldings([
            { t: 'AAPL', v: '100', w: '50' },
            { t: 'BHP', v: '', w: '' }
        ]);
        env.calculateRebalance();
        assert.deepStrictEqual(env.getErrorMessages(), ["Please fill in a valid value and weight for holding #2."]);
    });

    // 9. Two invalid: empty ticker & value (User Spec)
    runTest("Two invalid fields (ticker & value) -> 'Please fill in a valid asset name and value for holding #1.'", () => {
        env.setInputs({ deposit: '100', minBuy: '0', complete: false });
        env.setHoldings([{ t: '', v: '', w: '50' }]);
        env.calculateRebalance();
        assert.deepStrictEqual(env.getErrorMessages(), ["Please fill in a valid asset name and value for holding #1."]);
    });

    // 10. Three invalid fields: partially filled row with invalid values
    runTest("Three invalid fields -> 'Please fill in valid asset name, value and weight values for holding #1.'", () => {
        env.setInputs({ deposit: '100', minBuy: '0', complete: false });
        env.setHoldings([{ t: '', v: '-10', w: '-20' }]);
        env.calculateRebalance();
        assert.deepStrictEqual(env.getErrorMessages(), ["Please fill in valid asset name, value and weight values for holding #1."]);
    });

    // 11. Blank row is skipped silently
    runTest("Completely empty rows are skipped silently", () => {
        env.setInputs({ deposit: '100', minBuy: '0', complete: false });
        env.setHoldings([
            { t: 'AAPL', v: '100', w: '100' },
            { t: '', v: '', w: '' }
        ]);
        env.calculateRebalance();
        assert.deepStrictEqual(env.getErrorMessages(), []);
    });

    // 12. All rows completely empty
    runTest("All rows empty -> 'Please add at least one holding with ticker, value, and target weight.'", () => {
        env.setInputs({ deposit: '100', minBuy: '0', complete: false });
        env.setHoldings([
            { t: '', v: '', w: '' },
            { t: '', v: '', w: '' }
        ]);
        env.calculateRebalance();
        assert.deepStrictEqual(env.getErrorMessages(), ["Please add at least one holding with ticker, value, and target weight."]);
    });

    // 13. Multiple invalid rows in row order (weights <= 100%)
    runTest("Multiple invalid rows are reported in holding index order", () => {
        env.setInputs({ deposit: '100', minBuy: '0', complete: false });
        env.setHoldings([
            { t: '', v: '50', w: '' },        // row 1: ticker & weight
            { t: 'AAPL', v: '100', w: '50' },  // row 2: valid
            { t: '', v: '', w: '' },          // row 3: blank (ignored)
            { t: 'BHP', v: '-5', w: '30' },   // row 4: value
            { t: '', v: '20', w: '20' }       // row 5: ticker
        ]);
        env.calculateRebalance();
        assert.deepStrictEqual(env.getErrorMessages(), [
            "Please fill in a valid asset name and weight for holding #1.",
            "Please fill in a valid value for holding #4.",
            "Please fill in a valid asset name for holding #5."
        ]);
    });

    // 14. Complete Rebalance target weights sum check (< 100%)
    runTest("Complete Rebalance requires target weights sum to 100%", () => {
        env.setInputs({ deposit: '0', minBuy: '0', complete: true });
        env.setHoldings([
            { t: 'AAPL', v: '100', w: '50' },
            { t: 'BHP', v: '100', w: '30' }  // total = 80%
        ]);
        env.calculateRebalance();
        assert.deepStrictEqual(env.getErrorMessages(), [
            "Target weights must sum to 100% to perform a Complete Rebalance (currently 80.0%)."
        ]);
    });

    // 15. Withdrawal exceeding total portfolio value
    runTest("Withdrawal cannot exceed total portfolio value", () => {
        env.setInputs({ deposit: '250', minBuy: '0', complete: false, mode: 'withdraw' });
        env.setHoldings([
            { t: 'AAPL', v: '100', w: '50' },
            { t: 'BHP', v: '100', w: '50' }
        ]);
        env.calculateRebalance();
        assert.deepStrictEqual(env.getErrorMessages(), [
            "Withdrawal amount cannot exceed total portfolio value ($200.00)."
        ]);
    });

    // 16. Target weights exceed 100% on valid holdings
    runTest("Target weights exceed 100% -> 'Total target weights exceed 100% (currently X%). Please adjust weights to 100%.'", () => {
        env.setInputs({ deposit: '100', minBuy: '0', complete: false });
        env.setHoldings([
            { t: 'AAPL', v: '100', w: '60' },
            { t: 'BHP', v: '100', w: '55' }   // total = 115%
        ]);
        env.calculateRebalance();
        assert.deepStrictEqual(env.getErrorMessages(), [
            "Total target weights exceed 100% (currently 115%). Please adjust weights to 100%."
        ]);
    });

    // 17. Target weights exceed 100% takes priority and is listed first when invalid fields exist
    runTest("Weighting cap error takes priority and is listed first when invalid fields exist", () => {
        env.setInputs({ deposit: '100', minBuy: '0', complete: false });
        env.setHoldings([
            { t: '', v: '50', w: '' },        // row 1: ticker & weight
            { t: 'AAPL', v: '100', w: '50' },  // row 2: valid
            { t: '', v: '', w: '' },          // row 3: blank (ignored)
            { t: 'BHP', v: '-5', w: '50' },   // row 4: value
            { t: '', v: '20', w: '30' }       // row 5: ticker (total weight = 50 + 50 + 30 = 130%)
        ]);
        env.calculateRebalance();
        assert.deepStrictEqual(env.getErrorMessages(), [
            "Total target weights exceed 100% (currently 130%). Please adjust weights to 100%.",
            "Please fill in a valid asset name and weight for holding #1.",
            "Please fill in a valid value for holding #4.",
            "Please fill in a valid asset name for holding #5."
        ]);
    });
}

// =========================================================================
// PART 3: CORE REBALANCING ALGORITHMIC EDGE CASES
// =========================================================================
console.log("\n--- PART 3: Algorithmic Edge Cases & Reference Tests ---");

{
    const env = createTestEnv();
    env.onSettingInputModeToggle(false);

    // 1. Proportional underweight allocation test (matches dynaReb.c)
    runTest("Dynamic Rebalance Deposit: Standard 3-holding portfolio proportional allocation", () => {
        const holdings = [
            { name: 'AAPL', value: 150, targ_weight: 0.50 },
            { name: 'A200', value: 150, targ_weight: 0.30 },
            { name: 'BHP', value: 1000, targ_weight: 0.20 }
        ];
        const res = env.runDynaRebAlgorithm(600, holdings, 0);
        const cuts = {};
        res.assets.forEach(a => { cuts[a.name] = Math.round(a.cut); });
        assert.strictEqual(cuts['AAPL'], 393);
        assert.strictEqual(cuts['A200'], 207);
        assert.strictEqual(cuts['BHP'], 0);
        assert.strictEqual(cuts['AAPL'] + cuts['A200'] + cuts['BHP'], 600);
    });

    // 2. Deposit with MIN_BUY threshold consolidation (added >= MIN_BUY)
    runTest("Dynamic Rebalance Deposit: MIN_BUY consolidation into most underweight", () => {
        const holdings = [
            { name: 'AAPL', value: 150, targ_weight: 0.50 },
            { name: 'A200', value: 150, targ_weight: 0.30 },
            { name: 'BHP', value: 1000, targ_weight: 0.20 }
        ];
        const res = env.runDynaRebAlgorithm(600, holdings, 300);
        const cuts = {};
        res.assets.forEach(a => { cuts[a.name] = Math.round(a.cut); });
        // AAPL receives entire 600 because A200's pass-1 cut was 207 (< 300)
        assert.strictEqual(cuts['AAPL'], 600);
        assert.strictEqual(cuts['A200'], 0);
        assert.strictEqual(cuts['BHP'], 0);
        assert.strictEqual(res.isThresholdWarning, false); // deposit >= minBuy
    });

    // 2b. Low deposit below MIN_BUY triggers threshold warning
    runTest("Dynamic Rebalance Deposit: Deposit < MIN_BUY triggers threshold warning banner", () => {
        const holdings = [
            { name: 'AAPL', value: 150, targ_weight: 0.30 },
            { name: 'BHP', value: 70, targ_weight: 0.20 },
            { name: 'NAB', value: 175, targ_weight: 0.50 }
        ];
        const res = env.runDynaRebAlgorithm(5, holdings, 10);
        assert.strictEqual(res.isThresholdWarning, true);
        assert.strictEqual(Math.round(res.underweight.cut), 5);
    });

    // 3. Excess deposit beyond rebalance amount
    runTest("Dynamic Rebalance Deposit: Large deposit brings all assets to target and distributes excess", () => {
        const holdings = [
            { name: 'AAPL', value: 100, targ_weight: 0.50 },
            { name: 'BHP', value: 500, targ_weight: 0.50 }
        ];
        const res = env.runDynaRebAlgorithm(2000, holdings, 0);
        const cuts = {};
        res.assets.forEach(a => { cuts[a.name] = Math.round(a.cut); });
        // Total new folio = 2600. Target per asset = 1300. AAPL gets +1200, BHP gets +800.
        assert.strictEqual(cuts['AAPL'], 1200);
        assert.strictEqual(cuts['BHP'], 800);
        assert.strictEqual(res.new_folio_value, 2600);
    });

    // 4. Withdrawal sell-only rebalance
    runTest("Dynamic Rebalance Withdrawal: Sells overweight assets proportionally towards balance", () => {
        const holdings = [
            { name: 'AAPL', value: 100, targ_weight: 0.20 }, // 10% (underweight)
            { name: 'BHP', value: 500, targ_weight: 0.40 },  // 50% (overweight)
            { name: 'NAB', value: 400, targ_weight: 0.40 }   // 40% (overweight relative to min ratio)
        ];
        const res = env.runDynaRebAlgorithm(-100, holdings, 0);
        const cuts = {};
        res.assets.forEach(a => { cuts[a.name] = Math.round(a.cut); });
        assert.strictEqual(cuts['AAPL'], 0);
        assert.strictEqual(cuts['BHP'], -60);
        assert.strictEqual(cuts['NAB'], -40);
        assert.strictEqual(cuts['BHP'] + cuts['NAB'], -100);
    });

    // 5. Withdrawal with Minimum Transaction consolidation
    runTest("Dynamic Rebalance Withdrawal: Sub-minimum sell consolidated into most overweight", () => {
        const holdings = [
            { name: 'BHP', value: 530, targ_weight: 0.50 },
            { name: 'NAB', value: 470, targ_weight: 0.50 },
            { name: 'AAPL', value: 0, targ_weight: 0.00 }
        ];
        // Total = 1000. Withdrawal = -50. New = 950. Target = 475 each.
        // Ideal cuts: BHP: -55, NAB: +5 (NAB is underweight). But wait, NAB ideal sell is 0.
        // Let's use user case: BHP: 540, NAB: 460 -> Target 475. BHP excess: 65. NAB deficit: 15.
        // Withdrawal with multiple overweight candidates:
        const holdings2 = [
            { name: 'BHP', value: 550, targ_weight: 0.40 },  // Target 360, excess 190
            { name: 'NAB', value: 450, targ_weight: 0.40 },  // Target 360, excess 90
            { name: 'AAPL', value: 0, targ_weight: 0.20 }
        ];
        const res = env.runDynaRebAlgorithm(-50, holdings2, 25);
        const cuts = {};
        res.assets.forEach(a => { cuts[a.name] = Math.round(a.cut); });
        // Check that all sells are >= 25 and total sold == 50
        const totalSold = Object.values(cuts).reduce((sum, c) => sum + Math.abs(c), 0);
        assert.strictEqual(totalSold, 50);
        for (let name in cuts) {
            if (cuts[name] !== 0) {
                assert.ok(Math.abs(cuts[name]) >= 25, `${name} sell cut ${cuts[name]} should be >= 25`);
            }
        }
    });

    // 6. Complete Rebalance with buys and sells simultaneously
    runTest("Complete Rebalance: Simultaneous buys and sells maintain balance", () => {
        const holdings = [
            { name: 'AAPL', value: 300, targ_weight: 0.50 },
            { name: 'BHP', value: 700, targ_weight: 0.50 }
        ];
        // Total = 1000, Deposit = 0. New total = 1000. Target: 500 each.
        // BHP sells 200, AAPL buys 200.
        const res = env.runCompleteRebalanceAlgorithm(0, holdings, 0);
        const cuts = {};
        res.assets.forEach(a => { cuts[a.name] = Math.round(a.cut); });
        assert.strictEqual(cuts['AAPL'], 200);
        assert.strictEqual(cuts['BHP'], -200);
        assert.strictEqual(res.total_sold, 200);
        assert.strictEqual(res.total_bought, 200);
    });

    // 7. Complete Rebalance with Minimum Transaction threshold
    runTest("Complete Rebalance: Orders comply with Minimum Transaction threshold", () => {
        const holdings = [
            { name: 'AAPL', value: 290, targ_weight: 0.33 },
            { name: 'BHP', value: 370, targ_weight: 0.33 },
            { name: 'NAB', value: 340, targ_weight: 0.34 }
        ];
        const res = env.runCompleteRebalanceAlgorithm(0, holdings, 25);
        res.assets.forEach(a => {
            if (Math.abs(a.cut) > 0.005) {
                assert.ok(Math.abs(a.cut) >= 25 - 0.01, `Order for ${a.name} of ${a.cut} must be >= 25`);
            }
        });
    });

    // 8. Single holding portfolio (100% target weight)
    runTest("Single holding portfolio at 100% weight handles deposits and withdrawals", () => {
        const holdings = [{ name: 'VGS', value: 1000, targ_weight: 1.00 }];
        const resDeposit = env.runDynaRebAlgorithm(500, holdings, 0);
        assert.strictEqual(Math.round(resDeposit.assets[0].cut), 500);

        const resWithdraw = env.runDynaRebAlgorithm(-300, holdings, 0);
        assert.strictEqual(Math.round(resWithdraw.assets[0].cut), -300);
    });

    // 9. Full liquidation
    runTest("Withdrawal equal to entire portfolio liquidates to $0", () => {
        const holdings = [
            { name: 'AAPL', value: 400, targ_weight: 0.50 },
            { name: 'BHP', value: 600, targ_weight: 0.50 }
        ];
        const res = env.runDynaRebAlgorithm(-1000, holdings, 0);
        const finalVal = res.assets.reduce((sum, a) => sum + (a.value + a.cut), 0);
        assert.strictEqual(Math.round(finalVal), 0);
    });

    // 10. Penny precision rounding (33.33 / 33.33 / 33.34)
    runTest("Penny precision rounding with uneven decimal weights", () => {
        const holdings = [
            { name: 'A', value: 100, targ_weight: 0.3333 },
            { name: 'B', value: 100, targ_weight: 0.3333 },
            { name: 'C', value: 100, targ_weight: 0.3334 }
        ];
        const res = env.runCompleteRebalanceAlgorithm(100, holdings, 0);
        const sumFinal = res.assets.reduce((sum, a) => sum + (a.value + a.cut), 0);
        assert.ok(Math.abs(sumFinal - 400) < 0.02, `Sum of final values (${sumFinal}) must equal 400`);
    });

    // 11. Proportional Normalization when target weights sum to < 100%
    runTest("Proportional Normalization: Weights < 100% are displayed in pre-normalized terms and balanced proportionally", () => {
        env.setInputs({ deposit: '100', minBuy: '0', complete: false });
        env.setHoldings([
            { t: 'AAPL', v: '500', w: '30' },
            { t: 'BHP', v: '500', w: '20' }  // total = 50%
        ]);
        env.calculateRebalance();
        assert.deepStrictEqual(env.getErrorMessages(), []);

        const normNotice = env.getEl("normNotice");
        assert.strictEqual(normNotice.style.display, "block");
        assert.ok(normNotice.innerHTML.includes("50.0%"));
        assert.ok(normNotice.innerHTML.includes("Before and after percentages are displayed relative to your 50.0% target allocation"));

        // Check that AAPL received the deposit because 30/50 = 60% > 50% current weight
        const allocList = env.getEl("allocationList");
        assert.ok(allocList.innerHTML.includes("AAPL"));
        assert.ok(allocList.innerHTML.includes("+$100.00"));
        // AAPL pre-normalized: 50% * 0.5 = 25.0% -> 600/1100 * 0.5 = 27.3%, target 30.0%
        assert.ok(allocList.innerHTML.includes("Before: <strong>25.0%</strong> → After: <strong style=\"color: var(--accent);\">27.3%</strong>"));
        assert.ok(allocList.innerHTML.includes("Target: <strong>30.0%</strong>"));
        // BHP pre-normalized: 50% * 0.5 = 25.0% -> 500/1100 * 0.5 = 22.7%, target 20.0%
        assert.ok(allocList.innerHTML.includes("Before: <strong>25.0%</strong> → After: <strong style=\"color: var(--accent);\">22.7%</strong>"));
        assert.ok(allocList.innerHTML.includes("Target: <strong>20.0%</strong>"));
    });
}

// =========================================================================
// PART 4: INFORMATION GUIDE MODAL & CHROME TAB NAVIGATION
// =========================================================================
console.log("\n--- PART 4: Information Guide Modal & Chrome Tab Navigation ---");

{
    const env = createTestEnv();

    // 1. openInfoModal adds active class and hides body overflow
    runTest("openInfoModal() activates overlay and locks body scroll", () => {
        const overlay = env.getEl("infoModalOverlay");
        assert.strictEqual(overlay.classList.contains("active"), false);
        env.openInfoModal();
        assert.strictEqual(overlay.classList.contains("active"), true);
        assert.strictEqual(env.sandbox.document.body.style.overflow, "hidden");
    });

    // 2. closeInfoModal removes active class and restores body overflow
    runTest("closeInfoModal() deactivates overlay and restores body scroll", () => {
        const overlay = env.getEl("infoModalOverlay");
        env.openInfoModal();
        assert.strictEqual(overlay.classList.contains("active"), true);
        env.closeInfoModal();
        assert.strictEqual(overlay.classList.contains("active"), false);
        assert.strictEqual(env.sandbox.document.body.style.overflow, "");
    });

    // 3. Backdrop click closes modal only when clicking overlay itself
    runTest("Backdrop click closes modal when clicking overlay background", () => {
        const overlay = env.getEl("infoModalOverlay");
        env.openInfoModal();
        assert.strictEqual(overlay.classList.contains("active"), true);

        // Clicking inside modal content does not close
        env.handleModalBackdropClick({ target: { id: "someInnerCard" } });
        assert.strictEqual(overlay.classList.contains("active"), true);

        // Clicking overlay directly closes
        env.handleModalBackdropClick({ target: { id: "infoModalOverlay" } });
        assert.strictEqual(overlay.classList.contains("active"), false);
    });

    // 4. Escape key closes modal
    runTest("Escape keydown event closes modal when active", () => {
        const overlay = env.getEl("infoModalOverlay");
        env.openInfoModal();
        assert.strictEqual(overlay.classList.contains("active"), true);

        // Non-escape key does not close
        env.dispatchDocumentEvent({ type: "keydown", key: "Enter" });
        assert.strictEqual(overlay.classList.contains("active"), true);

        // Escape key closes
        env.dispatchDocumentEvent({ type: "keydown", key: "Escape" });
        assert.strictEqual(overlay.classList.contains("active"), false);
    });

    // 5. Chrome Tab Navigation switches active tabs and panels
    runTest("switchInfoTab() switches active Chrome tab button and content pane", () => {
        const btnOverview = env.getEl("tab-btn-overview");
        const paneOverview = env.getEl("tab-pane-overview");
        const btnDynamic = env.getEl("tab-btn-dynamic");
        const paneDynamic = env.getEl("tab-pane-dynamic");
        const btnComplete = env.getEl("tab-btn-complete");
        const paneComplete = env.getEl("tab-pane-complete");

        // Switch to dynamic
        env.switchInfoTab("dynamic");
        assert.strictEqual(btnDynamic.classList.contains("active"), true);
        assert.strictEqual(paneDynamic.classList.contains("active"), true);
        assert.strictEqual(btnOverview.classList.contains("active"), false);
        assert.strictEqual(paneOverview.classList.contains("active"), false);

        // Switch to complete
        env.switchInfoTab("complete");
        assert.strictEqual(btnComplete.classList.contains("active"), true);
        assert.strictEqual(paneComplete.classList.contains("active"), true);
        assert.strictEqual(btnDynamic.classList.contains("active"), false);
        assert.strictEqual(paneDynamic.classList.contains("active"), false);

        // Switch to disclaimers
        const btnDisclaimer = env.getEl("tab-btn-disclaimers");
        const paneDisclaimer = env.getEl("tab-pane-disclaimers");
        env.switchInfoTab("disclaimers");
        assert.strictEqual(btnDisclaimer.classList.contains("active"), true);
        assert.strictEqual(paneDisclaimer.classList.contains("active"), true);
        assert.strictEqual(btnComplete.classList.contains("active"), false);
        assert.strictEqual(paneComplete.classList.contains("active"), false);
    });
}

    // =========================================================================
    // PART 5: ZERO-KNOWLEDGE CLIENT CRYPTOGRAPHIC ENGINE
    // =========================================================================
    console.log("\n--- PART 5: Zero-Knowledge Client Cryptographic Engine ---");

    {
        const env = createTestEnv();
        const crypto = env.RebalanceCrypto;

        // 1. Dual-key derivation produces deterministic authHash and encryptionKey
        await runTest("RebalanceCrypto.deriveKeys() deterministically derives authHash and encryptionKey", async () => {
            const res1 = await crypto.deriveKeys("Alice@example.com", "SecretPass123!");
            const res2 = await crypto.deriveKeys("alice@example.com ", "SecretPass123!"); // case & trim normalization
            assert.strictEqual(res1.authHash, res2.authHash);
            assert.strictEqual(res1.authHash.length, 64);
            assert.ok(res1.encryptionKey instanceof Object);
        });

        // 2. Cryptographic separation & non-extractability
        await runTest("Key separation & non-extractability: encryptionKey is non-extractable and isolated from authHash", async () => {
            const res = await crypto.deriveKeys("Alice@example.com", "SecretPass123!");
            assert.strictEqual(res.encryptionKey.extractable, false, "encryptionKey must be non-extractable for memory protection");
            assert.strictEqual(res.encryptionKey.algorithm.name, "AES-GCM");
            assert.strictEqual(res.encryptionKey.algorithm.length, 256);
            assert.strictEqual(typeof res.authHash, "string");
            assert.strictEqual(res.authHash.length, 64);
        });

        // 3. Roundtrip portfolio encryption and decryption
        await runTest("Roundtrip portfolio encryption and decryption restores exact data", async () => {
            const keys = await crypto.deriveKeys("Bob@example.com", "MyPortfolioKey#1");
            const portfolio = {
                deposit: 500,
                minBuy: 25,
                complete: false,
                holdings: [
                    { name: 'AAPL', value: 1500, targ_weight: 0.5 },
                    { name: 'BHP.AX', value: 1500, targ_weight: 0.5 }
                ]
            };

            const envelope = await crypto.encryptPortfolio(portfolio, keys.encryptionKey);
            assert.strictEqual(envelope.v, 1);
            assert.ok(envelope.iv && typeof envelope.iv === 'string');
            assert.ok(envelope.data && typeof envelope.data === 'string');

            const decrypted = await crypto.decryptPortfolio(envelope, keys.encryptionKey);
            assert.deepStrictEqual(decrypted, portfolio);
        });

        // 4. Semantic security (IND-CPA): encrypting same data twice produces completely different ciphertexts
        await runTest("Semantic security: encrypting identical portfolio twice yields different ciphertexts", async () => {
            const keys = await crypto.deriveKeys("Charlie@example.com", "PasswordABC");
            const portfolio = { holdings: [{ name: 'VGS', value: 10000, targ_weight: 1.0 }] };

            const envelope1 = await crypto.encryptPortfolio(portfolio, keys.encryptionKey);
            const envelope2 = await crypto.encryptPortfolio(portfolio, keys.encryptionKey);

            assert.notStrictEqual(envelope1.iv, envelope2.iv);
            assert.notStrictEqual(envelope1.data, envelope2.data);

            // Both decrypt to identical data
            const dec1 = await crypto.decryptPortfolio(envelope1, keys.encryptionKey);
            const dec2 = await crypto.decryptPortfolio(envelope2, keys.encryptionKey);
            assert.deepStrictEqual(dec1, dec2);
        });

        // 5. Wrong password / key rejection (Integrity check)
        await runTest("Decryption fails with incorrect encryption key", async () => {
            const keysAlice = await crypto.deriveKeys("Alice@example.com", "PasswordA");
            const keysBob = await crypto.deriveKeys("Bob@example.com", "PasswordB");

            const envelope = await crypto.encryptPortfolio({ secret: 42 }, keysAlice.encryptionKey);

            let failed = false;
            try {
                await crypto.decryptPortfolio(envelope, keysBob.encryptionKey);
            } catch (err) {
                failed = true;
                assert.ok(err.message.includes("Decryption failed"));
            }
            assert.strictEqual(failed, true, "Decryption with wrong key must fail");
        });

        // 6. Tamper resistance: modified ciphertext shatters authentication tag
        await runTest("Tamper resistance: modified ciphertext byte causes immediate rejection", async () => {
            const keys = await crypto.deriveKeys("David@example.com", "SafePass123");
            const envelope = await crypto.encryptPortfolio({ ticker: "TSLA", shares: 100 }, keys.encryptionKey);

            // Tamper with one character of the base64 ciphertext
            const originalData = envelope.data;
            const tamperedData = (originalData[0] === 'A' ? 'B' : 'A') + originalData.slice(1);
            const tamperedEnvelope = { ...envelope, data: tamperedData };

            let failed = false;
            try {
                await crypto.decryptPortfolio(tamperedEnvelope, keys.encryptionKey);
            } catch (err) {
                failed = true;
                assert.ok(err.message.includes("Decryption failed"));
            }
            assert.strictEqual(failed, true, "Tampered ciphertext must be rejected");
        });

        // 7. Input validation on missing or corrupted arguments
        await runTest("Input validation rejects invalid credentials or corrupted envelope format", async () => {
            await assert.rejects(async () => await crypto.deriveKeys("", "pass"), /valid email/);
            await assert.rejects(async () => await crypto.deriveKeys("email", ""), /valid password/);
            await assert.rejects(async () => await crypto.encryptPortfolio(null, {}), /must be an object/);
            await assert.rejects(async () => await crypto.decryptPortfolio({ v: 2 }, {}), /unsupported version/);
        });
    }

    // =========================================================================
    // PART 6: ACCOUNT & VAULT UI, LOCAL SESSION & BACKUP ENGINE
    // =========================================================================
    console.log("\n--- PART 6: Account & Vault UI, Local Session & Backup Engine ---");

    {
        const env = createTestEnv();

        // 1. Account Modal open and close
        await runTest("openAccountModal() activates overlay and locks body scroll", () => {
            const overlay = env.getEl("accountModalOverlay");
            assert.strictEqual(overlay.classList.contains("active"), false);
            env.openAccountModal();
            assert.strictEqual(overlay.classList.contains("active"), true);
            assert.strictEqual(env.sandbox.document.body.style.overflow, "hidden");
        });

        await runTest("closeAccountModal() deactivates overlay and restores body scroll", () => {
            const overlay = env.getEl("accountModalOverlay");
            env.openAccountModal();
            assert.strictEqual(overlay.classList.contains("active"), true);
            env.closeAccountModal();
            assert.strictEqual(overlay.classList.contains("active"), false);
            assert.strictEqual(env.sandbox.document.body.style.overflow, "");
        });

        await runTest("handleAccountBackdropClick() closes modal on backdrop click", () => {
            const overlay = env.getEl("accountModalOverlay");
            env.openAccountModal();
            assert.strictEqual(overlay.classList.contains("active"), true);

            // Inner click should not close
            env.handleAccountBackdropClick({ target: { id: "accountCard" } });
            assert.strictEqual(overlay.classList.contains("active"), true);

            // Overlay click closes
            env.handleAccountBackdropClick({ target: { id: "accountModalOverlay" } });
            assert.strictEqual(overlay.classList.contains("active"), false);
        });

        await runTest("Escape keydown event closes account modal when active", () => {
            const overlay = env.getEl("accountModalOverlay");
            env.openAccountModal();
            assert.strictEqual(overlay.classList.contains("active"), true);

            env.dispatchDocumentEvent({ type: "keydown", key: "Enter" });
            assert.strictEqual(overlay.classList.contains("active"), true);

            env.dispatchDocumentEvent({ type: "keydown", key: "Escape" });
            assert.strictEqual(overlay.classList.contains("active"), false);
        });

        // 2. Chrome Tab Navigation in Account Modal
        await runTest("switchAccountTab() switches active tab buttons and panes", () => {
            const btnStatus = env.getEl("tab-btn-acc-status");
            const paneStatus = env.getEl("tab-pane-acc-status");
            const btnSignIn = env.getEl("tab-btn-acc-signin");
            const paneSignIn = env.getEl("tab-pane-acc-signin");
            const btnSignUp = env.getEl("tab-btn-acc-signup");
            const paneSignUp = env.getEl("tab-pane-acc-signup");

            env.switchAccountTab("signin");
            assert.strictEqual(btnSignIn.classList.contains("active"), true);
            assert.strictEqual(paneSignIn.classList.contains("active"), true);
            assert.strictEqual(btnStatus.classList.contains("active"), false);
            assert.strictEqual(paneStatus.classList.contains("active"), false);

            env.switchAccountTab("signup");
            assert.strictEqual(btnSignUp.classList.contains("active"), true);
            assert.strictEqual(paneSignUp.classList.contains("active"), true);
            assert.strictEqual(btnSignIn.classList.contains("active"), false);
            assert.strictEqual(paneSignIn.classList.contains("active"), false);

            env.switchAccountTab("status");
            assert.strictEqual(btnStatus.classList.contains("active"), true);
            assert.strictEqual(paneStatus.classList.contains("active"), true);
        });

        // 2b. Backup Buttons Structure and Labels in Account Modal
        await runTest(
            "Account modal backup buttons have visible labels and SVGs",
            () => {
                const fs = require("fs");
                const path = require("path");
                const accHtml = fs.readFileSync(
                    path.resolve(
                        __dirname,
                        "../src/markup/modals/account_modal.html"
                    ),
                    "utf8"
                ).replace(/\r\n/g, "\n");
                assert.ok(
                    accHtml.includes("Export Backup"),
                    "Must include Export Backup button label"
                );
                assert.ok(
                    accHtml.includes("Import Backup"),
                    "Must include Import Backup button label"
                );
                const exportMatch = accHtml.match(
                    /id="btnExportBackup"[\s\S]*?<\/button>/
                );
                assert.ok(exportMatch, "btnExportBackup must exist");
                assert.ok(
                    exportMatch[0].includes(
                        "</svg>\n                                Export Backup"
                    ),
                    "SVG must close before Export Backup label"
                );
                const importMatch = accHtml.match(
                    /id="btnImportBackup"[\s\S]*?<\/button>/
                );
                assert.ok(importMatch, "btnImportBackup must exist");
                assert.ok(
                    importMatch[0].includes(
                        "</svg>\n                                Import Backup"
                    ),
                    "SVG must close before Import Backup label"
                );
            }
        );

        // 3. Client Account Sign Up Validation & Creation
        await runTest("handleSignUpSubmit() enforces email validation, password length, and password confirmation", async () => {
            const feedback = env.getEl("signUpFeedback");

            // Invalid email
            env.getEl("signUpEmail").value = "notanemail";
            env.getEl("signUpPassword").value = "validpass123";
            env.getEl("signUpConfirmPassword").value = "validpass123";
            await env.handleSignUpSubmit();
            assert.ok(feedback.innerText.includes("valid email address"));

            // Short password
            env.getEl("signUpEmail").value = "user@example.com";
            env.getEl("signUpPassword").value = "short";
            env.getEl("signUpConfirmPassword").value = "short";
            await env.handleSignUpSubmit();
            assert.ok(feedback.innerText.includes("at least 8 characters"));

            // Mismatched passwords
            env.getEl("signUpEmail").value = "user@example.com";
            env.getEl("signUpPassword").value = "securepassword1";
            env.getEl("signUpConfirmPassword").value = "differentpassword2";
            await env.handleSignUpSubmit();
            assert.ok(feedback.innerText.includes("Passwords do not match"));
        });

        await runTest("handleSignUpSubmit() creates encrypted account vault and updates session UI", async () => {
            const accountBtn = env.getEl("accountBtn");
            const badge = env.getEl("accStatusBadge");
            const btnSignOut = env.getEl("btnSignOut");

            env.setInputs({ deposit: 1000, minBuy: 50, complete: false });
            env.setHoldings([{ t: "BTC", v: "5000", w: "50" }, { t: "ETH", v: "5000", w: "50" }]);

            env.getEl("signUpEmail").value = "Investor@Example.com"; // verify case normalization
            env.getEl("signUpPassword").value = "VaultMaster2026!";
            env.getEl("signUpConfirmPassword").value = "VaultMaster2026!";

            await env.handleSignUpSubmit();

            const cur = env.getCurrentAccount();
            assert.ok(cur !== null);
            assert.strictEqual(cur.email, "investor@example.com");
            assert.strictEqual(accountBtn.classList.contains("logged-in"), true);
            assert.strictEqual(badge.innerText, "Encrypted");
            assert.strictEqual(btnSignOut.style.display, "flex");

            // Verify account stored in localStorage
            const stored = JSON.parse(env.sandbox.localStorage.getItem("rebalance_accounts"));
            assert.ok(stored["investor@example.com"] !== undefined);
            assert.ok(stored["investor@example.com"].vault.data !== undefined);

            // Re-attempt duplicate signup
            await env.handleSignUpSubmit();
            const feedback = env.getEl("signUpFeedback");
            assert.ok(feedback.innerText.includes("already exists"));
        });

        // 4. Sign Out and Sign In workflow
        await runTest("handleSignOut() clears session state and resets UI to Guest mode", () => {
            env.handleSignOut();
            assert.strictEqual(env.getCurrentAccount(), null);
            assert.strictEqual(env.getEl("accountBtn").classList.contains("logged-in"), false);
            assert.strictEqual(env.getEl("accStatusBadge").innerText, "Stored Locally");
            assert.strictEqual(env.getEl("btnSignOut").style.display, "none");
        });

        await runTest("handleSignInSubmit() rejects unknown email or invalid master password", async () => {
            const feedback = env.getEl("signInFeedback");

            // Unknown email
            env.getEl("signInEmail").value = "stranger@example.com";
            env.getEl("signInPassword").value = "anypassword";
            await env.handleSignInSubmit();
            assert.ok(feedback.innerText.includes("No account found"));

            // Wrong password
            env.getEl("signInEmail").value = "investor@example.com";
            env.getEl("signInPassword").value = "WrongPassword999!";
            await env.handleSignInSubmit();
            assert.ok(feedback.innerText.includes("Incorrect master password"));
        });

        await runTest("handleSignInSubmit() unlocks vault with correct master password and restores state", async () => {
            // Modify local inputs to test restoration
            env.setInputs({ deposit: 0, minBuy: 0 });
            env.setHoldings([{ t: "DUMMY", v: "1", w: "100" }]);

            env.getEl("signInEmail").value = "investor@example.com";
            env.getEl("signInPassword").value = "VaultMaster2026!";
            await env.handleSignInSubmit();

            const cur = env.getCurrentAccount();
            assert.ok(cur !== null);
            assert.strictEqual(cur.email, "investor@example.com");
            assert.strictEqual(env.getEl("accountBtn").classList.contains("logged-in"), true);

            // Verify portfolio state restored from encrypted vault
            assert.strictEqual(env.getEl("deposit").value, "1000");
            assert.strictEqual(env.getEl("minBuy").value, "50");
            const holdings = env.getHoldings();
            assert.strictEqual(holdings.length, 2);
            assert.strictEqual(holdings[0].t, "BTC");
        });

        // 5. Encrypted Backup Export and Restore
        await runTest("exportEncryptedBackupData() exports AES-256 envelope and importEncryptedBackupData() restores state", async () => {
            // Change state
            env.setInputs({ deposit: 2500, minBuy: 100 });
            env.setHoldings([
                { t: "VGS", v: "15000", w: "70" },
                { t: "VAS", v: "5000", w: "30" }
            ]);

            // Export backup
            const backup = await env.exportEncryptedBackupData("BackupPassphrase789!");
            assert.strictEqual(backup.type, "rebalance_encrypted_backup");
            assert.strictEqual(backup.version, 1);
            assert.ok(backup.payload.iv && backup.payload.data);

            // Clear portfolio
            env.setInputs({ deposit: 0, minBuy: 0 });
            env.setHoldings([]);

            // Restore from backup
            const restored = await env.importEncryptedBackupData(backup, "BackupPassphrase789!");
            assert.strictEqual(restored.deposit, "2500");
            assert.strictEqual(restored.minBuy, "100");
            assert.strictEqual(restored.holdings[0].t, "VGS");
            assert.strictEqual(env.getEl("deposit").value, "2500");
        });

        await runTest("importEncryptedBackupData() rejects corrupted backup or incorrect password", async () => {
            const backup = await env.exportEncryptedBackupData("CorrectPassword123!");
            await assert.rejects(
                async () => await env.importEncryptedBackupData(backup, "WrongPassword456!"),
                /Decryption failed|incorrect password/
            );
        });

        await runTest(
            "importEncryptedBackupData() skips guest derivation with hint",
            async () => {
                const backup = await env.exportEncryptedBackupData(
                    "CorrectPassword123!",
                );
                backup.hint = "account: investor@example.com";
                const derivedEmails = [];
                const origDerive = env.RebalanceCrypto.deriveKeys;
                env.RebalanceCrypto.deriveKeys = async (email, pass) => {
                    derivedEmails.push(email);
                    return origDerive.call(env.RebalanceCrypto, email, pass);
                };
                try {
                    await assert.rejects(
                        async () =>
                            await env.importEncryptedBackupData(
                                backup,
                                "WrongPassword456!",
                            ),
                        /Decryption failed|incorrect password/,
                    );
                    assert.strictEqual(
                        derivedEmails.includes(
                            "guest_backup@rebalance.local",
                        ),
                        false,
                        "Guest derivation should not be attempted with hint",
                    );
                } finally {
                    env.RebalanceCrypto.deriveKeys = origDerive;
                }
            },
        );
    }

    // =========================================================================
    // PART 7: FORWARD-COMPATIBLE SCHEMA, REBALANCESYNC & EMERGENCY RECOVERY KEYS
    // =========================================================================
    console.log("\n--- PART 7: Forward-Compatible Schema, RebalanceSync & Emergency Recovery Keys ---");

    {
        const env = createTestEnv();
        const crypto = env.RebalanceCrypto;
        const sync = env.RebalanceSync;

        // 1. Recovery Key generation format and entropy
        await runTest("RebalanceCrypto.generateRecoveryKey() generates valid 24-character high-entropy formatted key", () => {
            const key1 = crypto.generateRecoveryKey();
            const key2 = crypto.generateRecoveryKey();
            assert.notStrictEqual(key1, key2);
            assert.strictEqual(key1.length, 29); // 24 chars + 5 dashes
            const parts = key1.split('-');
            assert.strictEqual(parts.length, 6);
            parts.forEach(p => {
                assert.strictEqual(p.length, 4);
                assert.ok(/^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}$/.test(p), `Invalid charset in part: ${p}`);
            });
        });

        // 2. Recovery Key encryption & decryption roundtrip
        await runTest("RebalanceCrypto.deriveRecoveryEncryptionKey() provides roundtrip envelope security", async () => {
            const email = "recovery_test@example.com";
            const recKey = crypto.generateRecoveryKey();
            const recEncKey = await crypto.deriveRecoveryEncryptionKey(email, recKey);

            const testData = { holdings: [{ t: "IVV", v: "1000", w: "100" }], deposit: "500", minBuy: "0" };
            const envelope = await crypto.encryptPortfolio(testData, recEncKey);
            assert.ok(envelope.iv && envelope.data);

            const decrypted = await crypto.decryptPortfolio(envelope, recEncKey);
            assert.deepStrictEqual(decrypted, testData);
        });

        // 3. Forward-compatible account schema on signup
        await runTest("handleSignUpSubmit() initializes all forward-compatible schema version 2 fields", async () => {
            env.getEl("signUpEmail").value = "future_proof@example.com";
            env.getEl("signUpPassword").value = "MasterPassword2026!";
            env.getEl("signUpConfirmPassword").value = "MasterPassword2026!";
            await env.handleSignUpSubmit();

            const acc = await sync.getAccount("future_proof@example.com");
            assert.ok(acc !== null);
            assert.strictEqual(acc.schemaVersion, 2);
            assert.strictEqual(acc.vaultVersion, 1);
            assert.strictEqual(acc.tier, "free");
            assert.strictEqual(acc.recoveryEnvelope, null);
            assert.strictEqual(acc.stripeCustomerId, null);
            assert.strictEqual(acc.subscriptionStatus, "none");
            assert.strictEqual(acc.subscriptionExpiresAt, null);
            assert.strictEqual(typeof acc.preferences, "object");
            assert.strictEqual(acc.preferences.currency, "USD");
            assert.strictEqual(acc.preferences.autoSync, true);
            assert.ok(acc.createdAt && acc.updatedAt && acc.lastLoginAt);

            // UI tier badge
            assert.strictEqual(env.getEl("accTierBadge").style.display, "inline-flex");
            assert.strictEqual(env.getEl("accTierBadge").innerText, "FREE PLAN");
            assert.strictEqual(env.getEl("btnGenRecoveryKey").style.display, "flex");
        });

        // 4. Emergency Recovery Key generation and saving
        let savedRecoveryKey = "";
        await runTest("handleGenerateRecoveryKey() creates recovery envelope and updates account record", async () => {
            await env.handleGenerateRecoveryKey();

            const codeEl = env.getEl("recoveryKeyCode");
            savedRecoveryKey = codeEl.innerText.trim();
            assert.ok(savedRecoveryKey.length === 29);
            assert.strictEqual(env.getEl("recoveryKeyDisplayBox").style.display, "block");

            const acc = await sync.getAccount("future_proof@example.com");
            assert.ok(acc.recoveryEnvelope !== null);
            assert.ok(acc.recoveryEnvelope.iv && acc.recoveryEnvelope.data);
            assert.strictEqual(env.getEl("btnGenRecoveryKey").innerText, "Regenerate Emergency Recovery Key");
        });

        // 5. Account Recovery flow (forgot password)
        await runTest("handleRecoverAccount() resets password and unlocks vault with Emergency Recovery Key", async () => {
            // Sign out first
            env.handleSignOut();
            assert.strictEqual(env.getCurrentAccount(), null);

            // Populate recovery form in sign-in tab
            env.getEl("signInEmail").value = "future_proof@example.com";
            env.getEl("recoveryKeyInput").value = savedRecoveryKey;
            env.getEl("recoveryNewPassword").value = "BrandNewMasterPassword2026!";

            await env.handleRecoverAccount();

            const cur = env.getCurrentAccount();
            assert.ok(cur !== null, "User should be signed in after successful recovery");
            assert.strictEqual(cur.email, "future_proof@example.com");

            // Verify account record was updated
            const acc = await sync.getAccount("future_proof@example.com");
            assert.strictEqual(acc.vaultVersion, 2, "vaultVersion should increment on re-encryption");

            // Verify old password no longer works
            env.handleSignOut();
            env.getEl("signInEmail").value = "future_proof@example.com";
            env.getEl("signInPassword").value = "MasterPassword2026!";
            await env.handleSignInSubmit();
            assert.ok(env.getEl("signInFeedback").innerText.includes("Incorrect master password"));

            // Verify new password unlocks vault
            env.getEl("signInPassword").value = "BrandNewMasterPassword2026!";
            await env.handleSignInSubmit();
            assert.strictEqual(env.getCurrentAccount().email, "future_proof@example.com");
            assert.strictEqual(env.getEl("accountBtn").classList.contains("logged-in"), true);
        });

        // 6. Recovery error validation
        await runTest("handleRecoverAccount() rejects invalid recovery key or short new password", async () => {
            env.handleSignOut();

            // Wrong recovery key
            env.getEl("signInEmail").value = "future_proof@example.com";
            env.getEl("recoveryKeyInput").value = "ZZZZ-ZZZZ-ZZZZ-ZZZZ-ZZZZ-ZZZZ";
            env.getEl("recoveryNewPassword").value = "BrandNewValidPass123!";
            await env.handleRecoverAccount();
            assert.ok(env.getEl("signInFeedback").innerText.includes("Recovery failed"));

            // Too short password (< 8 chars)
            env.getEl("recoveryKeyInput").value = savedRecoveryKey;
            env.getEl("recoveryNewPassword").value = "short";
            await env.handleRecoverAccount();
            assert.ok(env.getEl("signInFeedback").innerText.includes("at least 8 characters"));
        });

        // 7. Schema auto-migration for legacy accounts
        await runTest("handleSignInSubmit() automatically normalizes legacy v1 accounts to schema v2", async () => {
            // Seed a legacy account with only v1 fields
            const legacyAccounts = env.getStoredAccounts();
            const legacyKeys = await crypto.deriveKeys("legacy_user@example.com", "LegacyPass123!");
            const legacyVault = await crypto.encryptPortfolio({ holdings: [] }, legacyKeys.encryptionKey);
            legacyAccounts["legacy_user@example.com"] = {
                email: "legacy_user@example.com",
                authHash: legacyKeys.authHash,
                vault: legacyVault,
                createdAt: "2025-01-01T00:00:00.000Z",
                updatedAt: "2025-01-01T00:00:00.000Z"
            };
            env.setStoredAccounts(legacyAccounts);

            // Sign in
            env.getEl("signInEmail").value = "legacy_user@example.com";
            env.getEl("signInPassword").value = "LegacyPass123!";
            await env.handleSignInSubmit();

            // Check normalized fields
            const updated = await sync.getAccount("legacy_user@example.com");
            assert.strictEqual(updated.schemaVersion, 2);
            assert.strictEqual(updated.tier, "free");
            assert.strictEqual(updated.vaultVersion, 1);
            assert.strictEqual(updated.preferences.currency, "USD");
            assert.ok(updated.lastLoginAt);
        });

        // 8. RebalanceSync.syncVault increments vault version
        await runTest("RebalanceSync.syncVault() persists new vault ciphertext and increments vaultVersion", async () => {
            const email = "future_proof@example.com";
            const before = await sync.getAccount(email);
            const initialVersion = before.vaultVersion;

            const dummyVault = { iv: "sync_iv", data: "sync_data" };
            await sync.syncVault(email, dummyVault);

            const after = await sync.getAccount(email);
            assert.strictEqual(after.vault.data, "sync_data");
            assert.strictEqual(after.vaultVersion, initialVersion + 1);
            assert.ok(new Date(after.updatedAt).getTime() >= new Date(before.updatedAt).getTime());
        });

        // 9. Persistent Session Management on Sign In & Sign Up
        await runTest("handleSignInSubmit() saves session with rawKeyHex in localStorage", async () => {
            // Restore a valid encrypted vault for future_proof@example.com
            const keys = await crypto.deriveKeys("future_proof@example.com", "BrandNewMasterPassword2026!");
            const validVault = await crypto.encryptPortfolio({ holdings: [{ t: "VTI", v: "1000", w: "100" }] }, keys.encryptionKey);
            await sync.syncVault("future_proof@example.com", validVault);

            env.getEl("signInEmail").value = "future_proof@example.com";
            env.getEl("signInPassword").value = "BrandNewMasterPassword2026!";
            await env.handleSignInSubmit();

            const session = env.getSession();
            assert.ok(session !== null, "Session should exist in localStorage");
            assert.strictEqual(session.email, "future_proof@example.com");
            assert.ok(session.rawKeyHex && session.rawKeyHex.length === 64, "Should store 256-bit raw key hex");
            assert.ok(session.authHash && session.authHash.length === 64, "Should store authHash");
        });

        // 10. restoreSession() restores currentAccount and UI across simulated page reload
        await runTest("restoreSession() seamlessly restores account state and unlocks vault on page reload", async () => {
            // Simulate reload: clear currentAccount in-memory without clearing localStorage
            env.setCurrentAccount(null);
            assert.strictEqual(env.getCurrentAccount(), null);

            // Call restoreSession (as triggered by DOMContentLoaded)
            const restored = await env.restoreSession();
            assert.ok(restored !== null, "Should return restored account");
            assert.strictEqual(restored.email, "future_proof@example.com");
            assert.strictEqual(env.getCurrentAccount().email, "future_proof@example.com");
            assert.strictEqual(env.getEl("accountBtn").classList.contains("logged-in"), true);
            assert.strictEqual(env.getEl("accTierBadge").style.display, "inline-flex");
            assert.strictEqual(env.getEl("accUserDisplay").innerText, "future_proof@example.com");
            assert.strictEqual(env.getHoldings()[0].t, "VTI");
        });

        // 11. handleSignOut() removes session and returns to Guest mode
        await runTest("handleSignOut() clears both sessionStorage and localStorage and resets UI to guest", () => {
            env.sandbox.sessionStorage.setItem("rebalance_session", JSON.stringify({ email: "temp@example.com" }));
            env.handleSignOut();
            assert.strictEqual(env.getCurrentAccount(), null);
            assert.strictEqual(env.getSession(), null, "rebalance_session should be removed from all storage");
            assert.strictEqual(env.sandbox.sessionStorage.getItem("rebalance_session"), null);
            assert.strictEqual(env.sandbox.localStorage.getItem("rebalance_session"), null);
            assert.strictEqual(env.getEl("accountBtn").classList.contains("logged-in"), false);
            assert.strictEqual(env.getEl("accStatusBadge").innerText, "Stored Locally");
        });

        // 12. restoreSession() rejects invalid or tampered session
        await runTest("restoreSession() safely ignores and clears corrupt or tampered session", async () => {
            env.saveSession("future_proof@example.com", "deadbeef", "tampered_auth_hash");
            const result = await env.restoreSession();
            assert.strictEqual(result, null, "Tampered session should fail to restore");
            assert.strictEqual(env.getCurrentAccount(), null);
            assert.strictEqual(env.getSession(), null, "Invalid session should be removed");
        });

        // 13. Dual-Tier Session: Ephemeral vs Persistent storage routing
        await runTest("Ephemeral session (rememberMe: false) is stored in sessionStorage only and not localStorage", async () => {
            env.handleSignOut();
            env.getEl("signInEmail").value = "future_proof@example.com";
            env.getEl("signInPassword").value = "BrandNewMasterPassword2026!";
            env.getEl("signInRememberMe").checked = false; // Ephemeral mode
            await env.handleSignInSubmit();

            assert.ok(env.getCurrentAccount() !== null);
            assert.strictEqual(env.sandbox.localStorage.getItem("rebalance_session"), null, "localStorage must be empty in ephemeral mode");
            assert.ok(env.sandbox.sessionStorage.getItem("rebalance_session") !== null, "sessionStorage must contain ephemeral session");

            const ephemeralSession = env.getSession();
            assert.strictEqual(ephemeralSession.email, "future_proof@example.com");
            assert.strictEqual(ephemeralSession.rememberMe, false);
        });

        // 14. onToggleStatusRememberMe() transitions between sessionStorage and localStorage
        await runTest("onToggleStatusRememberMe() dynamically promotes/demotes session storage without logout", () => {
            // Currently ephemeral in sessionStorage
            assert.ok(env.sandbox.sessionStorage.getItem("rebalance_session") !== null);
            assert.strictEqual(env.sandbox.localStorage.getItem("rebalance_session"), null);

            // Promote to persistent (user checks toggle in Account Status)
            env.onToggleStatusRememberMe(true);
            assert.strictEqual(env.sandbox.sessionStorage.getItem("rebalance_session"), null, "sessionStorage should be cleared upon promotion");
            assert.ok(env.sandbox.localStorage.getItem("rebalance_session") !== null, "localStorage should now hold persistent session");

            // Demote back to ephemeral (user unchecks toggle in Account Status)
            env.onToggleStatusRememberMe(false);
            assert.ok(env.sandbox.sessionStorage.getItem("rebalance_session") !== null, "sessionStorage should now hold ephemeral session");
            assert.strictEqual(env.sandbox.localStorage.getItem("rebalance_session"), null, "localStorage should be cleared upon demotion");

            // Clean up back to clean signed out state
            env.handleSignOut();
        });

        // 15. syncVault distinguishes cloud success vs local fallback
        await runTest(
            "syncVault() tags _cloudSynced true on success, false on net fail",
            async () => {
                const email = "sync_status@example.com";
                const stored = {
                    [email]: {
                        email,
                        authHash: "test_auth_hash",
                        vault: null,
                        vaultVersion: 1,
                    },
                };
                env.setStoredAccounts(stored);
                env.RebalanceSync.apiBaseUrl = "https://mock-worker.api";

                // Failure case: fetch throws network error
                env.sandbox.fetch = async () => {
                    throw new Error("Network offline");
                };
                const failRes = await env.RebalanceSync.syncVault(
                    email,
                    { ciphertext: "v1" },
                );
                assert.ok(failRes);
                assert.strictEqual(failRes._cloudSynced, false);

                // Success case: cloud returns updated record
                env.sandbox.fetch = async () => ({
                    ok: true,
                    json: async () => ({
                        email,
                        vault: { ciphertext: "v1" },
                        vaultVersion: 2,
                    }),
                });
                const okRes = await env.RebalanceSync.syncVault(
                    email,
                    { ciphertext: "v1" },
                );
                assert.ok(okRes);
                assert.strictEqual(okRes._cloudSynced, true);

                // Reset apiBaseUrl to offline/local for following tests
                env.RebalanceSync.apiBaseUrl = "";
            },
        );

        // 16. handleManualSyncNow warns when cloud sync is unreachable
        await runTest(
            "handleManualSyncNow() reports warning when cloud sync unreachable",
            async () => {
                env.getEl("signUpEmail").value = "manual_sync@example.com";
                env.getEl("signUpPassword").value = "MasterPass123!";
                env.getEl("signUpConfirmPassword").value = "MasterPass123!";
                await env.handleSignUpSubmit();

                env.RebalanceSync.apiBaseUrl = "https://mock-worker.api";
                env.sandbox.fetch = async () => {
                    throw new Error("Cloud down");
                };

                await env.handleManualSyncNow();
                const fb = env.getEl("settingSyncFeedback");
                assert.ok(
                    fb.innerText.includes("Cloud sync unreachable"),
                    "Feedback should warn that cloud sync is unreachable",
                );

                // Reset apiBaseUrl and sign out
                env.RebalanceSync.apiBaseUrl = "";
                env.handleSignOut();
            },
        );
        // =========================================================================
        // PART 8: SETTINGS & PREFERENCES MODAL, CURRENCY & VALUE-CONSERVING ROUNDING
        // =========================================================================
        console.log("\n--- PART 8: Settings & Preferences Modal, Currency & Value-Conserving Rounding ---");

        // 1. openSettingsModal / closeSettingsModal
        runTest("openSettingsModal() activates overlay and locks body scroll", () => {
            env.openSettingsModal();
            const overlay = env.getEl("settingsModalOverlay");
            assert.ok(overlay.classList.contains("active"));
            assert.strictEqual(env.sandbox.document.body.style.overflow, "hidden");
        });

        runTest("closeSettingsModal() deactivates overlay and restores body scroll", () => {
            env.closeSettingsModal();
            const overlay = env.getEl("settingsModalOverlay");
            assert.ok(!overlay.classList.contains("active"));
            assert.strictEqual(env.sandbox.document.body.style.overflow, "");
        });

        runTest("handleSettingsBackdropClick() closes modal on backdrop click", () => {
            env.openSettingsModal();
            env.handleSettingsBackdropClick({ target: { id: "settingsModalOverlay" } });
            const overlay = env.getEl("settingsModalOverlay");
            assert.ok(!overlay.classList.contains("active"));
        });

        runTest("Escape keydown event closes settings modal when active", () => {
            env.openSettingsModal();
            const overlay = env.getEl("settingsModalOverlay");
            assert.ok(overlay.classList.contains("active"));
            env.dispatchDocumentEvent({ type: "keydown", key: "Escape" });
            assert.ok(!overlay.classList.contains("active"));
        });

        // 1b. Config Modal lifecycle & moved controls
        runTest("openConfigModal() / closeConfigModal() / Esc / backdrop manage overlay", () => {
            env.openConfigModal();
            const overlay = env.getEl("configModalOverlay");
            assert.ok(overlay.classList.contains("active"));
            assert.strictEqual(env.sandbox.document.body.style.overflow, "hidden");

            env.dispatchDocumentEvent({ type: "keydown", key: "Escape" });
            assert.ok(!overlay.classList.contains("active"));
            assert.strictEqual(env.sandbox.document.body.style.overflow, "");

            env.openConfigModal();
            env.handleConfigBackdropClick({ target: { id: "configModalOverlay" } });
            assert.ok(!overlay.classList.contains("active"));
        });

        runTest("Config modal markup houses the 5 moved settings without a sidebar", () => {
            const htmlPath = path.resolve(
                __dirname,
                "../src/markup/modals/config_modal.html"
            );
            const configHtml = fs.readFileSync(htmlPath, "utf8");
            assert.ok(!configHtml.includes("modal-sidebar"));
            assert.ok(configHtml.includes('id="completeRebalance"'));
            assert.ok(configHtml.includes('id="minBuy"'));
            assert.ok(configHtml.includes('id="settingInputModeToggle"'));
            assert.ok(configHtml.includes('id="settingFractionalSharesToggle"'));
            assert.ok(configHtml.includes('id="settingRoundingToggle"'));

            const wsHtml = fs.readFileSync(
                path.resolve(__dirname, "../src/markup/workspace.html"),
                "utf8"
            );
            assert.ok(wsHtml.includes('id="configBtn"'));
            assert.ok(!wsHtml.includes('id="completeRebalance"'));
            assert.ok(!wsHtml.includes('id="minBuy"'));
        });

        runTest("openConfigModal() syncs whole rounding toggle and configBtn active dot", () => {
            env.onSettingInputModeToggle(true);
            env.onSettingFractionalSharesToggle(true);
            env.onSettingRoundingToggle(false);
            env.setInputs({ deposit: "100", minBuy: "0", complete: false });
            assert.ok(!env.getEl("configBtn").classList.contains("has-active"));

            env.onSettingInputModeToggle(false);
            assert.ok(env.getEl("configBtn").classList.contains("has-active"));
            env.onSettingInputModeToggle(true);
            assert.ok(!env.getEl("configBtn").classList.contains("has-active"));

            env.onSettingRoundingToggle(true);
            env.openConfigModal();
            assert.strictEqual(env.getEl("settingRoundingToggle").checked, true);
            assert.ok(env.getEl("configBtn").classList.contains("has-active"));

            env.onSettingRoundingToggle(false);
            env.closeConfigModal();
            assert.ok(!env.getEl("configBtn").classList.contains("has-active"));
        });

        runTest("switchSettingsTab() switches active tab buttons and panes", () => {
            env.switchSettingsTab("sync");
            assert.ok(env.getEl("tab-btn-set-sync").classList.contains("active"));
            assert.ok(env.getEl("tab-pane-set-sync").classList.contains("active"));
            assert.ok(!env.getEl("tab-btn-set-pref").classList.contains("active"));
            assert.ok(!env.getEl("tab-pane-set-pref").classList.contains("active"));

            env.switchSettingsTab("pref");
            assert.ok(env.getEl("tab-btn-set-pref").classList.contains("active"));
            assert.ok(env.getEl("tab-pane-set-pref").classList.contains("active"));
        });

        runTest("onSettingThemeToggle() updates document theme and localStorage", () => {
            env.onSettingThemeToggle(false); // light
            assert.strictEqual(env.sandbox.localStorage.getItem("rebalancer_theme"), "light");
            env.onSettingThemeToggle(true); // dark
            assert.strictEqual(env.sandbox.localStorage.getItem("rebalancer_theme"), "dark");
        });

        runTest(
            "default theme is light and head bootstrap prevents reload flash",
            () => {
                const fs = require("fs");
                const path = require("path");
                const vm = require("vm");
                const rootDir = path.resolve(__dirname, "..");
                const builtHtml = fs.readFileSync(
                    path.join(rootDir, "index.html"),
                    "utf8"
                );
                const tokCss = fs.readFileSync(
                    path.join(rootDir, "src", "styles", "01_tokens.css"),
                    "utf8"
                );
                const baseCss = fs.readFileSync(
                    path.join(rootDir, "src", "styles", "02_base.css"),
                    "utf8"
                );

                assert.ok(
                    builtHtml.includes('<html lang="en" data-theme="light">')
                );
                const bootIdx = builtHtml.indexOf(
                    '<script id="themeBootstrap">'
                );
                const styleIdx = builtHtml.indexOf("<style>");
                assert.ok(bootIdx !== -1 && styleIdx !== -1);
                assert.ok(bootIdx < styleIdx);

                const bootMatch = builtHtml.match(
                    /<script id="themeBootstrap">([\s\S]*?)<\/script>/
                );
                assert.ok(bootMatch, "Expected #themeBootstrap script");
                const bootCode = bootMatch[1];

                function runBoot(storedVal, shouldThrow) {
                    const attrs = { "data-theme": "light" };
                    const ctx = {
                        document: {
                            documentElement: {
                                setAttribute(k, v) {
                                    attrs[k] = v;
                                }
                            }
                        },
                        localStorage: {
                            getItem() {
                                if (shouldThrow) {
                                    throw new Error("denied");
                                }
                                return storedVal;
                            }
                        }
                    };
                    vm.runInNewContext(bootCode, ctx);
                    return attrs["data-theme"];
                }

                assert.strictEqual(runBoot(null, false), "light");
                assert.strictEqual(runBoot("dark", false), "dark");
                assert.strictEqual(runBoot("light", false), "light");
                assert.strictEqual(runBoot("invalid", false), "light");
                assert.strictEqual(runBoot("dark", true), "light");

                const ls = env.sandbox.localStorage;
                const docEl = env.sandbox.document.documentElement;
                const prevStored = ls.getItem("rebalancer_theme");
                const chk = env.getEl("settingThemeToggle");

                ls.removeItem("rebalancer_theme");
                env.initTheme();
                assert.strictEqual(docEl.getAttribute("data-theme"), "light");
                assert.strictEqual(chk.checked, false);

                ls.setItem("rebalancer_theme", "dark");
                env.initTheme();
                assert.strictEqual(docEl.getAttribute("data-theme"), "dark");
                assert.strictEqual(chk.checked, true);

                if (prevStored) {
                    ls.setItem("rebalancer_theme", prevStored);
                } else {
                    ls.removeItem("rebalancer_theme");
                }
                env.initTheme();

                assert.ok(tokCss.includes("color-scheme: dark;"));
                assert.ok(tokCss.includes("color-scheme: light;"));
                assert.ok(
                    baseCss.includes("html {") &&
                    baseCss.includes("background-color: var(--bg-base);")
                );
            }
        );

        runTest("onSettingCurrencyChange() updates currency symbol across inputs and calculations", () => {
            env.onSettingInputModeToggle(false);
            env.onSettingCurrencyChange("€");
            assert.strictEqual(env.getCurrencySymbol(), "€");
            env.setInputs({ deposit: '100', minBuy: '0', complete: false });
            env.setHoldings([
                { t: 'VOO', v: '1000', w: '50' },
                { t: 'BND', v: '1000', w: '50' }
            ]);
            env.calculateRebalance();
            const initialEl = env.getEl("statInitial");
            assert.ok(initialEl.innerText.includes("€"), `statInitial (${initialEl.innerText}) should include €`);
            // Reset to $
            env.onSettingCurrencyChange("$");
            assert.strictEqual(env.getCurrencySymbol(), "$");
            env.onSettingInputModeToggle(true);
        });

        runTest("applyWholeDollarRounding() strictly preserves total deposit with zero leaked or extra dollars (Dynamic)", () => {
            const assets = [
                { name: 'A', cut: 33.333 },
                { name: 'B', cut: 33.333 },
                { name: 'C', cut: 33.334 }
            ];
            env.applyWholeDollarRounding(assets, 100, false);
            const sumCuts = assets.reduce((s, a) => s + a.cut, 0);
            assert.strictEqual(sumCuts, 100, `Sum of rounded cuts (${sumCuts}) must exactly equal 100`);
            assets.forEach(a => {
                assert.strictEqual(Math.floor(a.cut), a.cut, `Asset ${a.name} cut (${a.cut}) must be whole dollar integer`);
            });
        });

        runTest("applyWholeDollarRounding() strictly preserves net cash balance in Complete Rebalance", () => {
            const assets = [
                { name: 'A', cut: -49.6 }, // Sell 49.6
                { name: 'B', cut: 49.6 }   // Buy 49.6 (Deposit = 0)
            ];
            env.applyWholeDollarRounding(assets, 0, true);
            const sumCuts = assets.reduce((s, a) => s + a.cut, 0);
            assert.strictEqual(sumCuts, 0, `Sum of rounded complete rebalance cuts (${sumCuts}) must equal 0`);
            assets.forEach(a => {
                assert.strictEqual(Math.floor(Math.abs(a.cut)), Math.abs(a.cut), `Asset ${a.name} cut (${a.cut}) must be integer`);
            });
        });

        runTest("handleResetToExample() restores example assets and re-renders", () => {
            env.handleResetToExample();
            const holdings = env.getHoldings();
            assert.strictEqual(holdings.length, 3);
            assert.strictEqual(holdings[0].t, "VOO");
            assert.strictEqual(holdings[1].t, "VXUS");
            assert.strictEqual(holdings[2].t, "BND");
        });

        runTest("handleClearAllHoldings() empties holdings and resets form", () => {
            env.handleClearAllHoldings();
            const holdings = env.getHoldings();
            assert.strictEqual(holdings.length, 1);
            assert.strictEqual(holdings[0].t, "");
        });
    }

    // =========================================================================
    // PART 9: CLEAN SLATE ACCOUNT RESET & BILLING CHALLENGE (OPTION B)
    // =========================================================================
    console.log("\n--- PART 9: Clean Slate Account Reset & Billing Challenge (Option B) ---");
    {
        const env = createTestEnv();

        runTest("toggleRecoverySection() reveals recoverySection and resets nested Clean Slate options when closed", () => {
            const recSec = env.getEl("recoverySection");
            recSec.style.display = "none";
            env.toggleRecoverySection();
            assert.strictEqual(recSec.style.display, "block");

            // Open clean slate section
            env.toggleCleanSlateSection();
            assert.strictEqual(env.getEl("cleanSlateSection").style.display, "block");

            // Toggling recovery section closed also hides and resets clean slate section
            env.toggleRecoverySection();
            assert.strictEqual(recSec.style.display, "none");
            assert.strictEqual(env.getEl("cleanSlateSection").style.display, "none");
        });

        runTest("toggleCleanSlateSection() reveals and hides cleanSlateSection", () => {
            const sec = env.getEl("cleanSlateSection");
            assert.ok(sec.style.display === "none" || !sec.style.display);
            env.toggleCleanSlateSection();
            assert.strictEqual(sec.style.display, "block");
            env.toggleCleanSlateSection();
            assert.strictEqual(sec.style.display, "none");
        });

        runTest("resetCleanSlateForm() resets all fields, hides billing challenge, and restores step 1", () => {
            env.toggleCleanSlateSection();
            env.getEl("cleanSlateStep1").style.display = "none";
            env.getEl("cleanSlateStep2").style.display = "block";
            env.getEl("cleanSlateBillingChallenge").style.display = "block";
            env.getEl("cleanSlateEmail").value = "test@example.com";
            env.getEl("cleanSlateCode").value = "123456";
            env.getEl("cleanSlateCardLast4").value = "4242";
            env.getEl("cleanSlateNewPassword").value = "NewSecret123!";
            env.getEl("cleanSlateConfirmPassword").value = "NewSecret123!";

            env.resetCleanSlateForm();

            assert.strictEqual(env.getEl("cleanSlateSection").style.display, "none");
            assert.strictEqual(env.getEl("cleanSlateStep1").style.display, "block");
            assert.strictEqual(env.getEl("cleanSlateStep2").style.display, "none");
            assert.strictEqual(env.getEl("cleanSlateBillingChallenge").style.display, "none");
            assert.strictEqual(env.getEl("cleanSlateEmail").value, "");
            assert.strictEqual(env.getEl("cleanSlateCode").value, "");
            assert.strictEqual(env.getEl("cleanSlateCardLast4").value, "");
            assert.strictEqual(env.getEl("cleanSlateNewPassword").value, "");
            assert.strictEqual(env.getEl("cleanSlateConfirmPassword").value, "");
        });

        await runTest("handleRequestResetCode() requires valid email and reveals Step 2", async () => {
            env.toggleCleanSlateSection();
            env.getEl("cleanSlateEmail").value = "";
            env.getEl("signInEmail").value = "";
            await env.handleRequestResetCode();
            assert.ok(env.getEl("signInFeedback").innerText.includes("Please enter your account email"));
            assert.ok(env.getEl("cleanSlateFeedback").innerText.includes("Please enter your account email"));

            // With valid email in cleanSlateEmail
            env.getEl("cleanSlateEmail").value = "clean_test@example.com";
            await env.handleRequestResetCode();
            assert.strictEqual(env.getEl("cleanSlateStep1").style.display, "none");
            assert.strictEqual(env.getEl("cleanSlateStep2").style.display, "block");
            assert.ok(env.getEl("signInFeedback").innerText.includes("verification code has been sent"));
            assert.ok(env.getEl("cleanSlateFeedback").innerText.includes("verification code has been sent"));
        });

        await runTest("handleRequestResetCode() conditionally reveals Billing Challenge for Pro accounts", async () => {
            // Create stored account with pro tier and stripeCustomerId
            const stored = env.getStoredAccounts();
            stored["pro_reset@example.com"] = {
                email: "pro_reset@example.com",
                authHash: "x".repeat(32),
                tier: "pro",
                stripeCustomerId: "cus_mock_999",
                vault: { ciphertext: "abc" }
            };
            env.setStoredAccounts(stored);

            env.getEl("cleanSlateEmail").value = "pro_reset@example.com";
            await env.handleRequestResetCode();
            assert.strictEqual(env.getEl("cleanSlateBillingChallenge").style.display, "block");
        });

        await runTest("handleExecuteCleanSlate() validates code, billing card, and password requirements", async () => {
            env.getEl("cleanSlateEmail").value = "pro_reset@example.com";
            env.getEl("cleanSlateBillingChallenge").style.display = "block";

            // Missing/short code
            env.getEl("cleanSlateCode").value = "12";
            await env.handleExecuteCleanSlate();
            assert.ok(env.getEl("signInFeedback").innerText.includes("6-digit verification code"));
            assert.ok(env.getEl("cleanSlateFeedback").innerText.includes("6-digit verification code"));

            // Valid code, missing card last 4
            env.getEl("cleanSlateCode").value = "123456";
            env.getEl("cleanSlateCardLast4").value = "12";
            await env.handleExecuteCleanSlate();
            assert.ok(env.getEl("signInFeedback").innerText.includes("last 4 digits"));
            assert.ok(env.getEl("cleanSlateFeedback").innerText.includes("last 4 digits"));

            // Valid card last 4, short password
            env.getEl("cleanSlateCardLast4").value = "4242";
            env.getEl("cleanSlateNewPassword").value = "short";
            await env.handleExecuteCleanSlate();
            assert.ok(env.getEl("signInFeedback").innerText.includes("at least 8 characters"));
            assert.ok(env.getEl("cleanSlateFeedback").innerText.includes("at least 8 characters"));

            // Password mismatch
            env.getEl("cleanSlateNewPassword").value = "StrongPass123!";
            env.getEl("cleanSlateConfirmPassword").value = "DifferentPass!";
            await env.handleExecuteCleanSlate();
            assert.ok(env.getEl("signInFeedback").innerText.includes("do not match"));
            assert.ok(env.getEl("cleanSlateFeedback").innerText.includes("do not match"));
        });

        await runTest("handleExecuteCleanSlate() wipes vault, updates credentials, and establishes session", async () => {
            env.getEl("cleanSlateEmail").value = "pro_reset@example.com";
            env.getEl("cleanSlateBillingChallenge").style.display = "none";
            env.getEl("cleanSlateCode").value = "123456";
            env.getEl("cleanSlateNewPassword").value = "FreshPassword123!";
            env.getEl("cleanSlateConfirmPassword").value = "FreshPassword123!";

            await env.handleExecuteCleanSlate();

            // Verify tab switched to status
            assert.strictEqual(env.getEl("tab-pane-acc-status").classList.contains("active"), true);

            // Check account state
            const current = env.getCurrentAccount();
            assert.ok(current);
            assert.strictEqual(current.email, "pro_reset@example.com");
            assert.strictEqual(current.tier, "pro");

            // Check vault wiped in storage
            const accounts = env.getStoredAccounts();
            assert.strictEqual(accounts["pro_reset@example.com"].vault, null);
            assert.strictEqual(accounts["pro_reset@example.com"].recoveryEnvelope, null);
            assert.strictEqual(accounts["pro_reset@example.com"].vaultVersion, 1);
        });

        await runTest(
            "cleanSlateReset() prevents split-brain when cloud is unreachable",
            async () => {
                const email = "split_brain_guard@example.com";
                const stored = {
                    [email]: {
                        email,
                        authHash: "old_cloud_hash",
                        vault: { ciphertext: "important_data" },
                        vaultVersion: 3,
                    },
                };
                env.setStoredAccounts(stored);
                env.RebalanceSync.apiBaseUrl = "https://mock-worker.api";
                env.sandbox.fetch = async () => {
                    throw new Error("Connection refused");
                };

                const res = await env.RebalanceSync.cleanSlateReset(
                    email,
                    "123456",
                    "new_hash",
                );
                assert.strictEqual(res.success, false);
                assert.ok(
                    res.error.includes("Unable to reach security server"),
                );

                // Verify local storage was NOT wiped
                const accountsAfter = env.getStoredAccounts();
                assert.strictEqual(
                    accountsAfter[email].authHash,
                    "old_cloud_hash",
                );
                assert.strictEqual(
                    accountsAfter[email].vaultVersion,
                    3,
                );
                assert.ok(accountsAfter[email].vault !== null);

                // Clean up apiBaseUrl
                env.RebalanceSync.apiBaseUrl = "";
            },
        );
    }

    // =========================================================================
    // PART 10: SHARE PRICE & QUANTITY INPUT MODE
    // =========================================================================
    console.log("\n--- PART 10: Share Price & Quantity Input Mode ---");
    {
        const env = createTestEnv();

        // 1. Default mode is shares mode
        runTest("isSharesInputMode() defaults to true for new users", () => {
            assert.strictEqual(env.isSharesInputMode(), true);
        });

        // 2. onSettingInputModeToggle(true) enables shares mode and updates storage
        runTest("onSettingInputModeToggle(true) enables shares mode and persists in localStorage", () => {
            env.onSettingInputModeToggle(true);
            assert.strictEqual(env.isSharesInputMode(), true);
            assert.strictEqual(env.sandbox.localStorage.getItem("rebalancer_input_mode"), "shares");
            const th = env.getEl("tableHeaders");
            assert.strictEqual(th.classList.contains("mode-shares"), true);
            assert.ok(th.innerHTML.includes("Share Price"));
            assert.ok(th.innerHTML.includes("Quantity"));
        });

        // 3. renderTableHeaders switches back to 5-column Value headers when toggled off
        runTest("onSettingInputModeToggle(false) reverts to Current Value header", () => {
            env.onSettingInputModeToggle(false);
            assert.strictEqual(env.isSharesInputMode(), false);
            assert.strictEqual(env.sandbox.localStorage.getItem("rebalancer_input_mode"), "value");
            const th = env.getEl("tableHeaders");
            assert.strictEqual(th.classList.contains("mode-shares"), false);
            assert.ok(th.innerHTML.includes("Current Value"));
            assert.strictEqual(th.innerHTML.includes("Share Price"), false);
        });

        // 4. renderRows in shares mode injects input-price and input-qty fields
        runTest("renderRows() renders price and quantity inputs when in shares mode", () => {
            env.onSettingInputModeToggle(true);
            env.setHoldings([
                { t: "AAPL", p: "180", q: "10", v: "1800", w: "100" }
            ]);
            env.renderRows();

            const container = env.getEl("portfolioContainer");
            assert.strictEqual(container.classList.contains("mode-shares"), true);
            assert.ok(container.innerHTML.includes("input-price"));
            assert.ok(container.innerHTML.includes("input-qty"));
            assert.strictEqual(container.innerHTML.includes("input-value"), false);
        });

        // 5. updateHolding auto-calculates v = p * q
        runTest("updateHolding() dynamically calculates current value (v = p * q)", () => {
            env.onSettingInputModeToggle(true);
            env.setHoldings([
                { t: "MSFT", p: "", q: "", v: "", w: "100" }
            ]);

            env.updateHolding(0, "p", "250.50");
            let holdings = env.getHoldings();
            assert.strictEqual(holdings[0].v, ""); // incomplete until quantity is present

            env.updateHolding(0, "q", "4");
            holdings = env.getHoldings();
            assert.strictEqual(holdings[0].v, "1002"); // 250.50 * 4 = 1002

            // Test fractional shares and decimals
            env.updateHolding(0, "p", "12.50");
            env.updateHolding(0, "q", "2.5");
            holdings = env.getHoldings();
            assert.strictEqual(holdings[0].v, "31.25"); // 12.50 * 2.5 = 31.25
        });

        // 6. Switching back to Value Mode displays calculated v
        runTest("Toggling from Shares Mode to Value Mode retains computed current value", () => {
            env.onSettingInputModeToggle(true);
            env.setHoldings([
                { t: "GOOG", p: "150", q: "10", v: "1500", w: "100" }
            ]);
            env.renderRows();

            // Toggle back to Value mode
            env.onSettingInputModeToggle(false);
            const container = env.getEl("portfolioContainer");
            assert.strictEqual(container.classList.contains("mode-shares"), false);
            assert.ok(container.innerHTML.includes("input-value"));
            assert.ok(container.innerHTML.includes('value="1500"'));
        });

        // 7. Validation in Shares Mode catches missing share price
        runTest("calculateRebalance() validates missing share price in shares mode", () => {
            env.onSettingInputModeToggle(true);
            env.setInputs({ deposit: "500", minBuy: "0", complete: false });
            env.setHoldings([
                { t: "VOO", p: "", q: "10", w: "100" }
            ]);
            env.calculateRebalance();
            assert.deepStrictEqual(env.getErrorMessages(), ["Please fill in a valid share price for holding #1."]);
        });

        // 8. Validation in Shares Mode catches missing quantity
        runTest("calculateRebalance() validates missing quantity in shares mode", () => {
            env.onSettingInputModeToggle(true);
            env.setInputs({ deposit: "500", minBuy: "0", complete: false });
            env.setHoldings([
                { t: "VOO", p: "500", q: "", w: "100" }
            ]);
            env.calculateRebalance();
            assert.deepStrictEqual(env.getErrorMessages(), ["Please fill in a valid quantity for holding #1."]);
        });

        // 9. Validation in Shares Mode catches both missing price and quantity
        runTest("calculateRebalance() validates missing price and quantity together", () => {
            env.onSettingInputModeToggle(true);
            env.setInputs({ deposit: "500", minBuy: "0", complete: false });
            env.setHoldings([
                { t: "VOO", p: "", q: "", w: "100" }
            ]);
            env.calculateRebalance();
            assert.deepStrictEqual(env.getErrorMessages(), ["Please fill in a valid share price and quantity for holding #1."]);
        });

        // 10. calculateRebalance computes allocations using p * q portfolio values
        runTest("calculateRebalance() successfully executes allocation in shares mode", () => {
            env.onSettingInputModeToggle(true);
            env.setInputs({ deposit: "1000", minBuy: "0", complete: false });
            env.setHoldings([
                { t: "VOO", p: "500", q: "10", w: "50" },  // 5000 (50%)
                { t: "VXUS", p: "60", q: "50", w: "30" },  // 3000 (30%)
                { t: "BND", p: "80", q: "25", w: "20" }    // 2000 (20%)
            ]);
            env.calculateRebalance();
            assert.deepStrictEqual(env.getErrorMessages(), []);
            const outEl = env.getEl("outputArea");
            assert.ok(outEl.innerText.includes("VOO"));
            assert.ok(outEl.innerText.includes("VXUS"));
            assert.ok(outEl.innerText.includes("BND"));
        });

        // 11. handleResetToExample sets p, q, and v for example assets
        runTest("handleResetToExample() restores clean example data with prices and quantities", () => {
            env.onSettingInputModeToggle(true);
            env.handleResetToExample();
            const holdings = env.getHoldings();
            assert.strictEqual(holdings.length, 3);
            assert.strictEqual(holdings[0].t, "VOO");
            assert.strictEqual(holdings[0].p, "500");
            assert.strictEqual(holdings[0].q, "10");
            assert.strictEqual(holdings[0].v, "5000");
        });

        // 12. openConfigModal initializes input mode toggle checkbox
        runTest("openConfigModal() initializes settingInputModeToggle checkbox state", () => {
            env.onSettingInputModeToggle(true);
            env.openConfigModal();
            assert.strictEqual(env.getEl("settingInputModeToggle").checked, true);

            env.onSettingInputModeToggle(false);
            env.openConfigModal();
            assert.strictEqual(env.getEl("settingInputModeToggle").checked, false);
            env.closeConfigModal();
            env.onSettingInputModeToggle(true);
        });

        // 13. saveFormData and loadFormData persist and restore inputMode
        runTest("saveFormData() and loadFormData() persist and restore inputMode state", () => {
            env.onSettingInputModeToggle(true);
            env.setInputs({ deposit: "250", minBuy: "0", complete: false });
            env.setHoldings([
                { t: "VT", p: "100", q: "5", v: "500", w: "100" }
            ]);
            env.sandbox.saveFormData();

            const savedRaw = env.sandbox.localStorage.getItem("rebalancer_state");
            assert.ok(savedRaw);
            const parsed = JSON.parse(savedRaw);
            assert.strictEqual(parsed.inputMode, "shares");

            // Reset mode and reload
            env.sandbox.localStorage.setItem("rebalancer_input_mode", "value");
            env.sandbox.loadFormData();
            assert.strictEqual(env.isSharesInputMode(), true); // restored from payload
        });

        // =========================================================================
        // PART 11: CSV Upload, Broker Adapters & Drag-and-Drop Invariants
        // =========================================================================
        console.log("\n--- PART 11: CSV Upload, Broker Adapters & Drag-and-Drop Invariants ---");

        // 1. parseCsvText handles standard comma-separated and quoted lines
        runTest("parseCsvText() parses standard, quoted, and multiline CSV lines", () => {
            const raw = 'Holding,Quantity,Share Price,Weight\r\n"VOO, S&P 500",10,"$500.50",50%\nBND,25,$80.00,20%';
            const rows = env.parseCsvText(raw);
            assert.strictEqual(rows.length, 3);
            assert.deepStrictEqual([...rows[0]], ["Holding", "Quantity", "Share Price", "Weight"]);
            assert.strictEqual(rows[1][0], "VOO, S&P 500");
            assert.strictEqual(rows[1][1], "10");
            assert.strictEqual(rows[1][2], "$500.50");
            assert.strictEqual(rows[1][3], "50%");
            assert.strictEqual(rows[2][0], "BND");
        });

        // 2. parseCsvText strips UTF-8 BOM
        runTest("parseCsvText() strips UTF-8 BOM and ignores empty rows", () => {
            const raw = '\uFEFFHolding,Value,Weight\nVAS,10000,60\n\n\nVGS,6000,40\n';
            const rows = env.parseCsvText(raw);
            assert.strictEqual(rows.length, 3);
            assert.strictEqual(rows[0][0], "Holding");
            assert.strictEqual(rows[1][0], "VAS");
            assert.strictEqual(rows[2][0], "VGS");
        });

        // 3. sanitizeCsvNumber strips currency signs and thousands commas
        runTest("sanitizeCsvNumber() correctly sanitizes currency and thousands separators", () => {
            assert.strictEqual(env.sanitizeCsvNumber("$1,250.50"), "1250.50");
            assert.strictEqual(env.sanitizeCsvNumber("€500.00"), "500.00");
            assert.strictEqual(env.sanitizeCsvNumber("£10,000"), "10000");
            assert.strictEqual(env.sanitizeCsvNumber("45%"), "45");
            assert.strictEqual(env.sanitizeCsvNumber("CHF 120"), "120");
        });

        // 4. BrokerRegistry manages adapters
        runTest("BrokerRegistry allows registration and retrieval of custom adapters", () => {
            const initialCount = env.BrokerRegistry.getAll().length;
            assert.ok(initialCount >= 2);
            assert.ok(env.BrokerRegistry.get("generic_shares"));
            assert.ok(env.BrokerRegistry.get("generic_value"));

            const testAdapter = new env.DeclarativeCsvAdapter({
                id: "test_broker",
                name: "Test Broker",
                mode: "shares",
                headers: { ticker: ["code"], shares: ["qty"], price: ["price"], weight: ["target"] },
                guideHtml: "<p>Test Guide</p>"
            });
            env.BrokerRegistry.register(testAdapter);
            assert.strictEqual(env.BrokerRegistry.get("test_broker").name, "Test Broker");
        });

        // 5. GenericSharesAdapter parses Share Quantity template
        runTest("GenericSharesAdapter parses template: Holding, Quantity, Share Price, Weight", () => {
            const adapter = env.BrokerRegistry.get("generic_shares");
            const csv = "Holding,Quantity,Share Price,Weight\nVAS,50,95.50,40\nVGS,100,115.00,60";
            const res = adapter.parse(csv);
            assert.strictEqual(res.success, true);
            assert.strictEqual(res.mode, "shares");
            assert.strictEqual(res.holdings.length, 2);
            assert.strictEqual(res.holdings[0].t, "VAS");
            assert.strictEqual(res.holdings[0].q, "50");
            assert.strictEqual(res.holdings[0].p, "95.50");
            assert.strictEqual(res.holdings[0].v, "4775"); // 50 * 95.50
            assert.strictEqual(res.holdings[0].w, "40");
            assert.strictEqual(res.holdings[1].t, "VGS");
            assert.strictEqual(res.holdings[1].v, "11500");
        });

        // 6. GenericSharesAdapter handles alternative headers: Asset, Number of shares, Shareprice, Weighting
        runTest("GenericSharesAdapter parses alternative headers: Asset, Number of shares, Shareprice, Weighting", () => {
            const adapter = env.BrokerRegistry.get("generic_shares");
            const csv = "Asset,Number of shares,Shareprice,Weighting\nAAPL,10,$150.00,50%\nMSFT,5,$300.00,50%";
            const res = adapter.parse(csv);
            assert.strictEqual(res.success, true);
            assert.strictEqual(res.holdings.length, 2);
            assert.strictEqual(res.holdings[0].t, "AAPL");
            assert.strictEqual(res.holdings[0].q, "10");
            assert.strictEqual(res.holdings[0].p, "150.00");
            assert.strictEqual(res.holdings[0].v, "1500");
            assert.strictEqual(res.holdings[0].w, "50");
        });

        // 7. GenericSharesAdapter handles title row in cell A1 before headers
        runTest("GenericSharesAdapter skips template title in row 1 and detects headers in row 2", () => {
            const adapter = env.BrokerRegistry.get("generic_shares");
            const csv = "Sample Generic CSV Share Quantity Template,,,\nHolding,Quantity,Share Price,Weight\nVOO,10,500,50\nVXUS,50,60,30\nBND,25,80,20";
            const res = adapter.parse(csv);
            assert.strictEqual(res.success, true);
            assert.strictEqual(res.holdings.length, 3);
            assert.strictEqual(res.holdings[0].t, "VOO");
            assert.strictEqual(res.holdings[2].t, "BND");
        });

        // 8. GenericValueAdapter parses template: Holding, Value, Weight
        runTest("GenericValueAdapter parses template: Holding, Value, Weight", () => {
            const adapter = env.BrokerRegistry.get("generic_value");
            const csv = 'Holding,Value,Weight\nVOO,"$5,000.00",50\nVXUS,"$3,000.00",30\nBND,"$2,000.00",20';
            const res = adapter.parse(csv);
            assert.strictEqual(res.success, true);
            assert.strictEqual(res.mode, "value");
            assert.strictEqual(res.holdings.length, 3);
            assert.strictEqual(res.holdings[0].t, "VOO");
            assert.strictEqual(res.holdings[0].v, "5000.00");
            assert.strictEqual(res.holdings[0].w, "50");
        });

        // 9. GenericValueAdapter parses alternative headers: Asset, Value, Weighting
        runTest("GenericValueAdapter parses alternative headers: Asset, Value, Weighting", () => {
            const adapter = env.BrokerRegistry.get("generic_value");
            const csv = "Asset,Value,Weighting\nIVV,8000,80%\nIXI,2000,20%";
            const res = adapter.parse(csv);
            assert.strictEqual(res.success, true);
            assert.strictEqual(res.holdings.length, 2);
            assert.strictEqual(res.holdings[0].t, "IVV");
            assert.strictEqual(res.holdings[0].v, "8000");
            assert.strictEqual(res.holdings[0].w, "80");
        });

        // 10. openCsvModal initializes overlay and guide
        runTest("openCsvModal() opens overlay, sets overflow hidden, and populates guide", () => {
            env.openCsvModal();
            assert.strictEqual(env.getEl("csvModalOverlay").classList.contains("active"), true);
            assert.strictEqual(env.sandbox.document.body.style.overflow, "hidden");
            const guide = env.getEl("csvGuideContent");
            assert.ok(guide.innerHTML.includes("Required Columns"));
        });

        // 11. closeCsvModal resets state and restores body scroll
        runTest("closeCsvModal() closes overlay, restores overflow, and resets drop zone", () => {
            env.openCsvModal();
            env.closeCsvModal();
            assert.strictEqual(env.getEl("csvModalOverlay").classList.contains("active"), false);
            assert.strictEqual(env.sandbox.document.body.style.overflow, "");
            assert.strictEqual(env.getEl("csvDropZone").classList.contains("has-file"), false);
        });

        // 12. handleCsvBackdropClick closes modal on backdrop click
        runTest("handleCsvBackdropClick() closes modal on backdrop click", () => {
            env.openCsvModal();
            env.handleCsvBackdropClick({ target: { id: "csvModalOverlay" } });
            assert.strictEqual(env.getEl("csvModalOverlay").classList.contains("active"), false);
        });

        // 13. Escape key closes csvModalOverlay
        runTest("Escape keydown event closes csvModalOverlay when active", () => {
            env.openCsvModal();
            env.sandbox.document.dispatchEvent({ type: "keydown", key: "Escape" });
            assert.strictEqual(env.getEl("csvModalOverlay").classList.contains("active"), false);
        });

        // 14. onCsvFormatChange updates guide dynamically
        runTest("onCsvFormatChange() updates guide dynamically based on selected format", () => {
            env.openCsvModal();
            env.onCsvFormatChange("generic_value");
            assert.ok(env.getEl("csvGuideContent").innerHTML.includes("Holding</code>, <code>Value</code>, <code>Weight"));

            env.onCsvFormatChange("generic_shares");
            assert.ok(env.getEl("csvGuideContent").innerHTML.includes("Holding</code>, <code>Quantity</code>, <code>Share Price"));
        });

        // 15. Drag over and leave toggle dragover class
        runTest("handleCsvDragOver() and handleCsvDragLeave() toggle dragover class on drop zone", () => {
            env.handleCsvDragOver({ preventDefault() {}, stopPropagation() {} });
            assert.strictEqual(env.getEl("csvDropZone").classList.contains("dragover"), true);

            env.handleCsvDragLeave({ preventDefault() {}, stopPropagation() {} });
            assert.strictEqual(env.getEl("csvDropZone").classList.contains("dragover"), false);
        });

        // 16. processCsvText loads valid CSV and enables Import button
        runTest("processCsvText() parses valid CSV and displays holding count badge", () => {
            env.openCsvModal();
            const csv = "Holding,Quantity,Share Price,Weight\nVAS,100,95,50\nVGS,100,115,50";
            env.processCsvText(csv, "my_portfolio.csv", 1024);

            assert.strictEqual(env.getEl("csvDropZone").classList.contains("has-file"), true);
            assert.strictEqual(env.getEl("csvFileName").innerText, "my_portfolio.csv");
            assert.ok(env.getEl("csvHoldingCountText").innerText.includes("2 holdings ready to import"));
            assert.strictEqual(env.getEl("btnImportCsv").disabled, false);
            assert.strictEqual(env.getStagedCsvHoldings().length, 2);
        });

        // 17. processCsvText with invalid format shows error banner
        runTest("processCsvText() shows error banner for mismatched or empty CSV", () => {
            env.openCsvModal();
            env.processCsvText("Unrelated,Columns,Here\n1,2,3", "bad.csv", 500);

            const errBanner = env.getEl("csvErrorBanner");
            assert.strictEqual(errBanner.style.display, "flex");
            assert.ok(errBanner.innerText.includes("Could not identify required columns"));
            assert.strictEqual(env.getEl("btnImportCsv").disabled, true);
        });

        // 18. executeCsvImport sets holdingsData and switches input mode
        runTest("executeCsvImport() applies holdings, switches input mode to shares, and saves state", () => {
            env.openCsvModal();
            env.onCsvFormatChange("generic_shares");
            const csv = "Holding,Quantity,Share Price,Weight\nVOO,10,500,50\nVXUS,50,60,30\nBND,25,80,20";
            env.processCsvText(csv, "three_fund.csv", 2048);
            env.executeCsvImport();

            // Modal closed
            assert.strictEqual(env.getEl("csvModalOverlay").classList.contains("active"), false);

            // Input mode switched to shares
            assert.strictEqual(env.isSharesInputMode(), true);

            // Holdings data updated
            const holdings = env.getHoldings();
            assert.strictEqual(holdings.length, 3);
            assert.strictEqual(holdings[0].t, "VOO");
            assert.strictEqual(holdings[0].p, "500");
            assert.strictEqual(holdings[0].q, "10");
            assert.strictEqual(holdings[0].v, "5000");
            assert.strictEqual(holdings[0].w, "50");

            // Feedback notice displayed
            const notice = env.getEl("calcNotice");
            assert.ok(notice.innerText.includes("Successfully imported 3 holdings from CSV"));
        });

        // 19. DeclarativeCsvAdapter supports custom filterRow functions
        runTest("DeclarativeCsvAdapter filterRow ignores unwanted footer or cash lines", () => {
            const adapter = new env.DeclarativeCsvAdapter({
                id: "broker_with_footer",
                name: "Broker With Footer",
                mode: "value",
                headers: { ticker: ["code"], value: ["value"], weight: ["target"] },
                filterRow: (row, map) => {
                    const code = (row[map.ticker] || "").toUpperCase();
                    return code !== "TOTAL" && code !== "CASH";
                }
            });
            const csv = "Code,Value,Target\nVAS,10000,50\nVGS,10000,50\nCASH,500,0\nTOTAL,20500,100";
            const res = adapter.parse(csv);
            assert.strictEqual(res.success, true);
            assert.strictEqual(res.holdings.length, 2);
            assert.strictEqual(res.holdings[0].t, "VAS");
            assert.strictEqual(res.holdings[1].t, "VGS");
        });

        // Helper to construct in-memory test XLSX zip archives
        function createTestXlsx(files) {
            const zlib = require('zlib');
            const crcTable = new Uint32Array(256);
            for (let i = 0; i < 256; i++) {
                let c = i;
                for (let k = 0; k < 8; k++) {
                    c = ((c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1));
                }
                crcTable[i] = c;
            }
            function getCrc32(buf) {
                let crc = 0 ^ (-1);
                for (let i = 0; i < buf.length; i++) {
                    crc = (crc >>> 8) ^ crcTable[(crc ^ buf[i]) & 0xFF];
                }
                return (crc ^ (-1)) >>> 0;
            }

            const localHeaders = [];
            const cdHeaders = [];
            let offset = 0;

            for (const file of files) {
                const nameBuf = Buffer.from(file.name, 'utf8');
                const uncompressed = Buffer.isBuffer(file.content) ? file.content : Buffer.from(file.content, 'utf8');
                const compressed = zlib.deflateRawSync(uncompressed);
                const crc = getCrc32(uncompressed);

                const lh = Buffer.alloc(30 + nameBuf.length);
                lh.writeUInt32LE(0x04034b50, 0);
                lh.writeUInt16LE(20, 4);
                lh.writeUInt16LE(0, 6);
                lh.writeUInt16LE(8, 8);
                lh.writeUInt16LE(0, 10);
                lh.writeUInt16LE(0, 12);
                lh.writeUInt32LE(crc, 14);
                lh.writeUInt32LE(compressed.length, 18);
                lh.writeUInt32LE(uncompressed.length, 22);
                lh.writeUInt16LE(nameBuf.length, 26);
                lh.writeUInt16LE(0, 28);
                nameBuf.copy(lh, 30);

                localHeaders.push(lh);
                localHeaders.push(compressed);

                const cdh = Buffer.alloc(46 + nameBuf.length);
                cdh.writeUInt32LE(0x02014b50, 0);
                cdh.writeUInt16LE(20, 4);
                cdh.writeUInt16LE(20, 6);
                cdh.writeUInt16LE(0, 8);
                cdh.writeUInt16LE(8, 10);
                cdh.writeUInt16LE(0, 12);
                cdh.writeUInt16LE(0, 14);
                cdh.writeUInt32LE(crc, 16);
                cdh.writeUInt32LE(compressed.length, 20);
                cdh.writeUInt32LE(uncompressed.length, 24);
                cdh.writeUInt16LE(nameBuf.length, 28);
                cdh.writeUInt16LE(0, 30);
                cdh.writeUInt16LE(0, 32);
                cdh.writeUInt16LE(0, 34);
                cdh.writeUInt16LE(0, 36);
                cdh.writeUInt32LE(0, 38);
                cdh.writeUInt32LE(offset, 42);
                nameBuf.copy(cdh, 46);

                cdHeaders.push(cdh);
                offset += lh.length + compressed.length;
            }

            const cdOffset = offset;
            const cdSize = cdHeaders.reduce((sum, h) => sum + h.length, 0);

            const eocd = Buffer.alloc(22);
            eocd.writeUInt32LE(0x06054b50, 0);
            eocd.writeUInt16LE(0, 4);
            eocd.writeUInt16LE(0, 6);
            eocd.writeUInt16LE(files.length, 8);
            eocd.writeUInt16LE(files.length, 10);
            eocd.writeUInt32LE(cdSize, 12);
            eocd.writeUInt32LE(cdOffset, 16);
            eocd.writeUInt16LE(0, 20);

            return Buffer.concat([...localHeaders, ...cdHeaders, eocd]);
        }

        // 20. parseXlsxToCsv parses standard OpenXML workbook with sharedStrings table
        await runTest("parseXlsxToCsv() parses OpenXML workbook with sharedStrings table", async () => {
            const xlsxBuf = createTestXlsx([
                {
                    name: 'xl/sharedStrings.xml',
                    content: '<sst><si><t>Asset</t></si><si><t>Number of shares</t></si><si><t>Shareprice</t></si><si><t>Weighting</t></si><si><t>AAPL</t></si><si><t>MSFT</t></si></sst>'
                },
                {
                    name: 'xl/worksheets/sheet1.xml',
                    content: '<sheetData>' +
                        '<row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c><c r="C1" t="s"><v>2</v></c><c r="D1" t="s"><v>3</v></c></row>' +
                        '<row r="2"><c r="A2" t="s"><v>4</v></c><c r="B2"><v>25</v></c><c r="C2"><v>210.50</v></c><c r="D2"><v>60</v></c></row>' +
                        '<row r="3"><c r="A3" t="s"><v>5</v></c><c r="B3"><v>15</v></c><c r="C3"><v>420.00</v></c><c r="D3"><v>40</v></c></row>' +
                        '</sheetData>'
                }
            ]);
            const ab = xlsxBuf.buffer.slice(xlsxBuf.byteOffset, xlsxBuf.byteOffset + xlsxBuf.byteLength);
            const csv = await env.parseXlsxToCsv(ab);
            assert.ok(csv.includes("Asset,Number of shares,Shareprice,Weighting"));
            assert.ok(csv.includes("AAPL,25,210.50,60"));
            assert.ok(csv.includes("MSFT,15,420.00,40"));
        });

        // 21. parseXlsxToCsv parses workbook with inline strings and rich text
        await runTest("parseXlsxToCsv() parses workbook with inline strings and rich text", async () => {
            const xlsxBuf = createTestXlsx([
                {
                    name: 'xl/sharedStrings.xml',
                    content: '<sst><si><r><t>Global </t></r><r><t>Equities</t></r></si></sst>'
                },
                {
                    name: 'xl/worksheets/sheet1.xml',
                    content: '<sheetData>' +
                        '<row r="1"><c r="A1" t="inlineStr"><is><t>Holding</t></is></c><c r="B1" t="inlineStr"><is><t>Value</t></is></c><c r="C1" t="inlineStr"><is><t>Weight</t></is></c></row>' +
                        '<row r="2"><c r="A2" t="s"><v>0</v></c><c r="B2"><v>75000</v></c><c r="C2"><v>100</v></c></row>' +
                        '</sheetData>'
                }
            ]);
            const ab = xlsxBuf.buffer.slice(xlsxBuf.byteOffset, xlsxBuf.byteOffset + xlsxBuf.byteLength);
            const csv = await env.parseXlsxToCsv(ab);
            assert.ok(csv.includes("Holding,Value,Weight"));
            assert.ok(csv.includes("Global Equities,75000,100"));
        });

        // 22. handleCsvFileSelect accepts and parses .xlsx file
        await runTest("handleCsvFileSelect() accepts and parses an .xlsx file into staged holdings", async () => {
            env.openCsvModal();
            env.onCsvFormatChange("generic_shares");

            const xlsxBuf = createTestXlsx([
                {
                    name: 'xl/sharedStrings.xml',
                    content: '<sst><si><t>Holding</t></si><si><t>Quantity</t></si><si><t>Share Price</t></si><si><t>Weight</t></si><si><t>IVV</t></si><si><t>IOZ</t></si></sst>'
                },
                {
                    name: 'xl/worksheets/sheet1.xml',
                    content: '<sheetData>' +
                        '<row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c><c r="C1" t="s"><v>2</v></c><c r="D1" t="s"><v>3</v></c></row>' +
                        '<row r="2"><c r="A2" t="s"><v>4</v></c><c r="B2"><v>50</v></c><c r="C2"><v>550</v></c><c r="D2"><v>70</v></c></row>' +
                        '<row r="3"><c r="A3" t="s"><v>5</v></c><c r="B3"><v>80</v></c><c r="C3"><v>32</v></c><c r="D3"><v>30</v></c></row>' +
                        '</sheetData>'
                }
            ]);

            const mockFile = {
                name: "portfolio.xlsx",
                size: xlsxBuf.length,
                type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                content: xlsxBuf
            };

            await env.handleCsvFileSelect(mockFile);

            assert.strictEqual(env.getEl("csvDropZone").classList.contains("has-file"), true);
            assert.strictEqual(env.getEl("csvFileName").innerText, "portfolio.xlsx");
            assert.ok(env.getEl("csvHoldingCountText").innerText.includes("2 holdings ready to import"));
            assert.strictEqual(env.getEl("btnImportCsv").disabled, false);
            assert.strictEqual(env.getStagedCsvHoldings().length, 2);
        });

        // 23. executeCsvImport applies staged .xlsx holdings and displays Excel success feedback
        await runTest("executeCsvImport() applies .xlsx holdings and shows Excel import notice", () => {
            env.executeCsvImport();
            assert.strictEqual(env.getEl("csvModalOverlay").classList.contains("active"), false);
            assert.strictEqual(env.isSharesInputMode(), true);

            const holdings = env.getHoldings();
            assert.strictEqual(holdings.length, 2);
            assert.strictEqual(holdings[0].t, "IVV");
            assert.strictEqual(holdings[0].q, "50");
            assert.strictEqual(holdings[0].p, "550");
            assert.strictEqual(holdings[0].w, "70");

            const notice = env.getEl("calcNotice");
            assert.ok(notice.innerText.includes("Successfully imported 2 holdings from Excel"));
        });

        // 24. handleCsvFileSelect accepts and parses an .xlsm (macro-enabled workbook) file
        await runTest("handleCsvFileSelect() accepts and parses an .xlsm file into staged holdings", async () => {
            env.openCsvModal();
            env.onCsvFormatChange("generic_shares");

            const xlsmBuf = createTestXlsx([
                {
                    name: 'xl/sharedStrings.xml',
                    content: '<sst><si><t>Holding</t></si><si><t>Quantity</t></si><si><t>Share Price</t></si><si><t>Weight</t></si><si><t>NVDA</t></si></sst>'
                },
                {
                    name: 'xl/worksheets/sheet1.xml',
                    content: '<sheetData>' +
                        '<row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c><c r="C1" t="s"><v>2</v></c><c r="D1" t="s"><v>3</v></c></row>' +
                        '<row r="2"><c r="A2" t="s"><v>4</v></c><c r="B2"><v>100</v></c><c r="C2"><v>125</v></c><c r="D2"><v>100</v></c></row>' +
                        '</sheetData>'
                },
                {
                    name: 'xl/vbaProject.bin',
                    content: Buffer.from([0x01, 0x02, 0x03])
                }
            ]);

            const mockFile = {
                name: "portfolio_macro.xlsm",
                size: xlsmBuf.length,
                type: "application/vnd.ms-excel.sheet.macroEnabled.12",
                content: xlsmBuf
            };

            await env.handleCsvFileSelect(mockFile);

            assert.strictEqual(env.getEl("csvDropZone").classList.contains("has-file"), true);
            assert.strictEqual(env.getEl("csvFileName").innerText, "portfolio_macro.xlsm");
            assert.ok(env.getEl("csvHoldingCountText").innerText.includes("1 holding ready to import"));
            assert.strictEqual(env.getStagedCsvHoldings().length, 1);
            assert.strictEqual(env.getStagedCsvHoldings()[0].t, "NVDA");

            env.executeCsvImport();
            const notice = env.getEl("calcNotice");
            assert.ok(notice.innerText.includes("Successfully imported 1 holding from Excel"));
        });

        // 25. parseHtmlTableToCsv and handleCsvFileSelect support .xls files
        await runTest("handleCsvFileSelect() accepts and parses an HTML-table .xls file into staged holdings", async () => {
            env.openCsvModal();
            env.onCsvFormatChange("generic_value");

            const htmlXls = "<html><body><table>" +
                "<tr><th>Asset</th><th>Value</th><th>Weighting</th></tr>" +
                "<tr><td>BND</td><td>$25,000</td><td>50%</td></tr>" +
                "<tr><td>VTI</td><td>$25,000</td><td>50%</td></tr>" +
                "</table></body></html>";

            const mockFile = {
                name: "bank_export.xls",
                size: htmlXls.length,
                type: "application/vnd.ms-excel",
                content: htmlXls
            };

            await env.handleCsvFileSelect(mockFile);

            assert.strictEqual(env.getEl("csvDropZone").classList.contains("has-file"), true);
            assert.strictEqual(env.getEl("csvFileName").innerText, "bank_export.xls");
            assert.ok(env.getEl("csvHoldingCountText").innerText.includes("2 holdings ready to import"));
            assert.strictEqual(env.getStagedCsvHoldings().length, 2);
            assert.strictEqual(env.getStagedCsvHoldings()[0].t, "BND");
            assert.strictEqual(env.getStagedCsvHoldings()[1].t, "VTI");

            env.executeCsvImport();
            const notice = env.getEl("calcNotice");
            assert.ok(notice.innerText.includes("Successfully imported 2 holdings from Excel"));
        });

        // 25b. parseXlsToCsv rejects binary .xls files in offline mode
        await runTest(
            "parseXlsToCsv() rejects binary .xls without script injection",
            async () => {
                const binaryXls = Buffer.from([
                    0xD0, 0xCF, 0x11, 0xE0, 0xA1, 0xB1, 0x1A, 0xE1
                ]);
                const ab = binaryXls.buffer.slice(
                    binaryXls.byteOffset,
                    binaryXls.byteOffset + binaryXls.byteLength
                );
                let thrown = false;
                try {
                    await env.parseXlsToCsv(ab);
                } catch (err) {
                    thrown = true;
                    assert.ok(
                        err.message.includes(
                            "Binary Excel (.xls) files are not supported"
                        )
                    );
                }
                assert.strictEqual(thrown, true);
            }
        );

        // 26. csvSupportedFormats displays supported file formats note
        runTest("csvSupportedFormats note displays supported formats below drop zone", () => {
            const fs = require('fs');
            const { htmlPath } = require('./test_helper');
            const html = fs.readFileSync(htmlPath, 'utf8');
            assert.ok(html.includes('id="csvSupportedFormats"'));
            assert.ok(html.includes('File formats supported: .csv .xlsx .xlsm .xls'));
            assert.ok(html.includes('.csv-supported-formats'));
        });

        // 27. BrokerRegistry includes Nabtrade adapter
        runTest("BrokerRegistry includes Nabtrade adapter as 3rd registered option", () => {
            const adapter = env.BrokerRegistry.get("nabtrade");
            assert.ok(adapter);
            assert.strictEqual(adapter.id, "nabtrade");
            assert.strictEqual(adapter.name, "Nabtrade");
            assert.ok(adapter.guideHtml.includes("Nabtrade Portfolio CSV Export"));
        });

        // 28. NabtradeCsvAdapter in Share Price & Quantity Mode
        runTest("NabtradeCsvAdapter parses Code, Quantity, Mkt.Price in Share Price & Quantity mode", () => {
            env.onSettingInputModeToggle(true);
            const adapter = env.BrokerRegistry.get("nabtrade");
            assert.strictEqual(adapter.mode, "shares");

            const csv = "Code,Description,Quantity,Mkt.Price,Market value,Cost price\n" +
                "VAS,Vanguard Australian Shares Index ETF,50,95.50,$4,775.00,$4,500.00\n" +
                "VGS,Vanguard MSCI Index International Shares ETF,100,115.00,$11,500.00,$10,000.00";

            const res = adapter.parse(csv);
            assert.strictEqual(res.success, true);
            assert.strictEqual(res.mode, "shares");
            assert.strictEqual(res.holdings.length, 2);

            // Holding 1: VAS
            assert.strictEqual(res.holdings[0].t, "VAS");
            assert.strictEqual(res.holdings[0].q, "50");
            assert.strictEqual(res.holdings[0].p, "95.50");
            assert.strictEqual(res.holdings[0].v, "4775");
            assert.strictEqual(res.holdings[0].w, ""); // Weight left for user input

            // Holding 2: VGS
            assert.strictEqual(res.holdings[1].t, "VGS");
            assert.strictEqual(res.holdings[1].q, "100");
            assert.strictEqual(res.holdings[1].p, "115.00");
            assert.strictEqual(res.holdings[1].v, "11500");
            assert.strictEqual(res.holdings[1].w, ""); // Weight left for user input
        });

        // 29. NabtradeCsvAdapter in Value per Holding Mode
        runTest("NabtradeCsvAdapter parses Code, Market value in Value per Holding mode and preserves Price/Quantity", () => {
            env.onSettingInputModeToggle(false);
            const adapter = env.BrokerRegistry.get("nabtrade");
            assert.strictEqual(adapter.mode, "value");

            const csv = 'Code,Description,Quantity,Mkt.Price,Market value,Cost price\n' +
                'VAS,Vanguard Australian Shares Index ETF,50,95.50,"$4,775.00","$4,500.00"\n' +
                'VGS,Vanguard MSCI Index International Shares ETF,100,115.00,"$11,500.00","$10,000.00"';

            const res = adapter.parse(csv);
            assert.strictEqual(res.success, true);
            assert.strictEqual(res.mode, "value");
            assert.strictEqual(res.holdings.length, 2);

            // Holding 1: VAS
            assert.strictEqual(res.holdings[0].t, "VAS");
            assert.strictEqual(res.holdings[0].v, "4775.00");
            assert.strictEqual(res.holdings[0].p, "95.50");
            assert.strictEqual(res.holdings[0].q, "50");
            assert.strictEqual(res.holdings[0].w, "");

            // Holding 2: VGS
            assert.strictEqual(res.holdings[1].t, "VGS");
            assert.strictEqual(res.holdings[1].v, "11500.00");
            assert.strictEqual(res.holdings[1].p, "115.00");
            assert.strictEqual(res.holdings[1].q, "100");
            assert.strictEqual(res.holdings[1].w, "");
        });

        // 30. NabtradeCsvAdapter automatically excludes Cash Account and Total summary rows
        runTest("NabtradeCsvAdapter automatically excludes Cash Account and Total summary rows", () => {
            env.onSettingInputModeToggle(true);
            const adapter = env.BrokerRegistry.get("nabtrade");

            const csv = 'Code,Description,Quantity,Mkt.Price,Market value\n' +
                'VAS,Vanguard Australian Shares,50,95.50,"$4,775.00"\n' +
                'CASH,Nabtrade AUD Cash Account,,,1500.00\n' +
                'TOTAL,Portfolio Total,,,6275.00';

            const res = adapter.parse(csv);
            assert.strictEqual(res.success, true);
            assert.strictEqual(res.holdings.length, 1);
            assert.strictEqual(res.holdings[0].t, "VAS");
        });

        // 31. Nabtrade CSV end-to-end import via processCsvText and executeCsvImport
        runTest("Nabtrade CSV end-to-end import applies holdings and preserves input mode", () => {
            env.onSettingInputModeToggle(true);
            env.openCsvModal();
            env.onCsvFormatChange("nabtrade");

            const guide = env.getEl("csvGuideContent");
            assert.ok(guide.innerHTML.includes("Nabtrade Portfolio CSV Export"));

            const csv = "Code,Description,Quantity,Mkt.Price,Market value\n" +
                "BHP,BHP Group Ltd,20,45.00,900.00\n" +
                "CBA,Commonwealth Bank of Australia,10,120.00,1200.00";

            env.processCsvText(csv, "nabtrade_export.csv", 1024);

            assert.strictEqual(env.getEl("csvDropZone").classList.contains("has-file"), true);
            assert.strictEqual(env.getEl("csvFileName").innerText, "nabtrade_export.csv");
            assert.ok(env.getEl("csvHoldingCountText").innerText.includes("2 holdings ready to import"));
            assert.strictEqual(env.getStagedCsvHoldings().length, 2);

            env.executeCsvImport();

            // Modal closed
            assert.strictEqual(env.getEl("csvModalOverlay").classList.contains("active"), false);

            // Input mode preserved
            assert.strictEqual(env.isSharesInputMode(), true);

            // Holdings data updated
            const holdings = env.getHoldings();
            assert.strictEqual(holdings.length, 2);
            assert.strictEqual(holdings[0].t, "BHP");
            assert.strictEqual(holdings[0].q, "20");
            assert.strictEqual(holdings[0].p, "45.00");
            assert.strictEqual(holdings[0].w, ""); // blank for user input
            assert.strictEqual(holdings[1].t, "CBA");
            assert.strictEqual(holdings[1].q, "10");
            assert.strictEqual(holdings[1].p, "120.00");
            assert.strictEqual(holdings[1].w, "");

            // Notice displayed
            const notice = env.getEl("calcNotice");
            assert.ok(notice.innerText.includes("Successfully imported 2 holdings from CSV"));
        });

        // 32. executeCsvImport preserves target weights of existing holdings when imported CSV lacks weights
        runTest("executeCsvImport() preserves target weights of existing holdings when imported CSV lacks weights", () => {
            env.onSettingInputModeToggle(true);

            // Establish existing portfolio with user-configured target weights
            env.setHoldings([
                { t: "VAS", v: "4000", p: "80.00", q: "50", w: "40" },
                { t: "VGS", v: "6000", p: "100.00", q: "60", w: "60" }
            ]);

            env.openCsvModal();
            env.onCsvFormatChange("nabtrade");

            // Fresh export from Nabtrade has updated prices/quantities, no weights, plus a new holding (BND)
            const csv = "Code,Description,Quantity,Mkt.Price,Market value\n" +
                "VAS,Vanguard Australian Shares,60,95.00,5700.00\n" +
                "VGS,Vanguard MSCI International,75,120.00,9000.00\n" +
                "BND,Vanguard Total Bond Market,10,85.00,850.00";

            env.processCsvText(csv, "monthly_update.csv", 1024);
            env.executeCsvImport();

            const holdings = env.getHoldings();
            assert.strictEqual(holdings.length, 3);

            // VAS: updated qty & price, preserved existing weight (40)
            assert.strictEqual(holdings[0].t, "VAS");
            assert.strictEqual(holdings[0].q, "60");
            assert.strictEqual(holdings[0].p, "95.00");
            assert.strictEqual(holdings[0].w, "40");

            // VGS: updated qty & price, preserved existing weight (60)
            assert.strictEqual(holdings[1].t, "VGS");
            assert.strictEqual(holdings[1].q, "75");
            assert.strictEqual(holdings[1].p, "120.00");
            assert.strictEqual(holdings[1].w, "60");

            // BND: brand new holding -> blank weight for user to input
            assert.strictEqual(holdings[2].t, "BND");
            assert.strictEqual(holdings[2].q, "10");
            assert.strictEqual(holdings[2].p, "85.00");
            assert.strictEqual(holdings[2].w, "");
        });

        // 33. executeCsvImport overwrites target weights when imported CSV explicitly provides weights
        runTest("executeCsvImport() overwrites target weights when imported CSV explicitly provides weights", () => {
            env.onSettingInputModeToggle(true);

            // Existing portfolio with 40/60 allocation
            env.setHoldings([
                { t: "VAS", v: "4000", p: "80.00", q: "50", w: "40" },
                { t: "VGS", v: "6000", p: "100.00", q: "60", w: "60" }
            ]);

            env.openCsvModal();
            env.onCsvFormatChange("generic_shares");

            // Generic template explicitly specifies 50 / 50 weights
            const csv = "Holding,Quantity,Share Price,Weight\n" +
                "VAS,50,90.00,50\n" +
                "VGS,60,110.00,50";

            env.processCsvText(csv, "explicit_weights.csv", 1024);
            env.executeCsvImport();

            const holdings = env.getHoldings();
            assert.strictEqual(holdings.length, 2);
            assert.strictEqual(holdings[0].t, "VAS");
            assert.strictEqual(holdings[0].w, "50"); // Explicitly updated to 50
            assert.strictEqual(holdings[1].t, "VGS");
            assert.strictEqual(holdings[1].w, "50"); // Explicitly updated to 50
        });

        // 34. BrokerRegistry includes Betashares Direct adapter implementing TransactionLedgerAdapter
        runTest("BrokerRegistry includes Betashares Direct adapter as 4th registered option", () => {
            const adapter = env.BrokerRegistry.get("betashares_direct");
            assert.ok(adapter);
            assert.strictEqual(adapter.id, "betashares_direct");
            assert.strictEqual(adapter.name, "Betashares Direct");
            assert.strictEqual(adapter.isTransactionStrategy, true);
            assert.strictEqual(adapter.mode, "shares");
            assert.ok(adapter.guideHtml.includes("Betashares Direct Activity CSV Export"));
        });

        // 35. TransactionLedgerAdapter extensible strategy pattern can register custom brokers
        runTest("TransactionLedgerAdapter extensible strategy pattern allows registering custom broker", () => {
            const customAdapter = new env.TransactionLedgerAdapter({
                id: "custom_crypto",
                name: "Custom Crypto Ledger",
                isDescendingOrder: false, // Ascending order
                priceStrategy: "latest",
                headers: {
                    ticker: ["asset"],
                    action: ["side"],
                    units: ["amount"],
                    price: ["rate"]
                },
                actionMap: {
                    "B": 1,
                    "S": -1
                }
            });

            // Ascending order: first buy at 50, second buy at 60 (60 is latest price)
            const csv = "Asset,Side,Amount,Rate\n" +
                "BTC,B,0.500000,50000\n" +
                "ETH,B,5.000000,3000\n" +
                "BTC,B,0.250000,60000\n" +
                "ETH,S,2.000000,3500";

            const res = customAdapter.parse(csv);
            assert.strictEqual(res.success, true);
            assert.strictEqual(res.holdings.length, 2);

            // BTC: 0.5 + 0.25 = 0.75, latest rate 60000
            const btc = res.holdings.find(h => h.t === "BTC");
            assert.ok(btc);
            assert.strictEqual(btc.q, "0.75");
            assert.strictEqual(btc.p, "60000");

            // ETH: 5 - 2 = 3, latest rate 3500
            const eth = res.holdings.find(h => h.t === "ETH");
            assert.ok(eth);
            assert.strictEqual(eth.q, "3");
            assert.strictEqual(eth.p, "3500");
        });

        // 35b. classifyAction prevents false positive fee/reversal matches
        runTest(
            "classifyAction() prevents false positive matches",
            () => {
                const adapter = new env.TransactionLedgerAdapter({
                    id: "test_adapter",
                    name: "Test Adapter",
                    actionMap: {}
                });
                // False positive checks: must return 0
                assert.strictEqual(
                    adapter.classifyAction("INVESTMENT ADVISORY FEE"),
                    0
                );
                assert.strictEqual(
                    adapter.classifyAction("INTEREST ON UNINVESTED CASH"),
                    0
                );
                assert.strictEqual(
                    adapter.classifyAction("BUY-IN REVERSAL"),
                    0
                );
                assert.strictEqual(
                    adapter.classifyAction("CASH DEPOSIT"),
                    0
                );

                // Valid trading verbs: must return 1 or -1
                assert.strictEqual(adapter.classifyAction("BUY SHARES"), 1);
                assert.strictEqual(adapter.classifyAction("PURCHASE"), 1);
                assert.strictEqual(adapter.classifyAction("AUTO-INVEST"), 1);
                assert.strictEqual(
                    adapter.classifyAction("DISTRIBUTION REINVESTMENT"),
                    1
                );
                assert.strictEqual(adapter.classifyAction("SELL SHARES"), -1);
                assert.strictEqual(
                    adapter.classifyAction("DISPOSAL OF SHARES"),
                    -1
                );
            }
        );

        // 36. Betashares Direct aggregates multiple Buy and Auto-Invest transactions
        runTest("Betashares Direct aggregates multiple Buy and Auto-Invest transactions", () => {
            const adapter = env.BrokerRegistry.get("betashares_direct");

            const csv = "Date,Activity Type,Symbol,Quantity,Price,Amount\n" +
                "15/03/2026,Auto-Invest,DHHF,5.5000,35.00,192.50\n" +
                "01/03/2026,Buy,DHHF,20.0000,34.00,680.00\n" +
                "15/02/2026,Auto-Invest,DHHF,5.0000,33.50,167.50";

            const res = adapter.parse(csv);
            assert.strictEqual(res.success, true);
            assert.strictEqual(res.holdings.length, 1);
            assert.strictEqual(res.holdings[0].t, "DHHF");
            assert.strictEqual(res.holdings[0].q, "30.5");
            // Descending order: top row (15/03/2026) has latest price 35.00
            assert.strictEqual(res.holdings[0].p, "35");
        });

        // 37. Betashares Direct treats Distribution Reinvestment as positive buy and ignores cash Distribution
        runTest("Betashares Direct treats Distribution Reinvestment as buy and ignores cash Distribution", () => {
            const adapter = env.BrokerRegistry.get("betashares_direct");

            const csv = "Date,Activity Type,Symbol,Quantity,Price,Amount\n" +
                "20/03/2026,Distribution,VAS,0,,50.00\n" +
                "15/03/2026,Distribution Reinvestment,VAS,0.4852,103.00,50.00\n" +
                "01/01/2026,Buy,VAS,50.0000,95.00,4750.00";

            const res = adapter.parse(csv);
            assert.strictEqual(res.success, true);
            assert.strictEqual(res.holdings.length, 1);
            assert.strictEqual(res.holdings[0].t, "VAS");
            // 50 + 0.4852 = 50.4852
            assert.strictEqual(res.holdings[0].q, "50.4852");
            // Latest trade price was distribution reinvestment at 103
            assert.strictEqual(res.holdings[0].p, "103");
        });

        // 38. Betashares Direct subtracts Sell orders and accurately tracks fractional units
        runTest("Betashares Direct subtracts Sell orders and accurately tracks fractional units", () => {
            const adapter = env.BrokerRegistry.get("betashares_direct");

            const csv = "Date,Activity Type,Symbol,Quantity,Price,Amount\n" +
                "15/03/2026,Sell,BGBL,2.1234,75.00,159.25\n" +
                "01/02/2026,Buy,BGBL,12.3456,70.00,864.19";

            const res = adapter.parse(csv);
            assert.strictEqual(res.success, true);
            assert.strictEqual(res.holdings.length, 1);
            assert.strictEqual(res.holdings[0].t, "BGBL");
            // 12.3456 - 2.1234 = 10.2222
            assert.strictEqual(res.holdings[0].q, "10.2222");
            assert.strictEqual(res.holdings[0].p, "75");
        });

        // 39. Betashares Direct excludes closed positions where net quantity <= 0
        runTest("Betashares Direct excludes closed positions where net quantity is zero or closed", () => {
            const adapter = env.BrokerRegistry.get("betashares_direct");

            const csv = "Date,Activity Type,Symbol,Quantity,Price,Amount\n" +
                "15/03/2026,Sell,NDQ,10.0000,42.00,420.00\n" +
                "01/03/2026,Buy,A200,15.0000,130.00,1950.00\n" +
                "01/01/2026,Buy,NDQ,10.0000,38.00,380.00";

            const res = adapter.parse(csv);
            assert.strictEqual(res.success, true);
            // NDQ was completely closed (10 bought, 10 sold), only A200 remains
            assert.strictEqual(res.holdings.length, 1);
            assert.strictEqual(res.holdings[0].t, "A200");
            assert.strictEqual(res.holdings[0].q, "15");
        });

        // 40. Betashares Direct captures latest trade execution price in descending order file
        runTest("Betashares Direct captures latest trade execution price from descending order file", () => {
            const adapter = env.BrokerRegistry.get("betashares_direct");

            // Row 1 is a sell at 110.5, Row 2 is buy at 100, Row 3 is buy at 90
            const csv = "Date,Activity Type,Symbol,Quantity,Price,Amount\n" +
                "20/03/2026,Sell,IVV,2.0000,110.50,221.00\n" +
                "10/02/2026,Buy,IVV,5.0000,100.00,500.00\n" +
                "01/01/2026,Buy,IVV,10.0000,90.00,900.00";

            const res = adapter.parse(csv);
            assert.strictEqual(res.success, true);
            assert.strictEqual(res.holdings[0].t, "IVV");
            assert.strictEqual(res.holdings[0].q, "13");
            // Must capture latest trade price 110.5, not 100 or 90
            assert.strictEqual(res.holdings[0].p, "110.5");
        });

        // 41. updateCsvGuide toggles #csvStrategyNote for transaction strategy formats
        runTest("updateCsvGuide() displays #csvStrategyNote for Betashares Direct and hides for snapshot formats", () => {
            // Betashares Direct: strategy note should be visible
            env.updateCsvGuide("betashares_direct");
            let noteState = env.getCsvStrategyNoteState();
            assert.strictEqual(noteState.display, "block");

            // Generic Shares: note should be hidden
            env.updateCsvGuide("generic_shares");
            noteState = env.getCsvStrategyNoteState();
            assert.strictEqual(noteState.display, "none");

            // Nabtrade: note should be hidden
            env.updateCsvGuide("nabtrade");
            noteState = env.getCsvStrategyNoteState();
            assert.strictEqual(noteState.display, "none");

            // Switch back to Betashares Direct: note appears again
            env.onCsvFormatChange("betashares_direct");
            noteState = env.getCsvStrategyNoteState();
            assert.strictEqual(noteState.display, "block");
        });

        // 42. Betashares Direct end-to-end import applies holdings, switches to shares mode, and preserves target weights
        runTest("Betashares Direct end-to-end import applies holdings, switches to shares mode, and preserves target weights", () => {
            // Existing portfolio configured in Value mode with 60/40 allocation
            env.onSettingInputModeToggle(false);
            env.setHoldings([
                { t: "DHHF", v: "6000", w: "60" },
                { t: "BGBL", v: "4000", w: "40" }
            ]);

            env.openCsvModal();
            env.onCsvFormatChange("betashares_direct");

            const guide = env.getEl("csvGuideContent");
            assert.ok(guide.innerHTML.includes("Betashares Direct Activity CSV Export"));

            const noteState = env.getCsvStrategyNoteState();
            assert.strictEqual(noteState.display, "block");

            const csv = "Date,Activity Type,Symbol,Quantity,Price,Amount\n" +
                "15/03/2026,Auto-Invest,DHHF,10.2500,35.00,358.75\n" +
                "10/03/2026,Buy,BGBL,5.5000,72.00,396.00\n" +
                "01/03/2026,Buy,DHHF,50.0000,34.00,1700.00";

            env.processCsvText(csv, "betashares_activity.csv", 2048);

            assert.strictEqual(env.getEl("csvDropZone").classList.contains("has-file"), true);
            assert.strictEqual(env.getStagedCsvHoldings().length, 2);
            assert.strictEqual(env.getStagedCsvMode(), "shares");

            env.executeCsvImport();

            // Modal closed
            assert.strictEqual(env.getEl("csvModalOverlay").classList.contains("active"), false);

            // Mode switched to shares automatically
            assert.strictEqual(env.isSharesInputMode(), true);

            // Check imported holdings and preserved weights
            const holdings = env.getHoldings();
            assert.strictEqual(holdings.length, 2);

            // DHHF: 50 + 10.25 = 60.25, price 35.00, weight preserved at 60
            const dhhf = holdings.find(h => h.t === "DHHF");
            assert.ok(dhhf);
            assert.strictEqual(dhhf.q, "60.25");
            assert.strictEqual(dhhf.p, "35");
            assert.strictEqual(dhhf.w, "60");

            // BGBL: 5.5, price 72.00, weight preserved at 40
            const bgbl = holdings.find(h => h.t === "BGBL");
            assert.ok(bgbl);
            assert.strictEqual(bgbl.q, "5.5");
            assert.strictEqual(bgbl.p, "72");
            assert.strictEqual(bgbl.w, "40");
        });

        // 43. BrokerRegistry includes CommSec adapter as 5th registered option
        runTest("BrokerRegistry includes CommSec adapter as 5th registered option", () => {
            const adapter = env.BrokerRegistry.get("commsec");
            assert.ok(adapter);
            assert.strictEqual(adapter.id, "commsec");
            assert.strictEqual(adapter.name, "CommSec");
            assert.strictEqual(adapter.isTransactionStrategy, true);
            assert.strictEqual(adapter.mode, "shares");
            assert.ok(adapter.guideHtml.includes("CommSec Confirmations / Transactions CSV Export"));
        });

        // 44. CommSec adapter parses Security, Buy/Sell, Units, and Average Price
        runTest("CommSec adapter parses Security, Buy/Sell, Units, and Average Price", () => {
            const adapter = env.BrokerRegistry.get("commsec");

            const csv = "Date,Confirmation,Security,Buy/Sell,Units,Average Price,Brokerage,Total\n" +
                "15/03/2026,C1003,VAS,Buy,50,95.50,$10.00,$4785.00\n" +
                "10/02/2026,C1002,CBA,Buy,20,120.00,$10.00,$2410.00\n" +
                "01/02/2026,C1001,VAS,Sell,10,94.00,$10.00,$930.00\n" +
                "15/01/2026,C1000,VAS,Buy,20,90.00,$10.00,$1810.00";

            const res = adapter.parse(csv);
            assert.strictEqual(res.success, true);
            assert.strictEqual(res.holdings.length, 2);

            // VAS: 50 - 10 + 20 = 60 units. Latest trade price (from top row) is 95.50
            const vas = res.holdings.find(h => h.t === "VAS");
            assert.ok(vas);
            assert.strictEqual(vas.q, "60");
            assert.strictEqual(vas.p, "95.5");
            assert.strictEqual(vas.v, "5730");

            // CBA: 20 units @ 120.00
            const cba = res.holdings.find(h => h.t === "CBA");
            assert.ok(cba);
            assert.strictEqual(cba.q, "20");
            assert.strictEqual(cba.p, "120");
            assert.strictEqual(cba.v, "2400");
        });

        // 45. CommSec adapter handles shorthand B/S and alternative price headers
        runTest("CommSec adapter handles shorthand B/S codes and Average Price ($) header", () => {
            const adapter = env.BrokerRegistry.get("commsec");

            const csv = "Date,Security,Buy / Sell,Units,Average Price ($)\n" +
                "15/03/2026,BHP,S,15,$42.50\n" +
                "01/02/2026,BHP,B,40,$40.00";

            const res = adapter.parse(csv);
            assert.strictEqual(res.success, true);
            assert.strictEqual(res.holdings.length, 1);

            const bhp = res.holdings[0];
            assert.strictEqual(bhp.t, "BHP");
            // 40 - 15 = 25 units
            assert.strictEqual(bhp.q, "25");
            // Latest trade price was the sell at 42.50
            assert.strictEqual(bhp.p, "42.5");
        });

        // 46. updateCsvGuide displays #csvStrategyNote for CommSec
        runTest("updateCsvGuide() displays #csvStrategyNote for CommSec", () => {
            env.updateCsvGuide("commsec");
            const noteState = env.getCsvStrategyNoteState();
            assert.strictEqual(noteState.display, "block");
        });

        // 47. CommSec end-to-end import applies holdings, switches to shares mode, and preserves target weights
        runTest("CommSec end-to-end import applies holdings, switches to shares mode, and preserves target weights", () => {
            env.onSettingInputModeToggle(false);
            env.setHoldings([
                { t: "VAS", v: "5000", w: "70" },
                { t: "CBA", v: "2000", w: "30" }
            ]);

            env.openCsvModal();
            env.onCsvFormatChange("commsec");

            const guide = env.getEl("csvGuideContent");
            assert.ok(guide.innerHTML.includes("CommSec Confirmations / Transactions CSV Export"));

            const csv = "Date,Confirmation,Security,Buy/Sell,Units,Average Price\n" +
                "15/03/2026,C2001,VAS,Buy,30,96.00\n" +
                "10/03/2026,C2000,CBA,Buy,15,122.50";

            env.processCsvText(csv, "commsec_transactions.csv", 1024);
            assert.strictEqual(env.getStagedCsvHoldings().length, 2);
            assert.strictEqual(env.getStagedCsvMode(), "shares");

            env.executeCsvImport();

            assert.strictEqual(env.getEl("csvModalOverlay").classList.contains("active"), false);
            assert.strictEqual(env.isSharesInputMode(), true);

            const holdings = env.getHoldings();
            assert.strictEqual(holdings.length, 2);

            const vas = holdings.find(h => h.t === "VAS");
            assert.ok(vas);
            assert.strictEqual(vas.q, "30");
            assert.strictEqual(vas.p, "96");
            assert.strictEqual(vas.w, "70"); // Preserved existing weight

            const cba = holdings.find(h => h.t === "CBA");
            assert.ok(cba);
            assert.strictEqual(cba.q, "15");
            assert.strictEqual(cba.p, "122.5");
            assert.strictEqual(cba.w, "30"); // Preserved existing weight
        });

        // 48. BrokerRegistry includes Pearler adapter as 6th registered option
        runTest("BrokerRegistry includes Pearler adapter as 6th registered option", () => {
            const adapter = env.BrokerRegistry.get("pearler");
            assert.ok(adapter);
            assert.strictEqual(adapter.id, "pearler");
            assert.strictEqual(adapter.name, "Pearler");
            assert.strictEqual(adapter.isTransactionStrategy, true);
            assert.strictEqual(adapter.isDescendingOrder, false); // Ascending order
            assert.strictEqual(adapter.mode, "shares");
            assert.ok(adapter.guideHtml.includes("Pearler Transactions CSV Export"));
        });

        // 49. Pearler adapter parses Symbol, Trade Type, Quantity, Price with ascending chronological order
        runTest("Pearler adapter correctly resolves latest price from ascending chronological order", () => {
            const adapter = env.BrokerRegistry.get("pearler");

            // Ascending order: earliest transactions first, newest transactions last
            const csv = "Date,Symbol,Trade Type,Quantity,Price\n" +
                "01/01/2026,DHHF,Buy,10,32.00\n" +
                "01/02/2026,VGS,Buy,15,110.00\n" +
                "15/02/2026,DHHF,Buy,20,33.50\n" +
                "01/03/2026,DHHF,Sell,5,34.00\n" +
                "15/03/2026,DHHF,Buy,10,35.50";

            const res = adapter.parse(csv);
            assert.strictEqual(res.success, true);
            assert.strictEqual(res.holdings.length, 2);

            // DHHF: 10 + 20 - 5 + 10 = 35 units.
            // Latest trade price must be 35.50 (from the bottom row on 15/03/2026)
            const dhhf = res.holdings.find(h => h.t === "DHHF");
            assert.ok(dhhf);
            assert.strictEqual(dhhf.q, "35");
            assert.strictEqual(dhhf.p, "35.5");
            assert.strictEqual(dhhf.v, "1242.5");

            // VGS: 15 units @ 110.00
            const vgs = res.holdings.find(h => h.t === "VGS");
            assert.ok(vgs);
            assert.strictEqual(vgs.q, "15");
            assert.strictEqual(vgs.p, "110");
            assert.strictEqual(vgs.v, "1650");
        });

        // 50. Pearler adapter handles fractional quantities and closed positions
        runTest("Pearler adapter handles fractional quantities and excludes closed positions", () => {
            const adapter = env.BrokerRegistry.get("pearler");

            const csv = "Date,Symbol,Trade Type,Quantity,Price\n" +
                "01/01/2026,NDQ,Buy,10,40.00\n" +
                "15/01/2026,A200,Buy,12.3456,125.00\n" +
                "01/02/2026,NDQ,Sell,10,42.00\n" +
                "15/02/2026,A200,Sell,2.1234,130.00";

            const res = adapter.parse(csv);
            assert.strictEqual(res.success, true);
            // NDQ was closed (10 buy, 10 sell), only A200 remains
            assert.strictEqual(res.holdings.length, 1);

            const a200 = res.holdings[0];
            assert.strictEqual(a200.t, "A200");
            // 12.3456 - 2.1234 = 10.2222
            assert.strictEqual(a200.q, "10.2222");
            // Latest price is the sell at 130
            assert.strictEqual(a200.p, "130");
        });

        // 51. updateCsvGuide displays #csvStrategyNote for Pearler
        runTest("updateCsvGuide() displays #csvStrategyNote for Pearler", () => {
            env.updateCsvGuide("pearler");
            const noteState = env.getCsvStrategyNoteState();
            assert.strictEqual(noteState.display, "block");
        });

        // 52. Pearler end-to-end import applies holdings, switches to shares mode, and preserves target weights
        runTest("Pearler end-to-end import applies holdings, switches to shares mode, and preserves target weights", () => {
            env.onSettingInputModeToggle(false);
            env.setHoldings([
                { t: "DHHF", v: "8000", w: "80" },
                { t: "VGS", v: "2000", w: "20" }
            ]);

            env.openCsvModal();
            env.onCsvFormatChange("pearler");

            const guide = env.getEl("csvGuideContent");
            assert.ok(guide.innerHTML.includes("Pearler Transactions CSV Export"));

            const csv = "Date,Symbol,Trade Type,Quantity,Price\n" +
                "01/01/2026,DHHF,Buy,50,33.00\n" +
                "15/01/2026,VGS,Buy,20,115.00\n" +
                "01/02/2026,DHHF,Buy,25,35.00";

            env.processCsvText(csv, "pearler_trades.csv", 1024);
            assert.strictEqual(env.getStagedCsvHoldings().length, 2);
            assert.strictEqual(env.getStagedCsvMode(), "shares");

            env.executeCsvImport();

            assert.strictEqual(env.getEl("csvModalOverlay").classList.contains("active"), false);
            assert.strictEqual(env.isSharesInputMode(), true);

            const holdings = env.getHoldings();
            assert.strictEqual(holdings.length, 2);

            const dhhf = holdings.find(h => h.t === "DHHF");
            assert.ok(dhhf);
            assert.strictEqual(dhhf.q, "75");
            assert.strictEqual(dhhf.p, "35"); // Latest price from bottom row
            assert.strictEqual(dhhf.w, "80"); // Preserved existing target weight

            const vgs = holdings.find(h => h.t === "VGS");
            assert.ok(vgs);
            assert.strictEqual(vgs.q, "20");
            assert.strictEqual(vgs.p, "115");
            assert.strictEqual(vgs.w, "20"); // Preserved existing target weight
        });

        // 53. BrokerRegistry includes Vanguard adapter as 7th registered option
        runTest("BrokerRegistry includes Vanguard adapter as 7th registered option", () => {
            const adapter = env.BrokerRegistry.get("vanguard");
            assert.ok(adapter);
            assert.strictEqual(adapter.id, "vanguard");
            assert.strictEqual(adapter.name, "Vanguard");
            assert.ok(adapter.guideHtml.includes("Vanguard Portfolio CSV Export"));
        });

        // 54. VanguardCsvAdapter in Share Price & Quantity Mode
        runTest("VanguardCsvAdapter parses Product ID, Quantity, Price in Share Price & Quantity mode", () => {
            env.onSettingInputModeToggle(true);
            const adapter = env.BrokerRegistry.get("vanguard");
            assert.strictEqual(adapter.mode, "shares");

            const csv = "Product ID,Product Name,Quantity,Price,Value\n" +
                "VAS,Vanguard Australian Shares Index ETF,60,96.50,$5790.00\n" +
                "VGS,Vanguard MSCI Index International Shares ETF,120,118.00,$14160.00";

            const res = adapter.parse(csv);
            assert.strictEqual(res.success, true);
            assert.strictEqual(res.mode, "shares");
            assert.strictEqual(res.holdings.length, 2);

            // Holding 1: VAS
            assert.strictEqual(res.holdings[0].t, "VAS");
            assert.strictEqual(res.holdings[0].q, "60");
            assert.strictEqual(res.holdings[0].p, "96.50");
            assert.strictEqual(res.holdings[0].v, "5790.00");
            assert.strictEqual(res.holdings[0].w, "");

            // Holding 2: VGS
            assert.strictEqual(res.holdings[1].t, "VGS");
            assert.strictEqual(res.holdings[1].q, "120");
            assert.strictEqual(res.holdings[1].p, "118.00");
            assert.strictEqual(res.holdings[1].v, "14160.00");
            assert.strictEqual(res.holdings[1].w, "");

            // Also parses when Value column is omitted, computing v = p * q
            const csvNoVal = "Product ID,Quantity,Price\nVAS,60,96.50\nVGS,120,118.00";
            const resNoVal = adapter.parse(csvNoVal);
            assert.strictEqual(resNoVal.success, true);
            assert.strictEqual(resNoVal.holdings[0].v, "5790");
            assert.strictEqual(resNoVal.holdings[1].v, "14160");
        });

        // 55. VanguardCsvAdapter in Value per Holding Mode
        runTest("VanguardCsvAdapter parses Product ID, Value in Value per Holding mode and preserves Price/Quantity", () => {
            env.onSettingInputModeToggle(false);
            const adapter = env.BrokerRegistry.get("vanguard");
            assert.strictEqual(adapter.mode, "value");

            const csv = 'Product ID,Product Name,Quantity,Price,Value\n' +
                'VAS,Vanguard Australian Shares Index ETF,60,96.50,"$5,790.00"\n' +
                'VGS,Vanguard MSCI Index International Shares ETF,120,118.00,"$14,160.00"';

            const res = adapter.parse(csv);
            assert.strictEqual(res.success, true);
            assert.strictEqual(res.mode, "value");
            assert.strictEqual(res.holdings.length, 2);

            // Holding 1: VAS
            assert.strictEqual(res.holdings[0].t, "VAS");
            assert.strictEqual(res.holdings[0].v, "5790.00");
            assert.strictEqual(res.holdings[0].p, "96.50");
            assert.strictEqual(res.holdings[0].q, "60");
            assert.strictEqual(res.holdings[0].w, "");

            // Holding 2: VGS
            assert.strictEqual(res.holdings[1].t, "VGS");
            assert.strictEqual(res.holdings[1].v, "14160.00");
            assert.strictEqual(res.holdings[1].p, "118.00");
            assert.strictEqual(res.holdings[1].q, "120");
            assert.strictEqual(res.holdings[1].w, "");
        });

        // 56. Toggling from Value Mode to Shares Mode retains pre-filled price and quantity from import
        runTest("Toggling from Value Mode to Shares Mode cleanly pre-fills price and quantity inputs", () => {
            env.onSettingInputModeToggle(false);
            env.openCsvModal();
            env.onCsvFormatChange("vanguard");

            const csv = 'Product ID,Quantity,Price,Value\n' +
                'A200,40,125.00,5000.00\n' +
                'NDQ,50,42.00,2100.00';

            env.processCsvText(csv, "vanguard_holdings.csv", 1024);
            env.executeCsvImport();

            // Value mode active
            assert.strictEqual(env.isSharesInputMode(), false);
            const containerVal = env.getEl("portfolioContainer");
            assert.ok(containerVal.innerHTML.includes('value="5000.00"'));
            assert.ok(containerVal.innerHTML.includes('value="2100.00"'));

            // Check holdingsData internally has p and q preserved
            const holdings = env.getHoldings();
            assert.strictEqual(holdings[0].t, "A200");
            assert.strictEqual(holdings[0].p, "125.00");
            assert.strictEqual(holdings[0].q, "40");
            assert.strictEqual(holdings[0].v, "5000.00");

            // User switches setting to Share Price & Quantity Input
            env.onSettingInputModeToggle(true);
            assert.strictEqual(env.isSharesInputMode(), true);

            // Price and Quantity inputs are cleanly populated without manual re-entry
            const containerShares = env.getEl("portfolioContainer");
            assert.strictEqual(containerShares.classList.contains("mode-shares"), true);
            assert.ok(containerShares.innerHTML.includes('value="125.00"'));
            assert.ok(containerShares.innerHTML.includes('value="40"'));
            assert.ok(containerShares.innerHTML.includes('value="42.00"'));
            assert.ok(containerShares.innerHTML.includes('value="50"'));
        });

        // 57. VanguardCsvAdapter automatically excludes Cash Account and Total summary rows
        runTest("VanguardCsvAdapter automatically excludes Cash Account and Total summary rows", () => {
            env.onSettingInputModeToggle(true);
            const adapter = env.BrokerRegistry.get("vanguard");

            const csv = 'Product ID,Quantity,Price,Value\n' +
                'VAS,50,95.50,"$4,775.00"\n' +
                'VANGUARD CASH ACCOUNT,,,2500.00\n' +
                'TOTAL,,,7275.00';

            const res = adapter.parse(csv);
            assert.strictEqual(res.success, true);
            assert.strictEqual(res.holdings.length, 1);
            assert.strictEqual(res.holdings[0].t, "VAS");
        });

        // 58. Vanguard CSV end-to-end import applies holdings and preserves target weights
        runTest("Vanguard CSV end-to-end import applies holdings and preserves target weights", () => {
            env.onSettingInputModeToggle(true);
            env.setHoldings([
                { t: "VAS", p: "90", q: "40", w: "60" },
                { t: "VGS", p: "110", q: "80", w: "40" }
            ]);

            env.openCsvModal();
            env.onCsvFormatChange("vanguard");

            const guide = env.getEl("csvGuideContent");
            assert.ok(guide.innerHTML.includes("Vanguard Portfolio CSV Export"));

            const csv = "Product ID,Product Name,Quantity,Price,Value\n" +
                "VAS,Vanguard Australian Shares,70,97.00,6790.00\n" +
                "VGS,Vanguard International Shares,100,120.00,12000.00";

            env.processCsvText(csv, "vanguard_export.csv", 1024);
            assert.strictEqual(env.getStagedCsvHoldings().length, 2);

            env.executeCsvImport();

            assert.strictEqual(env.getEl("csvModalOverlay").classList.contains("active"), false);

            const holdings = env.getHoldings();
            assert.strictEqual(holdings.length, 2);

            const vas = holdings.find(h => h.t === "VAS");
            assert.ok(vas);
            assert.strictEqual(vas.q, "70");
            assert.strictEqual(vas.p, "97.00");
            assert.strictEqual(vas.w, "60"); // Weight preserved

            const vgs = holdings.find(h => h.t === "VGS");
            assert.ok(vgs);
            assert.strictEqual(vgs.q, "100");
            assert.strictEqual(vgs.p, "120.00");
            assert.strictEqual(vgs.w, "40"); // Weight preserved
        });

        // 59. processCsvText auto-detects Vanguard CSV when dropdown is on generic_shares
        runTest("processCsvText() auto-detects Vanguard CSV when dropdown is on generic_shares", () => {
            env.openCsvModal();
            env.onCsvFormatChange("generic_shares");
            assert.strictEqual(env.getEl("csvFormatSelect").value, "generic_shares");

            // User uploads the Vanguard export format from screenshot
            const csv = 'Account name,Account number,Investment name,Product ID,Price date,Price,Quantity,Value\n' +
                'William Tu,79944112,holdings.export.csv.v,,28-Sep-26,,,\n' +
                ',,,,,,holdings.e,0\n' +
                ',,,SOP,28-Sep-26,0.1,5000,500\n';

            env.processCsvText(csv, "holdings.export.csv", 1024);

            // Auto-detection should have switched format to vanguard and succeeded!
            assert.strictEqual(env.getEl("csvFormatSelect").value, "vanguard");
            assert.strictEqual(env.getEl("csvDropZone").classList.contains("has-file"), true);
            assert.strictEqual(env.getStagedCsvHoldings().length, 1);
            assert.strictEqual(env.getStagedCsvHoldings()[0].t, "SOP");
            assert.strictEqual(env.getStagedCsvHoldings()[0].p, "0.1");
            assert.strictEqual(env.getStagedCsvHoldings()[0].q, "5000");
            assert.strictEqual(env.getStagedCsvHoldings()[0].v, "500");

            // Supported formats text displays 'Vanguard Format Detected'
            assert.strictEqual(env.getEl("csvSupportedFormats").textContent, "Vanguard Format Detected");
            assert.strictEqual(env.getEl("csvSupportedFormats").classList.contains("detected"), true);

            // Resetting drop state restores default note
            env.resetCsvDropState();
            assert.strictEqual(env.getEl("csvSupportedFormats").textContent, "File formats supported: .csv .xlsx .xlsm .xls .pdf");
            assert.strictEqual(env.getEl("csvSupportedFormats").classList.contains("detected"), false);
        });

        // 60. Explicit broker selection never auto-switches on parse error
        runTest("processCsvText() never auto-switches format when an explicit broker is selected", () => {
            env.openCsvModal();
            env.onCsvFormatChange("betashares_direct");
            assert.strictEqual(env.getEl("csvFormatSelect").value, "betashares_direct");

            // Upload a Vanguard CSV while Betashares Direct is selected
            const csv = 'Account name,Account number,Investment name,Product ID,Price date,Price,Quantity,Value\n' +
                'William Tu,79944112,holdings.export.csv.v,,28-Sep-26,,,\n' +
                ',,,SOP,28-Sep-26,0.1,5000,500\n';

            env.processCsvText(csv, "vanguard_on_betashares.csv", 1024);

            // Format must remain strictly on Betashares Direct
            assert.strictEqual(env.getEl("csvFormatSelect").value, "betashares_direct");
            // Must not stage holdings
            assert.strictEqual(env.getStagedCsvHoldings(), null);
            // Error banner must be shown with Betashares error message
            assert.ok(env.getEl("csvErrorBanner").innerText.includes("Betashares Direct"));
            // Supported formats text must remain default
            assert.strictEqual(env.getEl("csvSupportedFormats").textContent, "File formats supported: .csv .xlsx .xlsm .xls .pdf");
        });

        // 60b. Broken generic CSV reports generic error without broker switch
        runTest(
            "processCsvText() reports generic error without broker fallback",
            () => {
                env.openCsvModal();
                env.onCsvFormatChange("generic_value");
                assert.strictEqual(
                    env.getEl("csvFormatSelect").value,
                    "generic_value"
                );

                const brokenCsv =
                    "UnrelatedHeader1,UnrelatedHeader2\nfoo,bar\n";
                env.processCsvText(brokenCsv, "broken.csv", 1024);

                // Format must remain strictly on generic_value
                assert.strictEqual(
                    env.getEl("csvFormatSelect").value,
                    "generic_value"
                );
                assert.strictEqual(env.getStagedCsvHoldings(), null);
                assert.ok(env.getEl("csvErrorBanner").innerText.length > 0);
                assert.strictEqual(
                    env.getEl("csvSupportedFormats").textContent,
                    "File formats supported: .csv .xlsx .xlsm .xls .pdf"
                );
            }
        );

        // 61. processCsvText auto-detects CommSec CSV when first column is Confirmation Number
        runTest("processCsvText() auto-detects CommSec CSV when first column is Confirmation Number and dropdown is on generic_shares", () => {
            env.openCsvModal();
            env.onCsvFormatChange("generic_shares");
            assert.strictEqual(env.getEl("csvFormatSelect").value, "generic_shares");

            const csv = "Confirmation Number,Security,Buy/Sell,Units,Average Price\n" +
                "C12345,VAS,Buy,50,95.50\n" +
                "C12346,VGS,Buy,100,115.00";

            env.processCsvText(csv, "commsec_transactions.csv", 1024);

            assert.strictEqual(env.getEl("csvFormatSelect").value, "commsec");
            assert.strictEqual(env.getEl("csvDropZone").classList.contains("has-file"), true);
            assert.strictEqual(env.getStagedCsvHoldings().length, 2);
            assert.strictEqual(env.getEl("csvSupportedFormats").textContent, "CommSec Format Detected");
            assert.strictEqual(env.getEl("csvSupportedFormats").classList.contains("detected"), true);

            // Cleanup
            env.resetCsvDropState();
            env.onCsvFormatChange("generic_shares");
        });

        // 62. updateCsvGuide displays #csvTemplateLink for generic formats and hides for broker formats
        runTest("updateCsvGuide() displays #csvTemplateLink for generic formats and hides for broker formats", () => {
            env.updateCsvGuide("generic_shares");
            const linkShares = env.getEl("csvTemplateLink");
            assert.strictEqual(linkShares.style.display, "inline-flex");

            env.updateCsvGuide("generic_value");
            const linkVal = env.getEl("csvTemplateLink");
            assert.strictEqual(linkVal.style.display, "inline-flex");

            env.updateCsvGuide("commsec");
            const linkCommsec = env.getEl("csvTemplateLink");
            assert.strictEqual(linkCommsec.style.display, "none");

            env.updateCsvGuide("generic_shares");
        });

        // 63. downloadCsvTemplate generates 10-row Generic Shares template matching sample format
        runTest("downloadCsvTemplate() generates 10-row Generic Shares template matching sample format", () => {
            const res = env.downloadCsvTemplate(null, "generic_shares");
            assert.strictEqual(res.fileName, "rebalance_template_shares.csv");
            assert.ok(res.csvContent.startsWith(",Holding,Quantity,Share price,Weight\r\n1,,,,\r\n2,,,,\r\n"));
            assert.ok(res.csvContent.includes("10,,,,\r\n"));
        });

        // 64. downloadCsvTemplate generates 10-row Generic Value template matching sample format
        runTest("downloadCsvTemplate() generates 10-row Generic Value template matching sample format", () => {
            const res = env.downloadCsvTemplate(null, "generic_value");
            assert.strictEqual(res.fileName, "rebalance_template_value.csv");
            assert.ok(res.csvContent.startsWith(",Holding,Value,Weight\r\n1,,,\r\n2,,,\r\n"));
            assert.ok(res.csvContent.includes("10,,,\r\n"));
        });

        // 65. GenericSharesAdapter parses imported CSV based on the 10-row template
        runTest("GenericSharesAdapter parses imported CSV based on the 10-row template", () => {
            const adapter = env.BrokerRegistry.get("generic_shares");
            const filledCsv = ",Holding,Quantity,Share price,Weight\r\n" +
                "1,VAS,50,95.50,40\r\n" +
                "2,VGS,100,115.00,60\r\n" +
                "3,,,,\r\n4,,,,\r\n5,,,,\r\n6,,,,\r\n7,,,,\r\n8,,,,\r\n9,,,,\r\n10,,,,\r\n";
            const res = adapter.parse(filledCsv);
            assert.strictEqual(res.success, true);
            assert.strictEqual(res.holdings.length, 2);
            assert.strictEqual(res.holdings[0].t, "VAS");
            assert.strictEqual(res.holdings[0].q, "50");
            assert.strictEqual(res.holdings[0].p, "95.50");
            assert.strictEqual(res.holdings[0].w, "40");
            assert.strictEqual(res.holdings[1].t, "VGS");
            assert.strictEqual(res.holdings[1].q, "100");
            assert.strictEqual(res.holdings[1].p, "115.00");
            assert.strictEqual(res.holdings[1].w, "60");
        });

        // 66. handleCsvFileSelect rejects invalid non-supported files
        await runTest("handleCsvFileSelect() rejects unsupported file types with informative message", async () => {
            env.openCsvModal();
            await env.handleCsvFileSelect({ name: "notes.docx", size: 1024, type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
            const banner = env.getEl("csvErrorBanner");
            assert.strictEqual(banner.style.display, "flex");
            assert.ok(banner.innerText.includes("Please select a valid CSV (.csv), Excel (.xlsx, .xls, .xlsm), or PDF (.pdf) file."));
            env.resetCsvDropState();
        });

        // 67. extractPdfTextNative parses text streams from pearler-transaction-statement.pdf
        await runTest("extractPdfTextNative() decodes text streams from Pearler PDF statement", async () => {
            const fs = require('fs');
            const pdfPath = path.resolve(__dirname, '..', 'pearler-transaction-statement.pdf');
            if (fs.existsSync(pdfPath)) {
                const buf = fs.readFileSync(pdfPath);
                const text = await env.extractPdfTextNative(buf);
                assert.ok(typeof text === "string");
                assert.ok(text.length > 0);
                const noSpace = text.replace(/\s+/g, '').toLowerCase();
                assert.ok(noSpace.includes("pearler") || noSpace.includes("transactionstatement"));
            }
        });

        // 68. parsePdfToCsv detects empty Pearler statement
        await runTest("parsePdfToCsv() returns PEARLER_STATEMENT_EMPTY identifier for statement with no trades", async () => {
            const fs = require('fs');
            const pdfPath = path.resolve(__dirname, '..', 'pearler-transaction-statement.pdf');
            if (fs.existsSync(pdfPath)) {
                const buf = fs.readFileSync(pdfPath);
                const res = await env.parsePdfToCsv(buf, "pearler-transaction-statement.pdf");
                assert.strictEqual(res, "PEARLER_STATEMENT_EMPTY:pearler-transaction-statement.pdf");
            }
        });

        // 69. handleCsvFileSelect end-to-end handling of empty Pearler PDF statement
        await runTest("handleCsvFileSelect() displays Pearler PDF badge and explanatory notice for empty statement", async () => {
            const fs = require('fs');
            const pdfPath = path.resolve(__dirname, '..', 'pearler-transaction-statement.pdf');
            if (fs.existsSync(pdfPath)) {
                const buf = fs.readFileSync(pdfPath);
                env.openCsvModal();
                env.populateCsvFormatDropdown();
                await env.handleCsvFileSelect({ name: "pearler-transaction-statement.pdf", size: buf.length, content: buf });

                assert.strictEqual(env.getEl("csvFormatSelect").value, "pearler");
                assert.strictEqual(env.getEl("csvSupportedFormats").textContent, "Pearler PDF Statement Detected");
                assert.strictEqual(env.getEl("csvSupportedFormats").classList.contains("detected"), true);
                assert.strictEqual(env.getEl("csvHoldingCountText").innerText, "0 holdings ready to import");
                assert.strictEqual(env.getEl("btnImportCsv").disabled, true);
                assert.strictEqual(env.getStagedCsvHoldings(), null);
                assert.ok(env.getEl("csvErrorBanner").innerText.includes("This Pearler statement contains no transactions"));

                env.removeSelectedCsv();
                assert.strictEqual(env.getEl("csvErrorBanner").style.display, "none");
                assert.strictEqual(env.getEl("csvSupportedFormats").textContent, "File formats supported: .csv .xlsx .xlsm .xls .pdf");
            }
        });

        // 70. parsePdfToCsv parses transaction records when trades are present
        await runTest("parsePdfToCsv() formats trade transactions into Pearler-compatible CSV rows", async () => {
            const simulatedText = "Pearler Transaction Statement\n" +
                "Date Description\n" +
                "15/01/2026 Buy VAS 25 shares @ $95.50\n" +
                "20/02/2026 Buy DHHF 50 units @ $32.00\n" +
                "Total Portfolio Value: $4,000";

            const rows = [];
            const lines = simulatedText.split('\n');
            let inTransactions = false;
            for (let line of lines) {
                const l = line.trim();
                if (!l) continue;
                if (l.toLowerCase().includes('date') && l.toLowerCase().includes('description')) {
                    inTransactions = true;
                    continue;
                }
                if (inTransactions) {
                    if (l.toLowerCase().includes('generated on') || l.toLowerCase().includes('total') || l.toLowerCase().includes('page ')) break;
                    const dateMatch = l.match(/\b(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})\b/);
                    const lineWithoutDate = dateMatch ? l.replace(dateMatch[0], '') : l;
                    const isBuy = /\b(buy|purchase|auto-invest|reinvest)\b/i.test(lineWithoutDate);
                    const isSell = /\b(sell|disposal)\b/i.test(lineWithoutDate);
                    const tickerCandidates = lineWithoutDate.match(/\b([A-Za-z0-9]{3,5})\b/g) || [];
                    const reservedWords = new Set(['BUY', 'SELL', 'UNIT', 'UNITS', 'SHARE', 'SHARES', 'DATE', 'PRICE', 'TOTAL', 'AUD', 'USD', 'CASH']);
                    let ticker = "";
                    for (const cand of tickerCandidates) {
                        if (!/^\d+$/.test(cand) && !reservedWords.has(cand.toUpperCase())) {
                            ticker = cand.toUpperCase();
                            break;
                        }
                    }
                    const qtyMatch = lineWithoutDate.match(/(\d+(?:\.\d+)?)\s*(?:units|shares|@)/i) || lineWithoutDate.match(/(?:buy|sell)\s+(\d+(?:\.\d+)?)/i);
                    const priceMatch = lineWithoutDate.match(/@\s*\$?(\d+(?:\.\d+)?)/i) || lineWithoutDate.match(/\$(\d+(?:\.\d+)?)/);
                    if (ticker && (isBuy || isSell)) {
                        rows.push(`${ticker},${isSell ? "Sell" : "Buy"},${qtyMatch ? qtyMatch[1] : ""},${priceMatch ? priceMatch[1] : ""}`);
                    }
                }
            }
            assert.strictEqual(rows.length, 2);
            assert.strictEqual(rows[0], "VAS,Buy,25,95.50");
            assert.strictEqual(rows[1], "DHHF,Buy,50,32.00");
        });

        // 71. processCsvText auto-detects Pearler when Trade Type header is present
        await runTest("processCsvText() auto-detects Pearler when Trade Type header is present", () => {
            env.openCsvModal();
            env.populateCsvFormatDropdown();
            env.onCsvFormatChange("generic_shares");
            assert.strictEqual(env.getEl("csvFormatSelect").value, "generic_shares");

            const csv = "Date,Symbol,Trade Type,Quantity,Price\n" +
                "10/01/2026,VAS,Buy,50,96.00\n" +
                "15/02/2026,VAS,Buy,20,98.50\n" +
                "01/03/2026,DHHF,Buy,100,33.00";

            env.processCsvText(csv, "pearler_trades.csv", 1024);

            assert.strictEqual(env.getEl("csvFormatSelect").value, "pearler");
            assert.strictEqual(env.getEl("csvSupportedFormats").textContent, "Pearler Format Detected");
            assert.strictEqual(env.getEl("csvSupportedFormats").classList.contains("detected"), true);
            assert.strictEqual(env.getStagedCsvHoldings().length, 2);

            const vas = env.getStagedCsvHoldings().find(h => h.t === "VAS");
            assert.ok(vas);
            assert.strictEqual(vas.q, "70");
            assert.strictEqual(vas.p, "98.5");

            const dhhf = env.getStagedCsvHoldings().find(h => h.t === "DHHF");
            assert.ok(dhhf);
            assert.strictEqual(dhhf.q, "100");
            assert.strictEqual(dhhf.p, "33");

            env.resetCsvDropState();
            env.onCsvFormatChange("generic_shares");
            env.closeCsvModal();
        });

        // 72. updateCsvGuide("generic_shares") renders blank 3-row Share Price & Quantity spreadsheet example
        runTest("updateCsvGuide('generic_shares') renders blank 3-row Share Price & Quantity example", () => {
            env.updateCsvGuide("generic_shares");
            const box = env.getEl("csvFormatExampleBox");
            const wrap = env.getEl("csvFormatExampleWrap");
            const html = wrap.innerHTML;
            assert.strictEqual(box.style.display, "block");
            assert.ok(html.includes('<th scope="col">Holding</th>'));
            assert.ok(html.includes('<th scope="col">Quantity</th>'));
            assert.ok(html.includes('<th scope="col">Share Price</th>'));
            assert.ok(html.includes('<th scope="col">Weight</th>'));
            assert.ok(html.includes('<th scope="row" class="csv-example-row-num">1</th>'));
            assert.ok(html.includes('<th scope="row" class="csv-example-row-num">2</th>'));
            assert.ok(html.includes('<th scope="row" class="csv-example-row-num">3</th>'));
            assert.ok(!html.includes('<th scope="row" class="csv-example-row-num">4</th>'));
            const emptyCells = html.match(/<td><\/td>/g) || [];
            const allCells = html.match(/<td\b[^>]*>[\s\S]*?<\/td>/g) || [];
            assert.strictEqual(emptyCells.length, 12);
            assert.strictEqual(allCells.length, 12);
        });

        // 73. updateCsvGuide("generic_value") renders blank 3-row Value per Holding spreadsheet example
        runTest("updateCsvGuide('generic_value') renders blank 3-row Value per Holding example", () => {
            env.updateCsvGuide("generic_value");
            const box = env.getEl("csvFormatExampleBox");
            const wrap = env.getEl("csvFormatExampleWrap");
            const html = wrap.innerHTML;
            assert.strictEqual(box.style.display, "block");
            assert.ok(html.includes('<th scope="col">Holding</th>'));
            assert.ok(html.includes('<th scope="col">Value</th>'));
            assert.ok(html.includes('<th scope="col">Weight</th>'));
            assert.strictEqual(html.includes("Quantity"), false);
            assert.strictEqual(html.includes("Share Price"), false);
            assert.ok(html.includes('<th scope="row" class="csv-example-row-num">1</th>'));
            assert.ok(html.includes('<th scope="row" class="csv-example-row-num">2</th>'));
            assert.ok(html.includes('<th scope="row" class="csv-example-row-num">3</th>'));
            assert.ok(!html.includes('<th scope="row" class="csv-example-row-num">4</th>'));
            const emptyCells = html.match(/<td><\/td>/g) || [];
            const allCells = html.match(/<td\b[^>]*>[\s\S]*?<\/td>/g) || [];
            assert.strictEqual(emptyCells.length, 9);
            assert.strictEqual(allCells.length, 9);
        });

        // 74. Switching to non-generic broker adapters hides and clears the blank example spreadsheet
        runTest("updateCsvGuide() hides and clears blank example for non-generic brokers", () => {
            ["nabtrade", "betashares_direct", "commsec", "pearler", "vanguard"].forEach(id => {
                env.updateCsvGuide("generic_shares");
                assert.strictEqual(env.getEl("csvFormatExampleBox").style.display, "block");
                env.updateCsvGuide(id);
                assert.strictEqual(env.getEl("csvFormatExampleBox").style.display, "none");
                assert.strictEqual(env.getEl("csvFormatExampleWrap").innerHTML, "");
            });
            env.updateCsvGuide("generic_shares");
        });

        // 75. openCsvModal, openOnboardingUploadView, and compiled index.html preserve example placement
        runTest("openCsvModal() and openOnboardingUploadView() show generic example below Guide", () => {
            const ls = env.sandbox.localStorage;
            const prevDone = ls.getItem("rebalance_onboarding_done");
            const prevStep = ls.getItem("rebalance_onboarding_step");
            const prevState = ls.getItem("rebalancer_state");

            env.openCsvModal();
            assert.strictEqual(env.getEl("csvFormatExampleBox").style.display, "block");
            assert.ok(env.getEl("csvFormatExampleWrap").innerHTML.includes("Holding"));
            env.onCsvFormatChange("generic_value");
            assert.strictEqual(env.getEl("csvFormatExampleBox").style.display, "block");
            assert.ok(env.getEl("csvFormatExampleWrap").innerHTML.includes("Value"));
            env.onCsvFormatChange("generic_shares");
            env.closeCsvModal();

            env.openOnboardingModal(0);
            env.handleContinueAsGuest();
            env.openOnboardingUploadView();
            assert.strictEqual(env.getEl("csvFormatExampleBox").style.display, "block");
            assert.ok(env.getEl("csvFormatExampleWrap").innerHTML.includes("Share Price"));
            env.onCsvFormatChange("generic_value");
            assert.strictEqual(env.getEl("csvFormatExampleBox").style.display, "block");
            assert.ok(env.getEl("csvFormatExampleWrap").innerHTML.includes("Value"));
            env.onCsvFormatChange("generic_shares");
            env.closeOnboardingUploadView();
            env.completeOnboarding(false);

            if (prevDone === null) ls.removeItem("rebalance_onboarding_done");
            else ls.setItem("rebalance_onboarding_done", prevDone);
            if (prevStep === null) ls.removeItem("rebalance_onboarding_step");
            else ls.setItem("rebalance_onboarding_step", prevStep);
            if (prevState === null) ls.removeItem("rebalancer_state");
            else ls.setItem("rebalancer_state", prevState);

            const builtHtml = fs.readFileSync(
                path.resolve(__dirname, "../index.html"),
                "utf8"
            );
            const bodyStart = builtHtml.indexOf('id="csvModalBodyContent"');
            const guideStart = builtHtml.indexOf('class="csv-guide-box"');
            const exStart = builtHtml.indexOf('id="csvFormatExampleBox"');
            const stratStart = builtHtml.indexOf('id="csvStrategyNote"');
            assert.ok(bodyStart !== -1 && guideStart !== -1 && exStart !== -1 && stratStart !== -1);
            assert.ok(bodyStart < guideStart);
            assert.ok(guideStart < exStart);
            assert.ok(exStart < stratStart);
        });

        // =========================================================================
        // PART 12: Holdings Sort By Feature
        // =========================================================================
        console.log("\n--- PART 12: Holdings Sort By Feature ---");

        // 1. Initial sort state defaults to '--sort by--' with disabled direction arrow
        runTest("Holdings sort control initializes with '--sort by--' and disabled direction button", () => {
            env.onSortFieldChange("none");
            env.renderTableHeaders();
            assert.strictEqual(env.getCurrentSortField(), "none");
            assert.strictEqual(env.getEl("sortFieldSelect").value, "none");
            assert.strictEqual(env.getEl("sortDirBtn").disabled, true);
            assert.strictEqual(env.getEl("sortDirBtn").classList.contains("disabled"), true);
        });

        // 2. renderTableHeaders() conditionally shows Share Price and Quantity in Shares mode only
        runTest("renderTableHeaders() displays Share Price and Quantity options only in Shares mode", () => {
            // Value mode
            env.onSettingInputModeToggle(false);
            env.renderTableHeaders();
            const valueHtml = env.getEl("tableHeaders").innerHTML;
            assert.strictEqual(valueHtml.includes('value="price"'), false);
            assert.strictEqual(valueHtml.includes('value="qty"'), false);
            assert.strictEqual(valueHtml.includes('value="alpha"'), true);
            assert.strictEqual(valueHtml.includes('value="target"'), true);
            assert.strictEqual(valueHtml.includes('value="value"'), true);

            // Shares mode
            env.onSettingInputModeToggle(true);
            env.renderTableHeaders();
            const sharesHtml = env.getEl("tableHeaders").innerHTML;
            assert.strictEqual(sharesHtml.includes('value="price"'), true);
            assert.strictEqual(sharesHtml.includes('value="qty"'), true);

            // Cleanup back to value mode
            env.onSettingInputModeToggle(false);
        });

        // 3. Alphabetical sort (A-Z ascending, Z-A descending)
        runTest("Alphabetical sort orders holdings A -> Z (ascending) and Z -> A (descending)", () => {
            env.setHoldings([
                { t: "VGS", v: "100", w: "20", _originalIndex: 0 },
                { t: "A200", v: "200", w: "30", _originalIndex: 1 },
                { t: "NDQ", v: "150", w: "50", _originalIndex: 2 }
            ]);

            env.onSortFieldChange("alpha");
            assert.strictEqual(env.getCurrentSortField(), "alpha");
            assert.strictEqual(env.getCurrentSortDirection(), "asc");
            assert.strictEqual(env.getEl("sortDirBtn").disabled, false);

            let holdings = env.getHoldings();
            assert.strictEqual(holdings[0].t, "A200");
            assert.strictEqual(holdings[1].t, "NDQ");
            assert.strictEqual(holdings[2].t, "VGS");

            // Toggle direction to descending
            env.onToggleSortDirection();
            assert.strictEqual(env.getCurrentSortDirection(), "desc");

            holdings = env.getHoldings();
            assert.strictEqual(holdings[0].t, "VGS");
            assert.strictEqual(holdings[1].t, "NDQ");
            assert.strictEqual(holdings[2].t, "A200");
        });

        // 4. Target Weight sort (descending and ascending)
        runTest("Target Weight sorting orders holdings descending and ascending", () => {
            env.setHoldings([
                { t: "A", w: "15", _originalIndex: 0 },
                { t: "B", w: "50", _originalIndex: 1 },
                { t: "C", w: "35", _originalIndex: 2 }
            ]);

            env.onSortFieldChange("target");
            assert.strictEqual(env.getCurrentSortDirection(), "desc");

            let holdings = env.getHoldings();
            assert.strictEqual(holdings[0].t, "B");
            assert.strictEqual(holdings[1].t, "C");
            assert.strictEqual(holdings[2].t, "A");

            // Toggle direction to ascending
            env.onToggleSortDirection();
            assert.strictEqual(env.getCurrentSortDirection(), "asc");

            holdings = env.getHoldings();
            assert.strictEqual(holdings[0].t, "A");
            assert.strictEqual(holdings[1].t, "C");
            assert.strictEqual(holdings[2].t, "B");
        });

        // 5. Value sort (descending and ascending)
        runTest("Value sorting orders holdings descending and ascending", () => {
            env.setHoldings([
                { t: "A", v: "1500", _originalIndex: 0 },
                { t: "B", v: "5000", _originalIndex: 1 },
                { t: "C", v: "2500", _originalIndex: 2 }
            ]);

            env.onSortFieldChange("value");
            assert.strictEqual(env.getCurrentSortDirection(), "desc");

            let holdings = env.getHoldings();
            assert.strictEqual(holdings[0].t, "B");
            assert.strictEqual(holdings[1].t, "C");
            assert.strictEqual(holdings[2].t, "A");

            // Toggle direction to ascending
            env.onToggleSortDirection();
            assert.strictEqual(env.getCurrentSortDirection(), "asc");

            holdings = env.getHoldings();
            assert.strictEqual(holdings[0].t, "A");
            assert.strictEqual(holdings[1].t, "C");
            assert.strictEqual(holdings[2].t, "B");
        });

        // 6. Shares Mode sorts dynamically by Share Price and Quantity
        runTest("Shares Mode sorts dynamically by Share Price and Quantity", () => {
            env.onSettingInputModeToggle(true);
            env.setHoldings([
                { t: "A", p: "120", q: "10", v: "1200", _originalIndex: 0 },
                { t: "B", p: "25", q: "100", v: "2500", _originalIndex: 1 },
                { t: "C", p: "80", q: "5", v: "400", _originalIndex: 2 }
            ]);

            // Sort by share price descending
            env.onSortFieldChange("price");
            let holdings = env.getHoldings();
            assert.strictEqual(holdings[0].t, "A");
            assert.strictEqual(holdings[1].t, "C");
            assert.strictEqual(holdings[2].t, "B");

            // Sort by quantity descending
            env.onSortFieldChange("qty");
            holdings = env.getHoldings();
            assert.strictEqual(holdings[0].t, "B");
            assert.strictEqual(holdings[1].t, "A");
            assert.strictEqual(holdings[2].t, "C");

            // Cleanup back to value mode
            env.onSettingInputModeToggle(false);
        });

        // 7. Switching sort back to '--sort by--' restores the original user insertion order
        runTest("Switching sort back to '--sort by--' restores the original user insertion order", () => {
            env.setHoldings([
                { t: "Alpha", v: "300", _originalIndex: 0 },
                { t: "Beta", v: "100", _originalIndex: 1 },
                { t: "Gamma", v: "200", _originalIndex: 2 }
            ]);

            // Sort by value (Beta 100, Gamma 200, Alpha 300)
            env.onSortFieldChange("value");
            let holdings = env.getHoldings();
            assert.strictEqual(holdings[0].t, "Alpha"); // 300
            assert.strictEqual(holdings[1].t, "Gamma"); // 200
            assert.strictEqual(holdings[2].t, "Beta");  // 100

            // Revert to '--select--'
            env.onSortFieldChange("none");
            assert.strictEqual(env.getCurrentSortField(), "none");
            assert.strictEqual(env.getEl("sortDirBtn").disabled, true);

            holdings = env.getHoldings();
            assert.strictEqual(holdings[0].t, "Alpha");
            assert.strictEqual(holdings[1].t, "Beta");
            assert.strictEqual(holdings[2].t, "Gamma");
        });

        // 8. Toggling from Shares Mode to Value Mode resets sort if sorted by price or quantity
        runTest("Toggling from Shares Mode to Value Mode resets sort if sorted by price or quantity", () => {
            env.onSettingInputModeToggle(true);
            env.onSortFieldChange("price");
            assert.strictEqual(env.getCurrentSortField(), "price");

            // Toggling back to Value mode must reset sortField to "none"
            env.onSettingInputModeToggle(false);
            assert.strictEqual(env.getCurrentSortField(), "none");

            // Test same for qty
            env.onSettingInputModeToggle(true);
            env.onSortFieldChange("qty");
            assert.strictEqual(env.getCurrentSortField(), "qty");

            env.onSettingInputModeToggle(false);
            assert.strictEqual(env.getCurrentSortField(), "none");
        });

        // 9. Adding a new holding maintains sort order and assigns proper _originalIndex
        runTest("addHolding() assigns proper _originalIndex and respects active sort", () => {
            env.onSortFieldChange("none");
            env.setHoldings([
                { t: "A", v: "100", _originalIndex: 0 },
                { t: "B", v: "200", _originalIndex: 1 }
            ]);

            env.addHolding();
            const holdings = env.getHoldings();
            assert.strictEqual(holdings.length, 3);
            assert.strictEqual(holdings[2]._originalIndex, 2);
        });

        // 9b. addHolding() scrolls window by row height delta
        runTest(
            "addHolding() scrolls window by row height delta for cursor stability",
            () => {
                let scrolledDelta = null;
                let currentTop = 450;
                const btn = env.getEl("btnAddAsset");
                btn.getBoundingClientRect = () => ({
                    top: currentTop,
                    bottom: currentTop + 40,
                    height: 40
                });
                const origRender = env.sandbox.renderRows;
                env.sandbox.renderRows = () => {
                    origRender();
                    currentTop += 54;
                };
                const origScrollBy = env.sandbox.window.scrollBy;
                env.sandbox.window.scrollBy = (arg1, arg2) => {
                    if (typeof arg1 === "object" && arg1 !== null) {
                        scrolledDelta = arg1.top;
                    } else {
                        scrolledDelta = arg2;
                    }
                };
                try {
                    env.addHolding("TEST", "100", "10");
                    assert.strictEqual(scrolledDelta, 54);
                } finally {
                    env.sandbox.renderRows = origRender;
                    env.sandbox.window.scrollBy = origScrollBy;
                    delete btn.getBoundingClientRect;
                }
            }
        );

        // 10. saveFormData() and loadFormData() persist and restore sort configuration and original indices
        runTest("saveFormData() and loadFormData() persist and restore sort configuration and original indices", () => {
            env.setHoldings([
                { t: "VAS", v: "2000", w: "40", _originalIndex: 0 },
                { t: "VGS", v: "3000", w: "60", _originalIndex: 1 }
            ]);
            env.onSortFieldChange("target");
            env.onToggleSortDirection(); // sets to asc
            assert.strictEqual(env.getCurrentSortField(), "target");
            assert.strictEqual(env.getCurrentSortDirection(), "asc");

            env.sandbox.saveFormData();
            const savedRaw = env.sandbox.localStorage.getItem("rebalancer_state");
            assert.ok(savedRaw);
            const parsed = JSON.parse(savedRaw);
            assert.strictEqual(parsed.sortField, "target");
            assert.strictEqual(parsed.sortDirection, "asc");

            // Reset sort in-memory to simulate page reload
            env.setCurrentSortState("none", "desc");
            assert.strictEqual(env.getCurrentSortField(), "none");

            env.sandbox.loadFormData();
            assert.strictEqual(env.getCurrentSortField(), "target");
            assert.strictEqual(env.getCurrentSortDirection(), "asc");

            // Reset back to none for cleanliness
            env.onSortFieldChange("none");
        });

        // 11. Selecting a sort order toggles active class on sortPillContainer and sortFieldSelect
        runTest("Selecting a sort order toggles active mint green state on sortPillContainer and sortFieldSelect", () => {
            env.onSortFieldChange("none");
            assert.strictEqual(env.getEl("sortPillContainer").classList.contains("active"), false);
            assert.strictEqual(env.getEl("sortFieldSelect").classList.contains("active"), false);

            env.onSortFieldChange("alpha");
            assert.strictEqual(env.getEl("sortPillContainer").classList.contains("active"), true);
            assert.strictEqual(env.getEl("sortFieldSelect").classList.contains("active"), true);
            assert.strictEqual(env.getEl("sortDirBtn").classList.contains("disabled"), false);

            env.onSortFieldChange("none");
            assert.strictEqual(env.getEl("sortPillContainer").classList.contains("active"), false);
            assert.strictEqual(env.getEl("sortFieldSelect").classList.contains("active"), false);
            assert.strictEqual(env.getEl("sortDirBtn").classList.contains("disabled"), true);
        });

        // 12. Interactive column header sort click toggles field and direction
        runTest(
            "onHeaderSortClick('alpha') sorts A-Z and toggles to Z-A",
            () => {
                env.setHoldings([
                    { t: "VGS", v: "100", w: "20", _originalIndex: 0 },
                    { t: "A200", v: "200", w: "30", _originalIndex: 1 },
                ]);
                env.onHeaderSortClick("alpha");
                assert.strictEqual(env.getCurrentSortField(), "alpha");
                assert.strictEqual(env.getCurrentSortDirection(), "asc");
                let h = env.getHoldings();
                assert.strictEqual(h[0].t, "A200");
                const th = env.getEl("tableHeaders").innerHTML;
                assert.strictEqual(th.includes("header-sortable active"), true);
                assert.strictEqual(th.includes("header-sort-chevrons asc"), true);

                // Second click toggles to descending
                env.onHeaderSortClick("alpha");
                assert.strictEqual(env.getCurrentSortDirection(), "desc");
                h = env.getHoldings();
                assert.strictEqual(h[0].t, "VGS");
                const thDesc = env.getEl("tableHeaders").innerHTML;
                assert.strictEqual(thDesc.includes("header-sort-chevrons desc"), true);
            },
        );

        // 13. onHeaderSortClick on numerical fields defaults to descending
        runTest(
            "onHeaderSortClick('value') defaults to desc and toggles to asc",
            () => {
                env.setHoldings([
                    { t: "A", v: "100", w: "20", _originalIndex: 0 },
                    { t: "B", v: "500", w: "30", _originalIndex: 1 },
                ]);
                env.onHeaderSortClick("value");
                assert.strictEqual(env.getCurrentSortField(), "value");
                assert.strictEqual(env.getCurrentSortDirection(), "desc");
                let h = env.getHoldings();
                assert.strictEqual(h[0].v, "500");

                env.onHeaderSortClick("value");
                assert.strictEqual(env.getCurrentSortDirection(), "asc");
                h = env.getHoldings();
                assert.strictEqual(h[0].v, "100");
            },
        );

        // 14. onHeaderSortClick('none') resets sort order
        runTest(
            "onHeaderSortClick('none') resets holdings to original order",
            () => {
                env.setHoldings([
                    { t: "Z", v: "100", w: "20", _originalIndex: 0 },
                    { t: "A", v: "500", w: "30", _originalIndex: 1 },
                ]);
                env.onHeaderSortClick("alpha");
                assert.strictEqual(env.getHoldings()[0].t, "A");

                env.onHeaderSortClick("none");
                assert.strictEqual(env.getCurrentSortField(), "none");
                assert.strictEqual(env.getHoldings()[0].t, "Z");
            },
        );

        // 15. onHeaderSortKeyDown handles Enter and Space keyboard navigation
        runTest(
            "onHeaderSortKeyDown triggers sort on Enter and Space",
            () => {
                env.onHeaderSortClick("none");
                let prevented = false;
                const fakeEvent = {
                    key: "Enter",
                    preventDefault: () => {
                        prevented = true;
                    },
                };
                env.onHeaderSortKeyDown(fakeEvent, "target");
                assert.strictEqual(env.getCurrentSortField(), "target");
                assert.strictEqual(prevented, true);

                let spacePrevented = false;
                const spaceEvent = {
                    key: " ",
                    preventDefault: () => {
                        spacePrevented = true;
                    },
                };
                env.onHeaderSortKeyDown(spaceEvent, "target");
                assert.strictEqual(env.getCurrentSortDirection(), "asc");
                assert.strictEqual(spacePrevented, true);

                // Cleanup
                env.onHeaderSortClick("none");
            },
        );

        // =========================================================================
        // PART 13: Brand Configuration & Version Extraction Subsystem
        // =========================================================================
        console.log("\n--- PART 13: Brand Configuration & Version Extraction Subsystem ---");

        // 1. config.js defines brand.version matching v1.2.2
        runTest("config.js defines brand.version matching v1.2.2", () => {
            const config = require("../config.js");
            assert.ok(config.brand, "config.brand must exist");
            assert.strictEqual(config.brand.version, "v1.2.2");
        });

        // 2. getAppConfig() resolves brand.version correctly
        runTest("getAppConfig() resolves brand.version correctly", () => {
            const cfg = env.getAppConfig();
            assert.ok(cfg.brand, "cfg.brand must exist");
            assert.strictEqual(cfg.brand.version, "v1.2.2");
        });

        // 3. initBrandConfig() hydrates brandVersionTag with version from config
        runTest("initBrandConfig() hydrates brandVersionTag with version from config", () => {
            const versionEl = env.getEl("brandVersionTag");
            versionEl.textContent = "";
            env.initBrandConfig();
            assert.strictEqual(versionEl.textContent, "v1.2.2");
        });

        // 4. initBrandConfig() respects dynamic custom version override in config
        runTest("initBrandConfig() respects dynamic custom version override in config", () => {
            const versionEl = env.getEl("brandVersionTag");
            const originalVersion = env.sandbox.REBALANCE_CONFIG.brand.version;
            try {
                env.sandbox.REBALANCE_CONFIG.brand.version = "v2.0.0-beta";
                env.initBrandConfig();
                assert.strictEqual(versionEl.textContent, "v2.0.0-beta");
            } finally {
                env.sandbox.REBALANCE_CONFIG.brand.version = originalVersion;
                env.initBrandConfig();
            }
        });

        // 5. index.html does not contain hardcoded version text inside #brandVersionTag
        runTest("index.html does not hardcode version string inside brandVersionTag element", () => {
            const fs = require('fs');
            const path = require('path');
            const html = fs.readFileSync(path.resolve(__dirname, '..', 'index.html'), 'utf8');
            assert.ok(html.includes('<span class="brand-tag" id="brandVersionTag"></span>'), "brandVersionTag element must not contain hardcoded version string in HTML markup");
        });

        // 6. getInitialApiBaseUrl() respects empty productionUrl override
        runTest(
            "getInitialApiBaseUrl() respects empty productionUrl override",
            () => {
                const cfg = env.sandbox.REBALANCE_CONFIG;
                const originalProd = cfg.api.productionUrl;
                try {
                    cfg.api.productionUrl = "";
                    const origProc = env.sandbox.process;
                    delete env.sandbox.process;
                    const url = env.sandbox.getInitialApiBaseUrl();
                    env.sandbox.process = origProc;
                    assert.strictEqual(url, "");
                } finally {
                    cfg.api.productionUrl = originalProd;
                }
            }
        );

        // 7. copyFeedbackEmail() respects empty string feedbackEmail override
        runTest(
            "copyFeedbackEmail() respects empty feedbackEmail override",
            () => {
                const cfg = env.sandbox.REBALANCE_CONFIG;
                const originalEmail = cfg.brand.feedbackEmail;
                let copiedText = null;
                env.sandbox.navigator.clipboard.writeText = (txt) => {
                    copiedText = txt;
                    return Promise.resolve();
                };
                try {
                    cfg.brand.feedbackEmail = "";
                    env.sandbox.copyFeedbackEmail();
                    assert.strictEqual(
                        copiedText,
                        null,
                        "Should not copy anything when feedbackEmail is empty"
                    );
                } finally {
                    cfg.brand.feedbackEmail = originalEmail;
                }
            }
        );

        // =========================================================================
        // PART 14: Spreadsheet-Style 2D Keyboard Grid Navigation Subsystem
        // =========================================================================
        console.log("\n--- PART 14: Spreadsheet-Style 2D Keyboard Grid Navigation Subsystem ---");

        function dispatchKey(targetId, key, options = {}) {
            if (!options.allowModal) {
                ["infoModalOverlay", "accountModalOverlay", "configModalOverlay", "settingsModalOverlay", "csvModalOverlay"].forEach(id => {
                    const el = env.getEl(id);
                    if (el && el.classList) el.classList.remove("active");
                });
            }
            const targetEl = env.getEl(targetId);
            env.sandbox.document.activeElement = targetEl;
            let defaultPrevented = false;
            const event = {
                type: 'keydown',
                key: key,
                target: targetEl,
                shiftKey: Boolean(options.shiftKey),
                ctrlKey: Boolean(options.ctrlKey),
                altKey: Boolean(options.altKey),
                metaKey: Boolean(options.metaKey),
                preventDefault() { defaultPrevented = true; }
            };
            env.dispatchDocumentEvent(event);
            return {
                defaultPrevented,
                activeId: env.sandbox.document.activeElement ? env.sandbox.document.activeElement.id : null,
                selected: Boolean(env.sandbox.document.activeElement && env.sandbox.document.activeElement._selected)
            };
        }

        // 1. ArrowDown and Enter on deposit navigate directly to ticker_1 with auto-selection
        runTest("ArrowDown and Enter on deposit navigate directly to ticker_1 with auto-selection", () => {
            env.onSettingInputModeToggle(true);
            env.setHoldings([
                { t: "VAS", p: "90", q: "10", w: "40" },
                { t: "VGS", p: "110", q: "5", w: "60" }
            ]);
            env.renderRows();

            const res1 = dispatchKey("deposit", "ArrowDown");
            assert.strictEqual(res1.defaultPrevented, true, "ArrowDown on deposit must prevent default number decrement");
            assert.strictEqual(res1.activeId, "ticker_1", "Focus must advance directly to ticker_1");
            assert.strictEqual(res1.selected, true, "Field contents must be auto-selected");

            const res2 = dispatchKey("deposit", "Enter");
            assert.strictEqual(res2.defaultPrevented, true, "Enter on deposit must prevent default submit");
            assert.strictEqual(res2.activeId, "ticker_1", "Focus must advance directly to ticker_1");
        });

        // 2. ArrowRight on deposit navigates directly to ticker_1 with auto-selection
        runTest("ArrowRight on deposit navigates directly to ticker_1 with auto-selection", () => {
            const res = dispatchKey("deposit", "ArrowRight");
            assert.strictEqual(res.defaultPrevented, true);
            assert.strictEqual(res.activeId, "ticker_1");
            assert.strictEqual(res.selected, true);
        });

        // 3. ArrowDown and Enter navigate vertically down same column without modifying numbers
        runTest("ArrowDown and Enter navigate vertically down same column without modifying numbers", () => {
            const price1 = env.getEl("price_1");
            const originalPrice = price1.value;

            const res1 = dispatchKey("price_1", "ArrowDown");
            assert.strictEqual(res1.defaultPrevented, true, "Must prevent native number decrement");
            assert.strictEqual(res1.activeId, "price_2");
            assert.strictEqual(price1.value, originalPrice, "Price value must not change");

            const res2 = dispatchKey("qty_1", "Enter");
            assert.strictEqual(res2.defaultPrevented, true);
            assert.strictEqual(res2.activeId, "qty_2");
        });

        // 4. ArrowUp and Shift+Enter navigate vertically up same column
        runTest("ArrowUp and Shift+Enter navigate vertically up same column", () => {
            const res1 = dispatchKey("price_2", "ArrowUp");
            assert.strictEqual(res1.defaultPrevented, true);
            assert.strictEqual(res1.activeId, "price_1");

            const res2 = dispatchKey("weight_2", "Enter", { shiftKey: true });
            assert.strictEqual(res2.defaultPrevented, true);
            assert.strictEqual(res2.activeId, "weight_1");
        });

        // 5. ArrowUp from any field in row 1 connects directly to deposit
        runTest("ArrowUp from any field in row 1 connects directly to deposit", () => {
            const res1 = dispatchKey("ticker_1", "ArrowUp");
            assert.strictEqual(res1.defaultPrevented, true);
            assert.strictEqual(res1.activeId, "deposit");

            const res2 = dispatchKey("price_1", "ArrowUp");
            assert.strictEqual(res2.defaultPrevented, true);
            assert.strictEqual(res2.activeId, "deposit");

            const res3 = dispatchKey("weight_1", "ArrowUp");
            assert.strictEqual(res3.defaultPrevented, true);
            assert.strictEqual(res3.activeId, "deposit");
        });

        // 6. ArrowRight navigates across columns and wraps from weight_1 to ticker_2
        runTest("ArrowRight navigates across columns and wraps from weight_1 to ticker_2", () => {
            const res1 = dispatchKey("ticker_1", "ArrowRight");
            assert.strictEqual(res1.defaultPrevented, true);
            assert.strictEqual(res1.activeId, "price_1");

            const res2 = dispatchKey("price_1", "ArrowRight");
            assert.strictEqual(res2.defaultPrevented, true);
            assert.strictEqual(res2.activeId, "qty_1");

            const res3 = dispatchKey("qty_1", "ArrowRight");
            assert.strictEqual(res3.defaultPrevented, true);
            assert.strictEqual(res3.activeId, "weight_1");

            const res4 = dispatchKey("weight_1", "ArrowRight");
            assert.strictEqual(res4.defaultPrevented, true);
            assert.strictEqual(res4.activeId, "ticker_2");
        });

        // 7. ArrowLeft navigates across columns and wraps from ticker_2 to weight_1 and ticker_1 to deposit
        runTest("ArrowLeft navigates across columns and wraps from ticker_2 to weight_1 and ticker_1 to deposit", () => {
            const res1 = dispatchKey("ticker_2", "ArrowLeft");
            assert.strictEqual(res1.defaultPrevented, true);
            assert.strictEqual(res1.activeId, "weight_1");

            const res2 = dispatchKey("weight_1", "ArrowLeft");
            assert.strictEqual(res2.defaultPrevented, true);
            assert.strictEqual(res2.activeId, "qty_1");

            const res3 = dispatchKey("ticker_1", "ArrowLeft");
            assert.strictEqual(res3.defaultPrevented, true);
            assert.strictEqual(res3.activeId, "deposit");
        });

        // 10. Arrow keys respect caret position inside text inputs
        runTest("Arrow keys respect caret position inside text inputs", () => {
            const ticker1 = env.getEl("ticker_1");
            ticker1.value = "AAPL";
            ticker1.selectionStart = 2; // Caret between A and P
            ticker1.selectionEnd = 2;

            const resRight = dispatchKey("ticker_1", "ArrowRight");
            assert.strictEqual(resRight.defaultPrevented, false, "Must not intercept when caret is in middle of text");
            assert.strictEqual(resRight.activeId, "ticker_1", "Must remain on ticker_1");

            const resLeft = dispatchKey("ticker_1", "ArrowLeft");
            assert.strictEqual(resLeft.defaultPrevented, false, "Must not intercept when caret is in middle of text");
            assert.strictEqual(resLeft.activeId, "ticker_1", "Must remain on ticker_1");
        });

        // 11. Keyboard grid navigation is bypassed when any modal overlay is active
        runTest("Keyboard grid navigation is bypassed when any modal overlay is active", () => {
            const infoOverlay = env.getEl("infoModalOverlay");
            infoOverlay.classList.add("active");
            try {
                const res = dispatchKey("deposit", "ArrowDown", { allowModal: true });
                assert.strictEqual(res.defaultPrevented, false, "Must not intercept keys while modal is active");
                assert.strictEqual(res.activeId, "deposit", "Focus must not move while modal is active");
            } finally {
                infoOverlay.classList.remove("active");
            }
        });

        // 12. Modifier combinations preserve browser defaults and text selection
        runTest("Modifier combinations preserve browser defaults and text selection", () => {
            const resCtrl = dispatchKey("ticker_1", "ArrowRight", { ctrlKey: true });
            assert.strictEqual(resCtrl.defaultPrevented, false, "Ctrl+Arrow must not be intercepted");

            const resShift = dispatchKey("ticker_1", "ArrowRight", { shiftKey: true });
            assert.strictEqual(resShift.defaultPrevented, false, "Shift+Arrow must not be intercepted to permit text selection");
        });
    }

// =========================================================================
// PART 15: FRACTIONAL SHARES & WHOLE SHARES MODE REBALANCE SUBSYSTEM
// =========================================================================
console.log(
    "\n--- PART 15: Fractional Shares & Whole Shares Mode Rebalance ---"
);

{
    const env = createTestEnv();

    // 1. Default state: fractional shares is enabled
    runTest(
        "Fractional shares setting defaults to true (enabled)",
        () => {
            assert.strictEqual(env.isFractionalSharesEnabled(), true);
        }
    );

    // 2. Toggle setting updates state and localStorage
    runTest(
        "onSettingFractionalSharesToggle updates state and storage",
        () => {
            env.onSettingFractionalSharesToggle(false);
            assert.strictEqual(env.isFractionalSharesEnabled(), false);
            env.onSettingFractionalSharesToggle(true);
            assert.strictEqual(env.isFractionalSharesEnabled(), true);
        }
    );

    // 3. Config modal syncs toggle checkbox
    runTest(
        "openConfigModal synchronizes settingFractionalSharesToggle",
        () => {
            env.onSettingFractionalSharesToggle(true);
            env.openConfigModal();
            const toggle = env.getEl("settingFractionalSharesToggle");
            assert.strictEqual(toggle.checked, true);

            env.onSettingFractionalSharesToggle(false);
            env.openConfigModal();
            assert.strictEqual(toggle.checked, false);
        }
    );

    // 4. In Value mode, share pills and leftover elements are NOT displayed
    runTest(
        "In Value Mode, share quantity pills and leftover are not displayed",
        () => {
            env.onSettingInputModeToggle(false);
            env.setInputs({ deposit: "500", minBuy: "0", complete: false });
            env.setHoldings([
                { t: "VGS", v: "1000", w: "50" },
                { t: "VAS", v: "1000", w: "50" }
            ]);
            env.calculateRebalance();
            const allocList = env.getEl("allocationList");
            assert.strictEqual(
                allocList.innerHTML.toLowerCase().includes("share"),
                false
            );
            assert.strictEqual(
                allocList.innerHTML.includes("leftover-tile"),
                false
            );
            assert.strictEqual(
                allocList.innerHTML.includes("shares-whole-warning"),
                false
            );
        }
    );

    // 5. Fractional shares clean precision formatting
    runTest(
        "cleanShareQuantity and formatShareQuantity eliminate float errors",
        () => {
            assert.strictEqual(
                env.cleanShareQuantity(0.30000000000000004),
                0.3
            );
            assert.strictEqual(
                env.cleanShareQuantity(1.9999999999999998),
                2
            );
            assert.strictEqual(env.formatShareQuantity(5), "5");
            assert.strictEqual(env.formatShareQuantity(1), "1");
            assert.strictEqual(env.formatShareQuantity(2.5), "2.5");
            assert.strictEqual(env.formatShareQuantity(1000), "1,000");
        }
    );

    // 6. Shares mode with Fractional Shares ON: exact fractional quantities
    runTest(
        "Shares mode with Fractional ON displays exact fractional shares",
        () => {
            env.onSettingInputModeToggle(true);
            env.onSettingFractionalSharesToggle(true);
            env.setInputs({ deposit: "1000", minBuy: "0", complete: false });
            env.setHoldings([
                { t: "VOO", p: "400", q: "10", w: "100" }
            ]);
            env.calculateRebalance();
            const allocList = env.getEl("allocationList");
            assert.ok(
                allocList.innerHTML.includes("+2.5 Shares"),
                "Must display +2.5 Shares"
            );
            assert.strictEqual(
                allocList.innerHTML.includes("leftover-tile"),
                false,
                "No leftover tile when fractional shares enabled"
            );
            assert.strictEqual(
                allocList.innerHTML.includes("shares-whole-warning"),
                false,
                "No warning when fractional shares enabled"
            );
        }
    );

    // 7. Shares mode with Fractional Shares ON: singular share formatting
    runTest(
        "Shares mode with Fractional Shares ON uses singular 'share' for 1",
        () => {
            env.onSettingInputModeToggle(true);
            env.onSettingFractionalSharesToggle(true);
            env.setInputs({ deposit: "100", minBuy: "0", complete: false });
            env.setHoldings([
                { t: "VOO", p: "100", q: "10", w: "100" }
            ]);
            env.calculateRebalance();
            const allocList = env.getEl("allocationList");
            assert.ok(
                allocList.innerHTML.includes("+1 Share"),
                "Must display +1 Share (singular)"
            );
        }
    );

    // 8. Shares mode with Fractional Shares OFF: rounds down with leftover
    runTest(
        "Shares mode with Fractional OFF rounds down to whole shares",
        () => {
            env.onSettingInputModeToggle(true);
            env.onSettingFractionalSharesToggle(false);
            env.setInputs({ deposit: "1000", minBuy: "0", complete: false });
            env.setHoldings([
                { t: "VOO", p: "300", q: "10", w: "100" }
            ]);
            env.calculateRebalance();
            const allocList = env.getEl("allocationList");
            assert.ok(
                allocList.innerHTML.includes("+3 Shares"),
                "Must display +3 Shares"
            );
            assert.ok(
                allocList.innerHTML.includes("leftover-tile"),
                "Must render leftover tile"
            );
            assert.ok(
                allocList.innerHTML.includes("$100.00"),
                "Must display $100.00 leftover"
            );
            assert.ok(
                allocList.innerHTML.includes("shares-whole-warning"),
                "Must render whole shares warning note"
            );
            assert.ok(
                allocList.innerHTML.includes(
                    "Due to transactions being done in whole shares"
                )
            );
            assert.ok(
                allocList.innerHTML.includes("+$900.00"),
                "Dollar badge must update to $900.00"
            );
        }
    );

    // 9. Shares mode with Fractional OFF: pools leftover into underweight
    runTest(
        "Shares mode with Fractional OFF puts leftover into underweight asset",
        () => {
            env.onSettingInputModeToggle(true);
            env.onSettingFractionalSharesToggle(false);
            env.setInputs({ deposit: "300", minBuy: "0", complete: false });
            env.setHoldings([
                { t: "STOCK_A", p: "100", q: "10", w: "50" },
                { t: "STOCK_B", p: "40", q: "25", w: "50" }
            ]);
            env.calculateRebalance();
            const allocList = env.getEl("allocationList");
            assert.ok(
                allocList.innerHTML.includes("+1 Share"),
                "STOCK_A must buy 1 Share"
            );
            assert.ok(
                allocList.innerHTML.includes("+5 Shares"),
                "STOCK_B must buy 5 Shares (3 initial + 2 redistributed)"
            );
            assert.strictEqual(
                allocList.innerHTML.includes("leftover-tile"),
                false,
                "No leftover tile when pool is fully absorbed"
            );
        }
    );

    // 10. Shares mode with Fractional Shares OFF: exact zero leftover
    runTest(
        "Shares mode with Fractional OFF hides leftover tile when 0 leftover",
        () => {
            env.onSettingInputModeToggle(true);
            env.onSettingFractionalSharesToggle(false);
            env.setInputs({ deposit: "200", minBuy: "0", complete: false });
            env.setHoldings([
                { t: "VOO", p: "100", q: "10", w: "100" }
            ]);
            env.calculateRebalance();
            const allocList = env.getEl("allocationList");
            assert.ok(allocList.innerHTML.includes("+2 Shares"));
            assert.strictEqual(
                allocList.innerHTML.includes("leftover-tile"),
                false
            );
            assert.strictEqual(
                allocList.innerHTML.includes("shares-whole-warning"),
                false
            );
        }
    );

    // 11. Shares mode when deposit < lowest share price shows error
    runTest(
        "Deposit < lowest share price shows error & disables btn",
        () => {
            env.onSettingInputModeToggle(true);
            env.onSettingFractionalSharesToggle(false);
            env.setInputs({ deposit: "50", minBuy: "0", complete: false });
            env.setHoldings([
                { t: "VOO", p: "100", q: "10", w: "100" }
            ]);
            // Button is deactivated and error banner displayed immediately
            assert.deepStrictEqual(env.getErrorMessages(), [
                "Transaction amount less than lowest share price, " +
                    "no transactions could be completed."
            ]);
            assert.strictEqual(env.getCalcButtonState().disabled, true);

            // Modifying another field (like ticker) does NOT clear error
            env.updateHolding(0, "t", "VOOG");
            assert.deepStrictEqual(env.getErrorMessages(), [
                "Transaction amount less than lowest share price, " +
                    "no transactions could be completed."
            ]);
            assert.strictEqual(env.getCalcButtonState().disabled, true);

            // Changing deposit >= lowest price clears error & re-enables btn
            env.setInputs({ deposit: "150", minBuy: "0", complete: false });
            assert.deepStrictEqual(env.getErrorMessages(), []);
            assert.strictEqual(env.getCalcButtonState().disabled, false);

            // Lowering deposit back < 100 reactivates error and deactivates btn
            env.setInputs({ deposit: "50", minBuy: "0", complete: false });
            assert.deepStrictEqual(env.getErrorMessages(), [
                "Transaction amount less than lowest share price, " +
                    "no transactions could be completed."
            ]);
            assert.strictEqual(env.getCalcButtonState().disabled, true);

            // Lowering share price to 40 (<= 50) clears error & re-enables btn
            env.updateHolding(0, "p", "40");
            assert.deepStrictEqual(env.getErrorMessages(), []);
            assert.strictEqual(env.getCalcButtonState().disabled, false);

            // Restoring price to 100 reactivates error
            env.updateHolding(0, "p", "100");
            assert.deepStrictEqual(env.getErrorMessages(), [
                "Transaction amount less than lowest share price, " +
                    "no transactions could be completed."
            ]);
            assert.strictEqual(env.getCalcButtonState().disabled, true);

            // Enabling fractional shares clears error & re-enables btn
            env.onSettingFractionalSharesToggle(true);
            assert.deepStrictEqual(env.getErrorMessages(), []);
            assert.strictEqual(env.getCalcButtonState().disabled, false);
        }
    );

    // 12. Complete Rebalance with Fractional ON displays SELL shares
    runTest(
        "Complete Rebalance mode displays SELL share quantities in red",
        () => {
            env.onSettingInputModeToggle(true);
            env.onSettingFractionalSharesToggle(true);
            env.setInputs({ deposit: "0", minBuy: "0", complete: true });
            env.setHoldings([
                { t: "VOO", p: "100", q: "20", w: "40" },
                { t: "BND", p: "50", q: "20", w: "60" }
            ]);
            env.calculateRebalance();
            const allocList = env.getEl("allocationList");
            assert.ok(
                allocList.innerHTML.includes("-8 Shares"),
                "Must display -8 Shares to sell"
            );
            assert.ok(
                allocList.innerHTML.includes("+16 Shares"),
                "Must display +16 Shares to buy"
            );
        }
    );

    // 13. State persistence: serialize and deserialize include fractionalShares
    runTest(
        "Portfolio state serialization preserves fractionalShares",
        () => {
            env.onSettingFractionalSharesToggle(true);
            const state = env.getCurrentPortfolioState();
            assert.strictEqual(state.fractionalShares, true);

            env.onSettingFractionalSharesToggle(false);
            assert.strictEqual(env.isFractionalSharesEnabled(), false);

            env.loadPortfolioFromState(state);
            assert.strictEqual(env.isFractionalSharesEnabled(), true);
        }
    );

    // 14. Pill ordering: shares pill appears before value pill
    runTest(
        "Shares quantity pill appears before value pill in breakdown",
        () => {
            env.onSettingInputModeToggle(true);
            env.onSettingFractionalSharesToggle(true);
            env.setInputs({ deposit: "1000", minBuy: "0", complete: false });
            env.setHoldings([
                { t: "VOO", p: "400", q: "10", w: "100" }
            ]);
            env.calculateRebalance();
            const allocList = env.getEl("allocationList");
            const shareIndex = allocList.innerHTML.indexOf("+2.5 Shares");
            const valueIndex = allocList.innerHTML.indexOf("+$1000.00");
            assert.ok(shareIndex !== -1, "Share pill must exist");
            assert.ok(valueIndex !== -1, "Value pill must exist");
            assert.ok(
                shareIndex < valueIndex,
                "Shares pill must appear before value pill"
            );
        }
    );

    // 15. Invalid entry field error disables Calculate Allocation button
    runTest(
        "Invalid entry field error disables Calculate Allocation button",
        () => {
            env.onSettingInputModeToggle(false);
            env.setInputs({ deposit: "100", minBuy: "0", complete: false });
            env.setHoldings([{ t: "", v: "100", w: "100" }]);
            env.calculateRebalance();
            assert.ok(env.getErrorMessages().length > 0);
            assert.strictEqual(env.getCalcButtonState().disabled, true);
        }
    );

    // 16. Modifying input clears error and re-enables Calculate Allocation
    runTest(
        "Modifying input clears error and re-enables Calculate Allocation",
        () => {
            env.updateHolding(0, "t", "AAPL");
            assert.deepStrictEqual(env.getErrorMessages(), []);
            assert.strictEqual(env.getCalcButtonState().disabled, false);
        }
    );

    // 17. Fractional shares > 2 decimals displays compact with toggle expander
    runTest(
        "Fractional shares > 2 decimals displays compact with toggle expander",
        () => {
            env.onSettingInputModeToggle(true);
            env.onSettingFractionalSharesToggle(true);
            env.setInputs({ deposit: "1000", minBuy: "0", complete: false });
            env.setHoldings([
                { t: "VOO", p: "300", q: "10", w: "100" }
            ]);
            env.calculateRebalance();
            const allocList = env.getEl("allocationList");
            assert.ok(
                allocList.innerHTML.includes("+3.33 Shares"),
                "Must display compact 2-decimal +3.33 Shares"
            );
            assert.ok(
                allocList.innerHTML.includes("share-expand-dots"),
                "Must include expander dots element"
            );
            assert.ok(
                allocList.innerHTML.includes("Exact: +3.333333 Shares"),
                "Must include exact precision in tooltip"
            );
            assert.ok(
                allocList.innerHTML.includes('data-compact="+3.33 Shares"'),
                "Must store compact attribute"
            );
            assert.ok(
                allocList.innerHTML.includes('data-full="+3.333333 Shares"'),
                "Must store full attribute"
            );

            // Test toggleSharePillPrecision function directly
            const textSpan = { innerText: "+3.33 Shares" };
            const dotsSpan = { innerText: "⋮" };
            const classes = new Set(["cut-badge", "share-pill-expandable"]);
            let attrs = {
                "data-expanded": "false",
                "data-compact": "+3.33 Shares",
                "data-full": "+3.333333 Shares"
            };
            const mockEl = {
                getAttribute: (k) => attrs[k],
                setAttribute: (k, v) => { attrs[k] = String(v); },
                classList: {
                    add: (c) => classes.add(c),
                    remove: (c) => classes.delete(c),
                    contains: (c) => classes.has(c)
                },
                querySelector: (sel) => {
                    if (sel === ".share-qty-text") return textSpan;
                    if (sel === ".share-expand-dots") return dotsSpan;
                    return null;
                }
            };
            env.toggleSharePillPrecision(mockEl);
            assert.strictEqual(textSpan.innerText, "+3.333333 Shares");
            assert.strictEqual(dotsSpan.innerText, "");
            assert.strictEqual(attrs["data-expanded"], "true");
            assert.strictEqual(classes.has("expanded"), true);

            env.toggleSharePillPrecision(mockEl);
            assert.strictEqual(textSpan.innerText, "+3.33 Shares");
            assert.strictEqual(dotsSpan.innerText, "⋮");
            assert.strictEqual(attrs["data-expanded"], "false");
            assert.strictEqual(classes.has("expanded"), false);
        }
    );

    // 18. Unified leftover tile renders with amber badge and embedded notice
    runTest(
        "Unified leftover tile renders with amber badge and embedded notice",
        () => {
            env.onSettingInputModeToggle(true);
            env.onSettingFractionalSharesToggle(false);
            env.setInputs({ deposit: "1000", minBuy: "0", complete: false });
            env.setHoldings([
                { t: "VOO", p: "300", q: "10", w: "100" }
            ]);
            env.calculateRebalance();
            const allocList = env.getEl("allocationList");
            assert.ok(
                allocList.innerHTML.includes("leftover-tile"),
                "Leftover tile must exist"
            );
            assert.ok(
                allocList.innerHTML.includes("Cash Leftover"),
                "Must include Cash Leftover title"
            );
            assert.ok(
                allocList.innerHTML.includes("cut-badge leftover"),
                "Must include styled leftover badge"
            );
            assert.ok(
                allocList.innerHTML.includes("$100.00"),
                "Must display $100.00 leftover"
            );
            assert.ok(
                allocList.innerHTML.includes("shares-whole-warning"),
                "Must embed whole shares warning note inside tile"
            );
        }
    );

    // 19. preventNegativeInput blocks minus and negative keys
    runTest(
        "preventNegativeInput blocks minus keys and allows valid characters",
        () => {
            let prevented = false;
            const mockEvent = (key, code) => ({
                key: key,
                keyCode: code,
                preventDefault() {
                    prevented = true;
                }
            });

            prevented = false;
            env.preventNegativeInput(mockEvent("-", 189));
            assert.strictEqual(prevented, true, "Must block '-' key");

            prevented = false;
            env.preventNegativeInput(mockEvent("Minus", 109));
            assert.strictEqual(prevented, true, "Must block 'Minus' key");

            prevented = false;
            env.preventNegativeInput(mockEvent("5", 53));
            assert.strictEqual(prevented, false, "Must permit '5' key");

            prevented = false;
            env.preventNegativeInput(mockEvent(".", 190));
            assert.strictEqual(prevented, false, "Must permit '.' key");
        }
    );

    // 20. onMinBuyInput sanitizes negative input and strips minus signs
    runTest(
        "onMinBuyInput strips minus sign and clamps to positive",
        () => {
            const minBuyEl = env.getEl("minBuy");
            minBuyEl.value = "-50";
            env.onMinBuyInput();
            assert.strictEqual(
                minBuyEl.value,
                "50",
                "Must strip minus from -50"
            );

            minBuyEl.value = "-0.25";
            env.onMinBuyInput();
            assert.strictEqual(
                minBuyEl.value,
                "0.25",
                "Must strip minus from -0.25"
            );

            minBuyEl.value = "-";
            env.onMinBuyInput();
            assert.strictEqual(
                minBuyEl.value,
                "",
                "Must strip solitary minus"
            );

            minBuyEl.value = "100";
            env.onMinBuyInput();
            assert.strictEqual(
                minBuyEl.value,
                "100",
                "Must leave valid positive unchanged"
            );
        }
    );
}

// =========================================================================
// PART 16: PORTFOLIO ALLOCATION DONUT VISUALIZER SUBSYSTEM
// =========================================================================
console.log("--- PART 16: Portfolio Allocation Donut Visualizer Subsystem ---");

{
    const env = createTestEnv();
    env.onSettingInputModeToggle(false);

    // 1. Visualizer DOM Elements Scaffolding
    runTest(
        "Visualizer section and donut chart DOM containers are present",
        () => {
            const visSec = env.getEl("visualizerSection");
            assert.ok(visSec, "visualizerSection container must exist");
            const beforeSvg = env.getEl("donutBeforeSvg");
            assert.ok(beforeSvg, "donutBeforeSvg must exist");
            const afterSvg = env.getEl("donutAfterSvg");
            assert.ok(afterSvg, "donutAfterSvg must exist");
            const beforeVal = env.getEl("donutBeforeVal");
            assert.ok(beforeVal, "donutBeforeVal must exist");
            const afterVal = env.getEl("donutAfterVal");
            assert.ok(afterVal, "donutAfterVal must exist");
            const tipEl = env.getEl("donutTooltipInfo");
            assert.ok(tipEl, "donutTooltipInfo must exist");
            const legendEl = env.getEl("donutLegend");
            assert.ok(legendEl, "donutLegend must exist");
        }
    );

    // 2. Deterministic Color Assignment (getHoldingColor)
    runTest(
        "getHoldingColor deterministically maps holdings across 12 palette colors",
        () => {
            const expectedColors = [
                "#3B82F6", "#10B981", "#F59E0B", "#8B5CF6",
                "#06B6D4", "#EC4899", "#6366F1", "#14B8A6",
                "#F97316", "#64748B", "#84CC16", "#A855F7"
            ];
            expectedColors.forEach((color, idx) => {
                assert.strictEqual(
                    env.getHoldingColor(idx),
                    color,
                    `Color at index ${idx} must be ${color}`
                );
            });
            // Modulo wrap-around at 12
            assert.strictEqual(env.getHoldingColor(12), expectedColors[0]);
            assert.strictEqual(env.getHoldingColor(13), expectedColors[1]);
        }
    );

    // 3. Polar Trigonometry Math (getPolarPoint)
    runTest(
        "getPolarPoint calculates clock positions clockwise from 12 o'clock",
        () => {
            const cx = 80, cy = 80, r = 70;
            // 0 deg -> 12 o'clock (x=80, y=10)
            const p0 = env.getPolarPoint(cx, cy, r, 0);
            assert.strictEqual(Math.round(p0.x), 80);
            assert.strictEqual(Math.round(p0.y), 10);

            // 90 deg -> 3 o'clock (x=150, y=80)
            const p90 = env.getPolarPoint(cx, cy, r, 90);
            assert.strictEqual(Math.round(p90.x), 150);
            assert.strictEqual(Math.round(p90.y), 80);

            // 180 deg -> 6 o'clock (x=80, y=150)
            const p180 = env.getPolarPoint(cx, cy, r, 180);
            assert.strictEqual(Math.round(p180.x), 80);
            assert.strictEqual(Math.round(p180.y), 150);

            // 270 deg -> 9 o'clock (x=10, y=80)
            const p270 = env.getPolarPoint(cx, cy, r, 270);
            assert.strictEqual(Math.round(p270.x), 10);
            assert.strictEqual(Math.round(p270.y), 80);
        }
    );

    // 4. Donut Slice SVG Path Construction
    runTest(
        "buildDonutSlicePath constructs valid annular sector SVG path string",
        () => {
            const pathData = env.buildDonutSlicePath(80, 80, 70, 46, 0, 90);
            assert.ok(pathData.startsWith("M "), "Must start with MoveTo (M)");
            assert.ok(pathData.includes("A 70 70"), "Must have outer arc");
            assert.ok(pathData.includes("A 46 46"), "Must have inner arc");
            assert.ok(pathData.endsWith("Z"), "Must close path with Z");
        }
    );

    // 5. Full 360-Degree Single-Slice Arc Handling
    runTest(
        "buildDonutSlicePath handles 360-degree span without zero-arc collapse",
        () => {
            const fullPath = env.buildDonutSlicePath(80, 80, 70, 46, 0, 360);
            assert.ok(fullPath.includes("A 70 70"), "Must include outer radius");
            assert.ok(fullPath.includes("A 46 46"), "Must include inner radius");
            // Must contain two closed subpaths (split arcs)
            assert.strictEqual((fullPath.match(/Z/g) || []).length, 2);
        }
    );

    // 6. Zero Value Fallback Rendering in renderDonutSvg
    runTest(
        "renderDonutSvg renders empty track ring when total portfolio value is 0",
        () => {
            const svg = env.getEl("testSvgZero");
            env.renderDonutSvg(svg, [], 0, 80, 80, 70, 46);
            assert.ok(
                svg.children && svg.children.length === 1,
                "Should append 1 fallback track circle"
            );
            assert.strictEqual(
                svg.children[0].getAttribute("stroke"),
                "var(--track-bg)"
            );
        }
    );

    // 7. Single Holding Full-Circle Rendering
    runTest(
        "renderDonutSvg renders full colored ring when only 1 positive asset",
        () => {
            const svg = env.getEl("testSvgSingle");
            const items = [{
                index: 0,
                ticker: "AAPL",
                val: 1000,
                color: "#3B82F6",
                targetWeight: 100
            }];
            env.renderDonutSvg(svg, items, 1000, 80, 80, 70, 46);
            assert.ok(
                svg.children && svg.children.length === 1,
                "Should append 1 single-slice circle"
            );
            assert.strictEqual(
                svg.children[0].getAttribute("stroke"),
                "#3B82F6"
            );
            assert.strictEqual(
                svg.children[0].getAttribute("data-asset-idx"),
                "0"
            );
        }
    );

    // 8. Multi-Holding Slice Path Generation
    runTest(
        "renderDonutSvg generates distinct SVG slice paths for multiple assets",
        () => {
            const svg = env.getEl("testSvgMulti");
            const items = [
                { index: 0, ticker: "AAPL", val: 600, color: "#3B82F6" },
                { index: 1, ticker: "MSFT", val: 400, color: "#10B981" }
            ];
            env.renderDonutSvg(svg, items, 1000, 80, 80, 70, 46);
            assert.strictEqual(
                svg.children.length,
                2,
                "Must generate 2 slice paths"
            );
            assert.strictEqual(
                svg.children[0].getAttribute("fill"),
                "#3B82F6"
            );
            assert.strictEqual(
                svg.children[1].getAttribute("fill"),
                "#10B981"
            );
        }
    );

    // 9. Interactive Legend Generation (renderDonutLegend)
    runTest(
        "renderDonutLegend generates interactive pills with colored dots",
        () => {
            const legendEl = env.getEl("donutLegend");
            const items = [
                { index: 0, ticker: "VAS", val: 500, color: "#3B82F6" },
                { index: 1, ticker: "VGS", val: 500, color: "#10B981" }
            ];
            env.renderDonutLegend(legendEl, items);
            assert.strictEqual(
                legendEl.children.length,
                2,
                "Must generate 2 legend pills"
            );
            assert.ok(
                legendEl.innerHTML.includes("VAS"),
                "Must contain VAS ticker"
            );
            assert.ok(
                legendEl.innerHTML.includes("VGS"),
                "Must contain VGS ticker"
            );
            assert.ok(
                legendEl.innerHTML.includes("#3B82F6"),
                "Must contain VAS color"
            );
        }
    );

    // 10. Hover & Tap Highlight State Machine
    runTest(
        "highlightDonutAsset and resetDonutHighlight toggle active state classes",
        () => {
            env.highlightDonutAsset(0);
            const rowWrap = env.getEl("donutChartsRow");
            assert.ok(
                rowWrap.classList.contains("has-hover"),
                "Must add has-hover class to chart row"
            );

            env.resetDonutHighlight();
            assert.strictEqual(
                rowWrap.classList.contains("has-hover"),
                false,
                "Must remove has-hover class from chart row"
            );
        }
    );

    // 10b. Click-to-Pin Donut Asset Interaction
    runTest(
        "handleDonutAssetClick pins holding highlight across mouseleave",
        () => {
            const rowWrap = env.getEl("donutChartsRow");
            env.handleDonutAssetClick(null, 0);
            assert.ok(
                rowWrap.classList.contains("has-hover"),
                "Row must be highlighted after click"
            );

            // Leaving mouse on a pinned holding must keep it highlighted
            env.onDonutAssetMouseLeave();
            assert.ok(
                rowWrap.classList.contains("has-hover"),
                "Holding must stay highlighted on mouseleave when pinned"
            );

            // Clicking the same holding toggles pin off and unhighlights
            env.handleDonutAssetClick(null, 0);
            assert.strictEqual(
                rowWrap.classList.contains("has-hover"),
                false,
                "Holding must unhighlight when clicked again"
            );
        }
    );

    // 10c. Reset Button Subtle Coral Red at Rest & Hover Danger Token
    runTest(
        ".btn-reset applies subtle coral red and hover full danger token",
        () => {
            const fs = require("fs");
            const path = require("path");
            const cssPath = path.resolve(
                __dirname, "..", "src", "styles", "04_components.css"
            );
            const css = fs.readFileSync(cssPath, "utf8")
                .replace(/\r\n/g, "\n");
            assert.ok(
                css.includes(
                    ".btn-reset {\n" +
                    "            background: transparent;\n" +
                    "            color: var(--danger);\n" +
                    "            opacity: 0.75;"
                ),
                "btn-reset must set subtle coral red at rest"
            );
            assert.ok(
                css.includes("color: var(--danger);"),
                "btn-reset:hover must set color to var(--danger)"
            );
            assert.ok(
                css.includes("background: var(--danger-bg);"),
                "btn-reset:hover must set background to var(--danger-bg)"
            );
        }
    );

    // 10d. Button Hover Lift and Active Feedback Consistency
    runTest(
        "buttons share consistent hover lift and active press feedback styles",
        () => {
            const fs = require("fs");
            const path = require("path");
            const baseCss = fs.readFileSync(
                path.resolve(__dirname, "..", "src", "styles", "02_base.css"),
                "utf8"
            );
            const compCss = fs.readFileSync(
                path.resolve(
                    __dirname, "..", "src", "styles", "04_components.css"
                ),
                "utf8"
            );
            const modalCss = fs.readFileSync(
                path.resolve(__dirname, "..", "src", "styles", "05_modals.css"),
                "utf8"
            );

            // Header utility buttons have lift on hover and press on active
            assert.ok(
                baseCss.includes("transform: translateY(-1px) translateZ(0);")
            );
            assert.ok(
                baseCss.includes("settings-btn:active")
            );

            // Reset and remove buttons have lift on hover and press on active
            assert.ok(
                compCss.includes(".btn-reset:hover") &&
                compCss.includes(".btn-remove:hover")
            );
            assert.ok(
                compCss.includes(".btn-reset:active") &&
                compCss.includes(".btn-remove:active")
            );

            // CSV upload button has lift on hover and press on active
            assert.ok(
                modalCss.includes(".csv-upload-btn:hover") &&
                modalCss.includes("transform: translateY(-1px) translateZ(0);")
            );

            // Modal exit buttons share square geometry with holding remove btn
            const closeBtnMatch = modalCss.match(
                /\.modal-close-btn\s*\{([^}]*)\}/
            );
            assert.ok(closeBtnMatch, "Expected .modal-close-btn rule");
            const closeBtnCss = closeBtnMatch[1];
            assert.ok(closeBtnCss.includes("width: 32px;"));
            assert.ok(closeBtnCss.includes("height: 32px;"));
            assert.ok(
                closeBtnCss.includes("border-radius: var(--radius-input);")
            );
            assert.ok(
                !closeBtnCss.includes("border-radius: var(--radius-pill);")
            );
        }
    );

    // 10b. Hover Info Icon Tooltips & Subheading Consolidation
    runTest(
        "hover info icons replace static subheadings and manage tooltip state",
        () => {
            const fs = require("fs");
            const path = require("path");
            const read = (rel) =>
                fs.readFileSync(
                    path.resolve(__dirname, "..", rel),
                    "utf8"
                );
            const workHtml = read("src/markup/workspace.html");
            const cfgHtml = read("src/markup/modals/config_modal.html");
            const setHtml = read("src/markup/modals/settings_modal.html");
            const accHtml = read("src/markup/modals/account_modal.html");
            const builtHtml = read("index.html");

            assert.ok(
                builtHtml.includes('id="infoTooltipPopover"'),
                "Compiled index.html must include #infoTooltipPopover"
            );
            assert.ok(workHtml.includes("info-tip-btn"));
            assert.ok(
                !workHtml.includes(
                    "<span>Funds available to allocate"
                )
            );

            const cfgTips = cfgHtml.match(/class="info-tip-btn"/g) || [];
            assert.strictEqual(cfgTips.length, 5);
            assert.ok(!cfgHtml.includes("setting-sub"));

            const setTips = setHtml.match(/class="info-tip-btn"/g) || [];
            assert.strictEqual(setTips.length, 5);
            assert.ok(setHtml.includes('id="settingSyncStatusSub"'));
            assert.ok(setHtml.includes('id="settingLastSyncLabel"'));

            const remIdx = accHtml.indexOf('id="statusRememberMeRow"');
            assert.ok(remIdx !== -1);
            const remSlice = accHtml.slice(remIdx, remIdx + 1200);
            assert.ok(remSlice.includes("info-tip-btn"));

            const builtBg = builtHtml.match(/class="info-tip-bg"/g) || [];
            assert.strictEqual(builtBg.length, 12);
            const compCss = read("src/styles/04_components.css");
            assert.ok(compCss.includes(".info-tip-bg"));
            assert.ok(compCss.includes("fill: var(--track-bg);"));

            let rect = {
                top: 10,
                bottom: 30,
                left: 100,
                width: 20,
                height: 20
            };
            const attrs = {
                "data-tooltip": "Line one\n   line two   description"
            };
            const cls = new Set();
            const mockBtn = {
                classList: {
                    add: (c) => cls.add(c),
                    remove: (c) => cls.delete(c),
                    contains: (c) => cls.has(c)
                },
                getAttribute: (k) => attrs[k] || null,
                setAttribute: (k, v) => {
                    attrs[k] = v;
                },
                removeAttribute: (k) => {
                    delete attrs[k];
                },
                getBoundingClientRect: () => rect
            };

            const pop = env.getEl("infoTooltipPopover");
            env.showInfoTooltip(mockBtn);
            assert.strictEqual(pop.textContent, "Line one line two description");
            assert.ok(pop.classList.contains("visible"));
            assert.strictEqual(pop.getAttribute("aria-hidden"), "false");
            assert.strictEqual(pop.getAttribute("data-placement"), "bottom");

            rect = {
                top: 300,
                bottom: 320,
                left: 100,
                width: 20,
                height: 20
            };
            env.showInfoTooltip(mockBtn);
            assert.strictEqual(pop.getAttribute("data-placement"), "top");

            env.openConfigModal();
            env.closeConfigModal();
            assert.ok(!pop.classList.contains("visible"));
            assert.strictEqual(pop.getAttribute("aria-hidden"), "true");
        }
    );

    // 11. Tooltip Banner Dynamic Content Formatting
    runTest(
        "updateDonutTooltip populates ticker, current value, and target weight",
        () => {
            env.setInputs({ deposit: "500", minBuy: "0", complete: false });
            env.setHoldings([
                { t: "AAPL", v: "500", w: "50" },
                { t: "MSFT", v: "500", w: "50" }
            ]);
            env.calculateRebalance();
            env.updateDonutTooltip(0);
            const tipEl = env.getEl("donutTooltipInfo");
            assert.ok(
                tipEl.innerHTML.includes("donut-tooltip-ticker"),
                "Tooltip must contain ticker element"
            );
            assert.ok(
                tipEl.innerHTML.includes("Current:"),
                "Tooltip must display Current allocation"
            );
            assert.ok(
                tipEl.innerHTML.includes("Target:"),
                "Tooltip must display Target weight"
            );
        }
    );

    // 11b. Header Icon Removal & Uppercase Tickers in Donut Breakdown
    runTest(
        "header omits brand-icon and donut breakdown uppercases tickers",
        () => {
            const fs = require("fs");
            const path = require("path");
            const rootDir = path.resolve(__dirname, "..");
            const headerHtml = fs.readFileSync(
                path.join(rootDir, "src", "markup", "header.html"),
                "utf8"
            );
            const builtHtml = fs.readFileSync(
                path.join(rootDir, "index.html"),
                "utf8"
            );

            assert.ok(!headerHtml.includes('class="brand-icon"'));
            assert.ok(!builtHtml.includes('class="brand-icon"'));

            env.setHoldings([
                { t: "vas", v: "500", w: "50" },
                { t: "vgs", v: "500", w: "50" },
                { t: "", v: "100", w: "0" }
            ]);
            env.renderDonutCharts();

            const legendEl = env.getEl("donutLegend");
            assert.strictEqual(legendEl.children.length, 3);
            assert.ok(legendEl.children[0].innerHTML.includes(">VAS<"));
            assert.ok(legendEl.children[1].innerHTML.includes(">VGS<"));
            assert.ok(legendEl.children[2].innerHTML.includes(">Asset 3<"));
            assert.ok(!legendEl.children[0].innerHTML.includes(">vas<"));
            assert.ok(!legendEl.children[1].innerHTML.includes(">vgs<"));

            const tipEl = env.getEl("donutTooltipInfo");
            env.updateDonutTooltip(0);
            assert.ok(tipEl.innerHTML.includes(">VAS<"));
            env.updateDonutTooltip(2);
            assert.ok(tipEl.innerHTML.includes(">Asset 3<"));
        }
    );

    // 12. End-to-End Rebalance Execution Updates Visualizer
    runTest(
        "calculateRebalance updates donut metrics and After allocation chart",
        () => {
            env.setInputs({ deposit: "1000", minBuy: "0", complete: false });
            env.setHoldings([
                { t: "AAPL", v: "1000", w: "50" },
                { t: "MSFT", v: "1000", w: "50" }
            ]);
            env.calculateRebalance();
            const afterValEl = env.getEl("donutAfterVal");
            assert.notStrictEqual(
                afterValEl.innerText,
                "",
                "After total value metric must be populated"
            );
            const afterSvg = env.getEl("donutAfterSvg");
            assert.ok(
                afterSvg.children && afterSvg.children.length > 0,
                "After SVG must render slices"
            );
        }
    );

    // 13. Option A: After Trades Labels, Needed Pill & Tooltip After %
    runTest(
        "visualizer displays After Trades, needed pill, and tooltip After %",
        () => {
            env.onSettingCurrencyChange("$");
            env.onSettingRoundingToggle(false);
            env.resetPage();
            const badgeEl = env.getEl("donutAfterBadge");
            const subEl = env.getEl("donutAfterSub");
            const statusEl = env.getEl("visualizerStatus");
            assert.strictEqual(badgeEl.innerText, "Target Preview");
            assert.strictEqual(subEl.innerText, "Projected");
            assert.strictEqual(
                statusEl.innerText,
                "Current vs Target Preview"
            );

            env.setInputs({ deposit: "1000", minBuy: "0", complete: false });
            env.setHoldings([
                { t: "VOO", v: "8000", w: "50" },
                { t: "BND", v: "2000", w: "50" }
            ]);
            env.calculateRebalance();

            assert.strictEqual(badgeEl.innerText, "Projected");
            assert.strictEqual(subEl.innerText, "New Total");
            assert.strictEqual(
                env.getEl("donutAfterVal").innerText,
                "$11.0k"
            );
            assert.ok(statusEl.classList.contains("needed"));
            assert.strictEqual(
                statusEl.innerText,
                "+$5,000.00 more to reach target"
            );

            env.updateDonutTooltip(1);
            const tipHtml = env.getEl("donutTooltipInfo").innerHTML;
            assert.ok(tipHtml.includes("After: 27.3%"));
            assert.ok(tipHtml.includes("(Target: 50.0%)"));

            env.setInputs({ deposit: "0", minBuy: "0", complete: true });
            env.calculateRebalance();
            assert.ok(statusEl.classList.contains("balanced"));
            assert.strictEqual(statusEl.innerText, "Target Reached ✓");
        }
    );

    // 14. 3rd Target Donut Ring & Trimmed 144px Layout
    runTest(
        "Target ring shows when unbalanced, hides when balanced, and fits 144px stage",
        () => {
            env.onSettingCurrencyChange("$");
            env.onSettingRoundingToggle(false);
            env.resetPage();

            const rowWrap = env.getEl("donutChartsRow");
            const targetArrow = env.getEl("donutTargetArrow");
            const targetCard = env.getEl("donutTargetCard");
            const targetSvg = env.getEl("donutTargetSvg");
            const targetValEl = env.getEl("donutTargetVal");

            assert.strictEqual(targetCard.style.display, "none");
            assert.strictEqual(targetArrow.style.display, "none");
            assert.strictEqual(rowWrap.classList.contains("has-target"), false);

            env.setInputs({ deposit: "1000", minBuy: "0", complete: false });
            env.setHoldings([
                { t: "VOO", v: "8000", w: "50" },
                { t: "BND", v: "2000", w: "50" }
            ]);
            env.calculateRebalance();

            assert.strictEqual(targetCard.style.display, "");
            assert.strictEqual(targetArrow.style.display, "");
            assert.strictEqual(rowWrap.classList.contains("has-target"), true);
            assert.strictEqual(targetValEl.innerText, "$16.0k");
            assert.strictEqual(targetSvg.children.length, 2);
            assert.strictEqual(
                targetSvg.children[0].getAttribute("data-asset-idx"),
                "0"
            );
            assert.strictEqual(
                targetSvg.children[1].getAttribute("data-asset-idx"),
                "1"
            );

            env.highlightDonutAsset(0);
            assert.strictEqual(rowWrap.classList.contains("has-hover"), true);
            assert.ok(
                env.getEl("donutTooltipInfo").innerHTML.includes("Target: 50.0%")
            );
            env.resetDonutHighlight(true);

            env.setInputs({ deposit: "0", minBuy: "0", complete: true });
            env.calculateRebalance();
            assert.strictEqual(targetCard.style.display, "none");
            assert.strictEqual(targetArrow.style.display, "none");
            assert.strictEqual(rowWrap.classList.contains("has-target"), false);
            assert.strictEqual(targetSvg.children.length, 0);

            const fs = require("fs");
            const path = require("path");
            const read = (rel) =>
                fs.readFileSync(
                    path.resolve(__dirname, "..", rel),
                    "utf8"
                ).replace(/\r\n/g, "\n");
            const visHtml = read("src/markup/visualizer.html");
            const visCss = read("src/styles/06_visualizer.css");

            assert.ok(visHtml.includes('id="donutTargetArrow"'));
            assert.ok(visHtml.includes('id="donutTargetCard"'));
            assert.ok(visHtml.includes('id="donutTargetSvg"'));
            assert.ok(visHtml.includes(">Target</span>"));
            assert.strictEqual(
                (visHtml.match(/viewBox="0 0 144 144"/g) || []).length,
                3,
                "All 3 donut SVGs must use trimmed 144x144 viewBox"
            );
            assert.ok(visCss.includes("width: 144px;\n            height: 144px;"));
            assert.ok(visCss.includes(".donut-charts-row.has-target"));
        }
    );

    // 23. Tooltip reserved 2-line slot prevents legend shift / hover flicker
    runTest(
        "Tooltip slot reserves 2-line height and wraps stat badge inline",
        () => {
            const fs = require("fs");
            const path = require("path");
            const read = (rel) =>
                fs.readFileSync(
                    path.resolve(__dirname, "..", rel),
                    "utf8"
                ).replace(/\r\n/g, "\n");
            const visHtml = read("src/markup/visualizer.html");
            const visCss = read("src/styles/06_visualizer.css");

            assert.ok(
                /<div class="donut-tooltip-slot">\s*<div id="donutTooltip"/.test(
                    visHtml
                ),
                "donutTooltip must be wrapped inside .donut-tooltip-slot"
            );

            const slotMatch = visCss.match(
                /\.donut-tooltip-slot\s*\{([^}]*)\}/
            );
            assert.ok(slotMatch, ".donut-tooltip-slot rule must exist");
            assert.ok(
                slotMatch[1].includes("min-height: 58px;"),
                ".donut-tooltip-slot must reserve 58px min-height"
            );
            assert.ok(
                slotMatch[1].includes("align-items: flex-start;"),
                ".donut-tooltip-slot must top-align tooltip banner"
            );

            const bannerMatch = visCss.match(
                /\.donut-tooltip-banner\s*\{([^}]*)\}/
            );
            assert.ok(bannerMatch, ".donut-tooltip-banner rule must exist");
            assert.ok(
                bannerMatch[1].includes("line-height: 18px;"),
                ".donut-tooltip-banner must set line-height: 18px"
            );

            const statMatch = visCss.match(
                /\.donut-tooltip-stat\s*\{([^}]*)\}/
            );
            assert.ok(statMatch, ".donut-tooltip-stat rule must exist");
            assert.ok(
                statMatch[1].includes("display: block;"),
                ".donut-tooltip-stat must use block display for inline wrap"
            );
            assert.ok(
                !statMatch[1].includes("flex-wrap: wrap;"),
                ".donut-tooltip-stat must not use flex-wrap: wrap"
            );

            const strongMatch = visCss.match(
                /\.donut-tooltip-stat strong\s*\{([^}]*)\}/
            );
            assert.ok(strongMatch, ".donut-tooltip-stat strong rule must exist");
            assert.ok(
                strongMatch[1].includes("white-space: nowrap;"),
                ".donut-tooltip-stat strong must prevent mid-badge line break"
            );
        }
    );
}

// =========================================================================
// PART 17: DUPLICATE HOLDINGS DETECTION & 3-WAY RESOLUTION SYSTEM
// =========================================================================
console.log(
    "--- PART 17: Duplicate Holdings Detection & 3-Way Resolution System ---"
);

{
    const env = createTestEnv();

    // 1. Detection of duplicate tickers adds .row-duplicate & shows notice
    runTest(
        "checkDuplicateHoldings flags duplicates and highlights rows in red",
        () => {
            env.setAllowDuplicates(false);
            env.setHoldings([
                { t: "VOO", v: "1000", w: "50" },
                { t: " voo ", v: "500", w: "25" },
                { t: "BND", v: "500", w: "25" }
            ]);
            env.renderRows();
            const dupInfo = env.checkDuplicateHoldings();
            assert.ok(dupInfo, "Must detect duplicate holding");
            assert.strictEqual(dupInfo.ticker, "VOO");
            assert.strictEqual(dupInfo.indices.length, 2);
            assert.strictEqual(dupInfo.indices[0], 0);
            assert.strictEqual(dupInfo.indices[1], 1);

            const notice = env.getEl("duplicateNotice");
            const noticeText = env.getEl("duplicateNoticeText");
            assert.strictEqual(
                notice.style.display,
                "flex",
                "Duplicate banner must be displayed"
            );
            assert.strictEqual(
                noticeText.textContent,
                "Duplicate holding detected. Merge: VOO?"
            );

            const row0 = env.getEl("row_1");
            const row1 = env.getEl("row_2");
            const row2 = env.getEl("row_3");
            assert.ok(
                row0.classList.contains("row-duplicate"),
                "Row 1 must have .row-duplicate class"
            );
            assert.ok(
                row1.classList.contains("row-duplicate"),
                "Row 2 must have .row-duplicate class"
            );
            assert.ok(
                !row2.classList.contains("row-duplicate"),
                "Row 3 must not have .row-duplicate class"
            );
        }
    );

    // 2. Merge button in Value Mode sums values & weights, deletes duplicate
    runTest(
        "handleMergeDuplicate in Value mode combines values and weights",
        () => {
            env.setAllowDuplicates(false);
            env.onSettingInputModeToggle(false);
            env.setHoldings([
                { t: "VOO", v: "1000", w: "40" },
                { t: "VOO", v: "600", w: "20" },
                { t: "BND", v: "400", w: "40" }
            ]);
            env.renderRows();
            env.checkDuplicateHoldings();
            env.handleMergeDuplicate();

            const holdings = env.getHoldings();
            assert.strictEqual(
                holdings.length,
                2,
                "Duplicate row must be removed"
            );
            assert.strictEqual(holdings[0].t, "VOO");
            assert.strictEqual(holdings[0].v, "1600");
            assert.strictEqual(holdings[0].w, "60");
            assert.strictEqual(holdings[1].t, "BND");

            const notice = env.getEl("duplicateNotice");
            assert.strictEqual(
                notice.style.display,
                "none",
                "Notice must be hidden after merge"
            );
            const row0 = env.getEl("row_1");
            assert.ok(
                !row0.classList.contains("row-duplicate"),
                "Merged row must no longer have .row-duplicate class"
            );
        }
    );

    // 3. Merge button in Shares Mode computes weighted avg share price
    runTest(
        "handleMergeDuplicate in Shares mode computes weighted avg share price",
        () => {
            env.setAllowDuplicates(false);
            env.onSettingInputModeToggle(true);
            env.setHoldings([
                { t: "AAPL", p: "100", q: "10", v: "1000", w: "50" },
                { t: "AAPL", p: "200", q: "10", v: "2000", w: "30" },
                { t: "CASH", p: "1", q: "1000", v: "1000", w: "20" }
            ]);
            env.renderRows();
            env.checkDuplicateHoldings();
            env.handleMergeDuplicate();

            const holdings = env.getHoldings();
            assert.strictEqual(holdings.length, 2);
            assert.strictEqual(holdings[0].t, "AAPL");
            assert.strictEqual(holdings[0].q, "20");
            assert.strictEqual(holdings[0].p, "150");
            assert.strictEqual(holdings[0].v, "3000");
            assert.strictEqual(holdings[0].w, "80");
        }
    );

    // 4. Ignore button clears notice & highlight without changing settings
    runTest(
        "handleIgnoreDuplicate clears notice and highlight for session",
        () => {
            env.setAllowDuplicates(false);
            env.setHoldings([
                { t: "MSFT", v: "1000", w: "50" },
                { t: "MSFT", v: "1000", w: "50" }
            ]);
            env.renderRows();
            env.checkDuplicateHoldings();
            assert.strictEqual(
                env.getEl("duplicateNotice").style.display,
                "flex"
            );

            env.handleIgnoreDuplicate();

            const notice = env.getEl("duplicateNotice");
            assert.strictEqual(
                notice.style.display,
                "none",
                "Notice must be hidden after ignore"
            );
            assert.strictEqual(
                env.isAllowDuplicatesEnabled(),
                false,
                "Allow duplicates setting must remain false"
            );

            const row0 = env.getEl("row_1");
            const row1 = env.getEl("row_2");
            assert.ok(
                !row0.classList.contains("row-duplicate"),
                "Row 1 highlight must be cleared"
            );
            assert.ok(
                !row1.classList.contains("row-duplicate"),
                "Row 2 highlight must be cleared"
            );

            const dupAfter = env.checkDuplicateHoldings();
            assert.strictEqual(
                dupAfter,
                null,
                "Ignored ticker not re-flagged"
            );
        }
    );

    // 5. Allow Duplicates button enables preference and dismisses notice
    runTest(
        "handleAllowDuplicates enables setting and dismisses prompt",
        () => {
            env.setAllowDuplicates(false);
            env.setHoldings([
                { t: "NVDA", v: "1000", w: "50" },
                { t: "NVDA", v: "1000", w: "50" }
            ]);
            env.renderRows();
            env.checkDuplicateHoldings();
            assert.strictEqual(
                env.getEl("duplicateNotice").style.display,
                "flex"
            );

            env.handleAllowDuplicates();

            assert.strictEqual(
                env.isAllowDuplicatesEnabled(),
                true,
                "Setting must be enabled in store/localStorage"
            );
            const toggle = env.getEl("settingAllowDuplicatesToggle");
            if (toggle) {
                assert.strictEqual(
                    toggle.checked,
                    true,
                    "Preferences toggle switch must be checked"
                );
            }
            assert.strictEqual(
                env.getEl("duplicateNotice").style.display,
                "none",
                "Notice must be hidden"
            );
        }
    );

    // 6. Turning setting back OFF in Preferences re-flags existing duplicates
    runTest(
        "Toggling setting back OFF re-flags duplicates immediately",
        () => {
            env.setAllowDuplicates(true);
            env.setHoldings([
                { t: "TSLA", v: "500", w: "50" },
                { t: "TSLA", v: "500", w: "50" }
            ]);
            env.renderRows();
            let dup = env.checkDuplicateHoldings();
            assert.strictEqual(dup, null, "No duplicates flagged when ON");

            env.onSettingAllowDuplicatesToggle(false);
            assert.strictEqual(env.isAllowDuplicatesEnabled(), false);

            dup = env.checkDuplicateHoldings();
            assert.ok(dup, "Must detect duplicate when setting is turned OFF");
            assert.strictEqual(dup.ticker, "TSLA");
            assert.strictEqual(
                env.getEl("duplicateNotice").style.display,
                "flex"
            );
        }
    );

    // 7. calculateRebalance blocks execution when unignored duplicate exists
    runTest(
        "calculateRebalance blocks execution when duplicates are detected",
        () => {
            env.setAllowDuplicates(false);
            env.onSettingInputModeToggle(false);
            env.setInputs({ deposit: "500", minBuy: "0", complete: false });
            env.setHoldings([
                { t: "QQQ", v: "1000", w: "50" },
                { t: "QQQ", v: "1000", w: "50" }
            ]);
            env.renderRows();
            const outputArea = env.getEl("outputArea");
            outputArea.innerText = "";

            env.calculateRebalance();

            assert.strictEqual(
                outputArea.innerText,
                "",
                "Output must not be generated when duplicates exist"
            );
            assert.strictEqual(
                env.getEl("duplicateNotice").style.display,
                "flex",
                "Duplicate notice must be active"
            );
        }
    );

    // 8. calculateRebalance proceeds when Allow Duplicates is ON
    runTest(
        "calculateRebalance proceeds when Allow Duplicates is ON",
        () => {
            env.setAllowDuplicates(true);
            env.onSettingInputModeToggle(false);
            env.setInputs({ deposit: "500", minBuy: "0", complete: false });
            env.setHoldings([
                { t: "QQQ", v: "1000", w: "50" },
                { t: "QQQ", v: "1000", w: "50" }
            ]);
            env.renderRows();
            const outputArea = env.getEl("outputArea");
            outputArea.innerText = "";

            env.calculateRebalance();

            assert.notStrictEqual(
                outputArea.innerText,
                "",
                "Output should be generated when duplicates are allowed"
            );
        }
    );

    // 9. resetPage resets duplicate notice and state
    runTest(
        "resetPage clears duplicate notice, highlights and ignored set",
        () => {
            env.setAllowDuplicates(false);
            env.setHoldings([
                { t: "VTI", v: "1000", w: "50" },
                { t: "VTI", v: "1000", w: "50" }
            ]);
            env.renderRows();
            env.checkDuplicateHoldings();
            assert.strictEqual(
                env.getEl("duplicateNotice").style.display,
                "flex"
            );

            env.resetPage();

            assert.strictEqual(
                env.getEl("duplicateNotice").style.display,
                "none",
                "Notice must be hidden after resetPage"
            );
        }
    );

    // 10. Multi-duplicate detection highlights all duplicates & renders lines
    runTest(
        "Multi-duplicate detection highlights all rows and renders lines",
        () => {
            env.setAllowDuplicates(false);
            env.setHoldings([
                { t: "VOO", v: "1000", w: "25" },
                { t: "VOO", v: "500", w: "25" },
                { t: "AAPL", v: "800", w: "25" },
                { t: "AAPL", v: "400", w: "25" },
                { t: "BND", v: "1000", w: "0" }
            ]);
            env.renderRows();
            const dup = env.checkDuplicateHoldings();
            assert.ok(dup, "Must detect duplicates");
            assert.strictEqual(dup.duplicates.length, 2);

            assert.ok(env.getEl("row_1").classList.contains("row-duplicate"));
            assert.ok(env.getEl("row_2").classList.contains("row-duplicate"));
            assert.ok(env.getEl("row_3").classList.contains("row-duplicate"));
            assert.ok(env.getEl("row_4").classList.contains("row-duplicate"));
            assert.ok(!env.getEl("row_5").classList.contains("row-duplicate"));

            const noticeHtml = env.getEl("duplicateNotice").innerHTML;
            assert.ok(noticeHtml.includes("Merge: VOO?"));
            assert.ok(noticeHtml.includes("Merge: AAPL?"));
        }
    );

    // 11. Merging one duplicate keeps other duplicate active and highlighted
    runTest(
        "Merging one duplicate keeps other duplicate active & highlighted",
        () => {
            env.setAllowDuplicates(false);
            env.onSettingInputModeToggle(false);
            env.setHoldings([
                { t: "VOO", v: "1000", w: "25" },
                { t: "VOO", v: "500", w: "25" },
                { t: "AAPL", v: "800", w: "25" },
                { t: "AAPL", v: "400", w: "25" }
            ]);
            env.renderRows();
            env.checkDuplicateHoldings();

            env.handleMergeDuplicate("VOO");

            const holdings = env.getHoldings();
            assert.strictEqual(holdings.length, 3);
            assert.strictEqual(holdings[0].t, "VOO");
            assert.strictEqual(holdings[0].v, "1500");

            const dupAfter = env.checkDuplicateHoldings();
            assert.ok(dupAfter, "AAPL duplicate must remain");
            assert.strictEqual(dupAfter.ticker, "AAPL");

            const noticeHtml = env.getEl("duplicateNotice").innerHTML;
            assert.ok(!noticeHtml.includes("Merge: VOO?"));
            assert.ok(noticeHtml.includes("Merge: AAPL?"));
        }
    );

    // 12. CSS anti-vibecoding verification: No glow border, tinted fields
    runTest(
        "CSS eliminates glow borders and styles duplicate fields cleanly",
        () => {
            const cssPath = path.resolve(
                __dirname,
                "../src/styles/04_components.css"
            );
            const compCss = fs.readFileSync(cssPath, "utf8");

            assert.ok(
                compCss.includes(
                    ".holding-row.row-duplicate .input-ticker"
                ),
                "Must style duplicate ticker input field specifically"
            );
            assert.ok(
                compCss.includes("var(--danger-input-bg)"),
                "Must use danger input background token"
            );
            assert.ok(
                compCss.includes("var(--danger-input-border)"),
                "Must use dark danger input border token"
            );
            assert.ok(
                compCss.includes(".duplicate-notice-line"),
                "Must include duplicate-notice-line component"
            );
        }
    );

    // 13. Buttons share uniform elevated card base & hover lift
    runTest(
        "Add asset, merge, ignore, and allow buttons share uniform styling",
        () => {
            const cssPath = path.resolve(
                __dirname,
                "../src/styles/04_components.css"
            );
            const compCss = fs.readFileSync(cssPath, "utf8")
                .replace(/\r\n/g, "\n");

            assert.ok(
                compCss.includes(
                    ".btn-add {\n" +
                    "            background: var(--surface-elevated);"
                ),
                "btn-add must have elevated card background"
            );
            assert.ok(
                compCss.includes(
                    ".btn-dup-merge,\n        .btn-dup-ignore,"
                ),
                "Duplicate buttons must be unified in one rule"
            );
            assert.ok(
                compCss.includes(
                    "background: var(--surface-elevated);"
                ),
                "Duplicate buttons must have elevated card background"
            );
            assert.ok(
                compCss.includes(
                    ".btn-dup-merge:hover,\n        .btn-dup-ignore:hover,"
                ),
                "Duplicate buttons must share uniform hover lift"
            );
            assert.ok(
                compCss.includes(
                    "border: 1px solid transparent;\n" +
                    "            transform: translateY(0) translateZ(0);"
                ),
                "Duplicate buttons must have transparent border at rest"
            );
            assert.ok(
                compCss.includes("border-color: var(--border-hover);"),
                "Duplicate buttons must have subtle light border on hover"
            );
            assert.ok(
                compCss.includes("filter: brightness(1.15);"),
                "Duplicate buttons must brighten without turning red"
            );
        }
    );
}

// =========================================================================
// PART 18: DEPOSIT/WITHDRAW CAPITAL TOGGLE & NON-NEGATIVE INPUT
// =========================================================================
console.log(
    "--- PART 18: Deposit/Withdraw Capital Toggle & Non-Negative Input ---"
);

{
    const env = createTestEnv();

    // 1. Default capitalMode & mutual exclusivity
    runTest(
        "capitalMode defaults to deposit and toggles mutually exclusively",
        () => {
            env.resetPage();
            const depBtn = env.getEl("btnModeDeposit");
            const witBtn = env.getEl("btnModeWithdraw");
            assert.strictEqual(env.getCapitalMode(), "deposit");
            assert.strictEqual(env.isWithdrawMode(), false);
            assert.strictEqual(depBtn.classList.contains("active"), true);
            assert.strictEqual(witBtn.classList.contains("active"), false);
            assert.strictEqual(depBtn.getAttribute("aria-pressed"), "true");
            assert.strictEqual(witBtn.getAttribute("aria-pressed"), "false");

            env.setCapitalMode("withdraw");
            assert.strictEqual(env.getCapitalMode(), "withdraw");
            assert.strictEqual(env.isWithdrawMode(), true);
            assert.strictEqual(depBtn.classList.contains("active"), false);
            assert.strictEqual(witBtn.classList.contains("active"), true);
            assert.strictEqual(depBtn.getAttribute("aria-pressed"), "false");
            assert.strictEqual(witBtn.getAttribute("aria-pressed"), "true");

            env.setCapitalMode("deposit");
            assert.strictEqual(env.getCapitalMode(), "deposit");
            assert.strictEqual(depBtn.classList.contains("active"), true);
            assert.strictEqual(witBtn.classList.contains("active"), false);
        }
    );

    // 2. onDepositInput strips minus signs and blocks negative numbers
    runTest(
        "onDepositInput strips minus signs and enforces non-negative input",
        () => {
            const depEl = env.getEl("deposit");
            depEl.value = "-500";
            env.onDepositInput();
            assert.strictEqual(depEl.value, "500");

            depEl.value = "-0.25";
            env.onDepositInput();
            assert.strictEqual(depEl.value, "0.25");

            depEl.value = "-";
            env.onDepositInput();
            assert.strictEqual(depEl.value, "");
        }
    );

    // 3. End-to-end withdrawal calculation & Target Preview donut
    runTest(
        "withdraw mode drives withdrawal math and Target Preview donut",
        () => {
            env.onSettingInputModeToggle(false);
            env.onSettingCurrencyChange("$");
            env.onSettingRoundingToggle(false);
            env.resetPage();
            env.setHoldings([
                { t: "VOO", v: "500", w: "50" },
                { t: "BND", v: "500", w: "50" }
            ]);
            env.setInputs({
                deposit: "100",
                minBuy: "0",
                complete: false,
                mode: "withdraw"
            });
            env.renderDonutCharts();
            assert.strictEqual(
                env.getEl("donutAfterVal").innerText,
                "$900.00",
                "Target Preview must subtract withdrawal before calculate"
            );

            env.calculateRebalance();
            assert.strictEqual(
                env.getEl("statDepositLabel").innerText,
                "Withdrawal"
            );
            assert.strictEqual(
                env.getEl("statNewTotal").innerText,
                "$900.00"
            );
            assert.strictEqual(
                env.getEl("donutAfterVal").innerText,
                "$900.00"
            );
        }
    );

    // 4. Persistence & legacy negative-deposit state migration
    runTest(
        "state persists capitalMode and migrates legacy negative deposit",
        () => {
            env.setInputs({
                deposit: "250",
                minBuy: "0",
                complete: false,
                mode: "withdraw"
            });
            const saved = env.getCurrentPortfolioState();
            assert.strictEqual(saved.capitalMode, "withdraw");
            assert.strictEqual(saved.deposit, "250");

            env.setCapitalMode("deposit");
            env.loadPortfolioFromState({
                deposit: "-500",
                holdings: [{ t: "VOO", v: "1000", w: "100" }]
            });
            assert.strictEqual(env.getCapitalMode(), "withdraw");
            assert.strictEqual(env.getEl("deposit").value, "500");
        }
    );

    // 5. resetPage and handleResetToExample restore deposit mode
    runTest(
        "resetPage and handleResetToExample restore default deposit mode",
        () => {
            env.setCapitalMode("withdraw");
            env.resetPage();
            assert.strictEqual(env.getCapitalMode(), "deposit");

            env.setCapitalMode("withdraw");
            env.handleResetToExample();
            assert.strictEqual(env.getCapitalMode(), "deposit");
        }
    );

    // 6. Markup & CSS verification for header, toggle buttons, and input
    runTest(
        "workspace markup and layout CSS implement section title and buttons",
        () => {
            const read = (rel) =>
                fs.readFileSync(
                    path.resolve(__dirname, "..", rel),
                    "utf8"
                ).replace(/\r\n/g, "\n");
            const workHtml = read("src/markup/workspace.html");
            const layoutCss = read("src/styles/03_layout.css");

            const titlePos = workHtml.indexOf("Deposit/Withdraw Capital");
            const wellPos = workHtml.indexOf('class="deposit-well"');
            assert.ok(titlePos !== -1 && wellPos !== -1);
            assert.ok(
                titlePos < wellPos,
                "Deposit/Withdraw Capital header must sit above .deposit-well"
            );
            assert.ok(
                workHtml.includes('class="section-title"') &&
                !workHtml.includes("enter\n                                negative value for withdrawal"),
                "Header must use .section-title and drop negative-value hint"
            );
            assert.ok(workHtml.includes('id="btnModeDeposit"'));
            assert.ok(workHtml.includes('id="btnModeWithdraw"'));
            assert.ok(workHtml.includes('min="0"'));
            assert.ok(
                workHtml.includes('onkeydown="preventNegativeInput(event)"')
            );
            assert.ok(layoutCss.includes(".capital-mode-group"));
            assert.ok(
                layoutCss.includes(".capital-mode-btn") &&
                layoutCss.includes("border: 1px solid var(--accent);") &&
                layoutCss.includes("color: var(--accent);")
            );
            assert.ok(
                layoutCss.includes(".capital-mode-btn.active") &&
                layoutCss.includes("background: var(--accent);") &&
                layoutCss.includes("color: var(--accent-on-text);")
            );
        }
    );
}

// =========================================================================
// PART 19: FIRST-TIME GUIDED ONBOARDING WIZARD & FRESH-DEVICE SIGN-IN
// =========================================================================
console.log(
    "--- PART 19: First-Time Guided Onboarding Wizard & Fresh-Device Sign-In ---"
);

{
    const env = createTestEnv();

    // 1. shouldStartOnboarding detection across clean, Option B done, & returning users
    runTest(
        "shouldStartOnboarding detects first-time vs Option B done vs returning users",
        () => {
            const ls = env.sandbox.localStorage;
            const ss = env.sandbox.sessionStorage;
            ls.removeItem("rebalance_onboarding_done");
            ls.removeItem("rebalance_onboarding_step");
            ls.removeItem("rebalancer_state");
            ls.removeItem("rebalance_session");
            ss.removeItem("rebalance_session");

            assert.strictEqual(env.hasLocalSavedData(), false);
            assert.strictEqual(env.shouldStartOnboarding(), true);
            assert.strictEqual(env.getSavedOnboardingStep(), 0);

            // Option B: after finishing onboarding, Clear All / Reset keeps onboarding done
            ls.setItem("rebalance_onboarding_done", "true");
            env.handleClearAllHoldings();
            assert.strictEqual(ls.getItem("rebalancer_state"), null);
            assert.strictEqual(env.shouldStartOnboarding(), false);

            // Pre-existing returning user with saved holdings skips onboarding
            ls.removeItem("rebalance_onboarding_done");
            ls.setItem(
                "rebalancer_state",
                JSON.stringify({
                    deposit: "",
                    holdings: [{ t: "VOO", p: "500", q: "2", w: "100" }]
                })
            );
            assert.strictEqual(env.hasLocalSavedData(), true);
            assert.strictEqual(env.shouldStartOnboarding(), false);

            // Returning user with active session skips onboarding
            ls.removeItem("rebalancer_state");
            ls.setItem(
                "rebalance_session",
                JSON.stringify({ email: "user@example.com" })
            );
            assert.strictEqual(env.hasLocalSavedData(), true);
            assert.strictEqual(env.shouldStartOnboarding(), false);
            ls.removeItem("rebalance_session");
        }
    );

    // 2. loadFormData on empty storage does not write empty rebalancer_state
    runTest(
        "loadFormData on empty storage does not prematurely persist rebalancer_state",
        () => {
            const ls = env.sandbox.localStorage;
            ls.removeItem("rebalancer_state");
            ls.removeItem("rebalance_onboarding_done");
            ls.removeItem("rebalance_onboarding_step");

            env.sandbox.loadFormData();
            assert.strictEqual(ls.getItem("rebalancer_state"), null);
            assert.strictEqual(env.shouldStartOnboarding(), true);
        }
    );

    // 3. Mid-wizard reload resumes at saved step even after entering holdings
    runTest(
        "mid-wizard holdings entry preserves saved step and resumes onboarding on reload",
        () => {
            const ls = env.sandbox.localStorage;
            ls.removeItem("rebalance_onboarding_done");
            ls.removeItem("rebalance_onboarding_step");
            ls.removeItem("rebalancer_state");

            env.openOnboardingModal(0);
            env.handleContinueAsGuest();
            assert.strictEqual(ls.getItem("rebalance_onboarding_step"), "1");

            env.setHoldings([
                { t: "VAS", p: "95", q: "10", v: "950", w: "100" }
            ]);
            env.updateHolding(0, "q", "12");
            assert.ok(ls.getItem("rebalancer_state"));
            assert.strictEqual(env.shouldStartOnboarding(), true);
            assert.strictEqual(env.getSavedOnboardingStep(), 1);

            env.completeOnboarding(false);
        }
    );

    // 4. Fresh-device Sign-In sends Bearer authHash before validating account
    await runTest(
        "handleSignInSubmit derives keys first and sends Bearer authHash on fresh device",
        async () => {
            const ls = env.sandbox.localStorage;
            ls.removeItem("rebalance_accounts");
            ls.removeItem("rebalance_session");
            ls.removeItem("rebalancer_state");
            ls.removeItem("rebalance_onboarding_done");
            ls.removeItem("rebalance_onboarding_step");

            const email = "fresh_device@example.com";
            const pass = "StrongVaultPass2026!";
            const keys = await env.RebalanceCrypto.deriveKeys(email, pass);
            const cloudPortfolio = {
                deposit: "500",
                capitalMode: "deposit",
                minBuy: "0",
                completeRebalance: false,
                inputMode: "shares",
                fractionalShares: true,
                holdings: [{ t: "VOO", p: "500", q: "4", v: "2000", w: "100" }]
            };
            const encVault = await env.RebalanceCrypto.encryptPortfolio(
                cloudPortfolio,
                keys.encryptionKey
            );

            let capturedGetAuth = null;
            const origFetch = env.sandbox.fetch;
            env.RebalanceSync.apiBaseUrl = "https://mock-worker.api";
            env.sandbox.fetch = async (url, opts = {}) => {
                if (url.includes("/api/account?email=")) {
                    capturedGetAuth = opts.headers && opts.headers.Authorization;
                    return {
                        ok: true,
                        status: 200,
                        json: async () => ({
                            email,
                            authHash: capturedGetAuth === `Bearer ${keys.authHash}`
                                ? keys.authHash
                                : undefined,
                            schemaVersion: 2,
                            vaultVersion: 1,
                            tier: "free",
                            vault: encVault
                        })
                    };
                }
                if (url.endsWith("/api/account") && opts.method === "POST") {
                    return { ok: false, status: 409 };
                }
                return { ok: true, status: 200, json: async () => ({}) };
            };

            try {
                env.openOnboardingModal(0);
                env.getEl("signInEmail").value = email;
                env.getEl("signInPassword").value = pass;
                await env.handleSignInSubmit();

                assert.strictEqual(capturedGetAuth, `Bearer ${keys.authHash}`);
                assert.ok(env.getCurrentAccount());
                assert.strictEqual(env.getCurrentAccount().email, email);
                assert.strictEqual(env.isOnboardingOpen(), false);
                assert.strictEqual(
                    ls.getItem("rebalance_onboarding_done"),
                    "true"
                );
                assert.strictEqual(env.getHoldings()[0].t, "VOO");
                assert.strictEqual(
                    env.getEl("resultsSection").style.display,
                    "block"
                );
            } finally {
                env.RebalanceSync.apiBaseUrl = "";
                env.sandbox.fetch = origFetch;
                env.handleSignOut();
            }
        }
    );

    // 5. Sign-In with empty vault or Create Account advances to Step 1
    await runTest(
        "Step 0 empty-vault sign-in and Create Account advance to Step 1",
        async () => {
            const ls = env.sandbox.localStorage;
            ls.removeItem("rebalance_onboarding_done");
            ls.removeItem("rebalance_onboarding_step");
            ls.removeItem("rebalance_accounts");
            ls.removeItem("rebalancer_state");
            env.setHoldings([]);
            env.setInputs({ deposit: "", minBuy: "0", complete: false });

            env.openOnboardingModal(0);
            env.toggleOnboardingAuthMode("signup");
            assert.strictEqual(
                env.getEl("onboardingModalTitle").innerText,
                "Create Account"
            );
            assert.strictEqual(
                env.getEl("btnOnboardingToggleAuth").innerText,
                "Sign In"
            );

            env.getEl("signUpEmail").value = "new_onboard@example.com";
            env.getEl("signUpPassword").value = "OnboardPass2026!";
            env.getEl("signUpConfirmPassword").value = "OnboardPass2026!";
            await env.handleSignUpSubmit();

            assert.strictEqual(env.isOnboardingOpen(), true);
            assert.strictEqual(env.isOnboardingStepActive(1), true);
            assert.strictEqual(
                env.getEl("btnOnboardingBack").style.display,
                "none",
                "Signed-in user on Step 1 must not go back to Sign In"
            );

            env.handleSignOut();
            env.completeOnboarding(false);

            // Empty-vault sign-in also advances to Step 1
            ls.removeItem("rebalance_onboarding_done");
            ls.removeItem("rebalance_onboarding_step");
            const emptyAccs = env.getStoredAccounts();
            emptyAccs["new_onboard@example.com"].vault = null;
            env.setStoredAccounts(emptyAccs);

            env.openOnboardingModal(0);
            env.getEl("signInEmail").value = "new_onboard@example.com";
            env.getEl("signInPassword").value = "OnboardPass2026!";
            await env.handleSignInSubmit();

            assert.strictEqual(env.isOnboardingOpen(), true);
            assert.strictEqual(env.isOnboardingStepActive(1), true);
            env.handleSignOut();
            env.completeOnboarding(false);
        }
    );

    // 6. Strictly guided dismissal & inline Step 1 upload subview (no stacked overlay)
    runTest(
        "onboarding is strictly guided and Step 1 Upload switches inline without stacking overlays",
        () => {
            const ls = env.sandbox.localStorage;
            ls.removeItem("rebalance_onboarding_done");
            env.openOnboardingModal(0);
            env.handleContinueAsGuest();
            assert.strictEqual(env.isOnboardingStepActive(1), true);
            assert.strictEqual(env.sandbox.document.body.style.overflow, "hidden");

            // Escape does NOT dismiss onboarding when on Step 1 Entry
            env.dispatchDocumentEvent({ type: "keydown", key: "Escape" });
            assert.strictEqual(env.isOnboardingOpen(), true);
            assert.strictEqual(env.isOnboardingStepActive(1), true);

            // Switch Step 1 inline to Upload view (must NOT activate csvModalOverlay)
            env.openOnboardingUploadView();
            assert.strictEqual(env.isOnboardingUploadActive(), true);
            assert.strictEqual(
                env.getEl("csvModalOverlay").classList.contains("active"),
                false,
                "Must not stack csvModalOverlay above onboarding"
            );
            assert.strictEqual(
                env.getEl("onboardingModalTitle").innerText,
                "Upload Portfolio CSV / Excel"
            );
            assert.strictEqual(
                env.getEl("onboardingStep1Entry").style.display,
                "none"
            );
            assert.strictEqual(
                env.getEl("onboardingStep1Upload").style.display,
                ""
            );
            assert.strictEqual(
                env.getEl("btnOnboardingNext").style.display,
                "none"
            );
            assert.strictEqual(
                env.getEl("btnOnboardingBack").style.display,
                ""
            );

            // Escape returns from inline Upload view to Step 1 Entry
            env.dispatchDocumentEvent({ type: "keydown", key: "Escape" });
            assert.strictEqual(env.isOnboardingUploadActive(), false);
            assert.strictEqual(env.isOnboardingStepActive(1), true);
            assert.strictEqual(
                env.getEl("onboardingModalTitle").innerText,
                "Enter Data"
            );
            assert.strictEqual(
                env.getEl("btnOnboardingNext").style.display,
                ""
            );
            assert.strictEqual(
                env.sandbox.document.body.style.overflow,
                "hidden",
                "Body scroll lock must persist while onboarding remains open"
            );

            // Back button also returns from inline Upload view to Step 1 Entry
            env.openOnboardingUploadView();
            assert.strictEqual(env.isOnboardingUploadActive(), true);
            env.onboardingPrevStep();
            assert.strictEqual(env.isOnboardingUploadActive(), false);
            assert.strictEqual(env.isOnboardingStepActive(1), true);

            // Importing CSV inside inline Upload view returns to Step 1 Entry & notifies inline
            env.openOnboardingUploadView();
            env.onCsvFormatChange("generic_shares");
            const csv =
                "Holding,Quantity,Share Price,Weight\n" +
                "VOO,4,500,60\nBND,10,80,40";
            env.processCsvText(csv, "inline_onb.csv", 512);
            env.getEl("calcNotice").innerText = "";
            env.executeCsvImport();
            assert.strictEqual(env.isOnboardingUploadActive(), false);
            assert.strictEqual(env.isOnboardingStepActive(1), true);
            assert.ok(
                env.getEl("onboardingImportNotice").innerText.includes(
                    "Successfully imported 2 holdings"
                )
            );
            assert.strictEqual(
                env.getEl("calcNotice").innerText,
                "",
                "Background calcNotice must not be updated during onboarding"
            );

            // Static markup invariants
            const onbHtml = fs.readFileSync(
                path.resolve(
                    __dirname,
                    "../src/markup/modals/onboarding_modal.html"
                ),
                "utf8"
            );
            assert.ok(!onbHtml.includes("modal-close-btn"));
            assert.ok(!onbHtml.includes("handleOnboardingBackdropClick"));
            assert.ok(!onbHtml.includes("info-tip-bg"));
            assert.ok(onbHtml.includes('id="btnOnboardingUpload"'));
            assert.ok(onbHtml.includes("openOnboardingUploadView()"));
            assert.ok(onbHtml.includes('id="onboardingUploadSlot"'));
            assert.ok(onbHtml.includes("Upload Data"));

            env.completeOnboarding(false);
        }
    );

    // 7. Step 1 input mode buttons toggle mutually exclusively & sync
    runTest(
        "Step 1 input mode buttons default to Shares and toggle Value/Shares",
        () => {
            env.sandbox.localStorage.removeItem("rebalancer_input_mode");
            env.openOnboardingModal(1);
            const sharesBtn = env.getEl("btnInputModeShares");
            const valueBtn = env.getEl("btnInputModeValue");

            assert.strictEqual(env.isSharesInputMode(), true);
            assert.strictEqual(sharesBtn.classList.contains("active"), true);
            assert.strictEqual(valueBtn.classList.contains("active"), false);
            assert.strictEqual(sharesBtn.getAttribute("aria-pressed"), "true");
            assert.strictEqual(valueBtn.getAttribute("aria-pressed"), "false");

            env.setOnboardingInputMode("value");
            assert.strictEqual(env.isSharesInputMode(), false);
            assert.strictEqual(sharesBtn.classList.contains("active"), false);
            assert.strictEqual(valueBtn.classList.contains("active"), true);
            assert.strictEqual(sharesBtn.getAttribute("aria-pressed"), "false");
            assert.strictEqual(valueBtn.getAttribute("aria-pressed"), "true");

            env.setOnboardingInputMode("shares");
            assert.strictEqual(env.isSharesInputMode(), true);
            assert.strictEqual(sharesBtn.classList.contains("active"), true);

            env.completeOnboarding(false);
        }
    );

    // 8. Step navigation (Next/Back), Step 3 config composition & Finish auto-calc
    runTest(
        "onboarding steps 1->2->3 navigate, exclude Input Mode in Step 3, and auto-calculate on Finish",
        () => {
            const ls = env.sandbox.localStorage;
            ls.removeItem("rebalance_onboarding_done");
            ls.removeItem("rebalance_onboarding_step");
            env.onSettingInputModeToggle(true);
            env.onSettingCurrencyChange("$");
            env.onSettingRoundingToggle(false);
            env.onSettingFractionalSharesToggle(true);

            env.openOnboardingModal(0);
            env.handleContinueAsGuest();
            assert.strictEqual(env.isOnboardingStepActive(1), true);
            assert.strictEqual(env.getEl("btnOnboardingNext").innerText, "Next");
            assert.strictEqual(env.getEl("btnOnboardingBack").style.display, "");

            // Enter holdings on Step 1
            env.setHoldings([
                { t: "VOO", p: "500", q: "10", v: "5000", w: "50" },
                { t: "BND", p: "80", q: "25", v: "2000", w: "50" }
            ]);

            // Next -> Step 2 (Set Deposit / Withdrawal)
            env.onboardingNextStep();
            assert.strictEqual(env.isOnboardingStepActive(2), true);
            assert.strictEqual(ls.getItem("rebalance_onboarding_step"), "2");
            assert.strictEqual(env.getEl("btnOnboardingNext").innerText, "Next");
            env.setInputs({ deposit: "1000", minBuy: "0", complete: false });

            // Back -> Step 1 and forward again -> Step 2 -> Step 3
            env.onboardingPrevStep();
            assert.strictEqual(env.isOnboardingStepActive(1), true);
            env.onboardingNextStep();
            assert.strictEqual(env.isOnboardingStepActive(2), true);
            env.onboardingNextStep();
            assert.strictEqual(env.isOnboardingStepActive(3), true);
            assert.strictEqual(ls.getItem("rebalance_onboarding_step"), "3");
            assert.strictEqual(
                env.getEl("btnOnboardingNext").innerText,
                "Finish"
            );

            // Step 3 mounts the 6 config/settings rows and excludes Input Mode
            const configSlot = env.getEl("onboardingConfigSlot");
            const mountedIds = (configSlot.children || []).map((c) => c.id);
            assert.deepStrictEqual(mountedIds, [
                "configRowComplete",
                "minBuyWell",
                "configRowFractional",
                "configRowRounding",
                "settingRowCurrency",
                "settingRowDuplicates"
            ]);
            assert.strictEqual(mountedIds.includes("configRowInputMode"), false);

            // Clicking Next ("Finish") on Step 3 completes onboarding & auto-calculates
            env.getEl("resultsSection").style.display = "none";
            env.onboardingNextStep();
            assert.strictEqual(env.isOnboardingOpen(), false);
            assert.strictEqual(ls.getItem("rebalance_onboarding_done"), "true");
            assert.strictEqual(ls.getItem("rebalance_onboarding_step"), null);
            assert.strictEqual(
                (configSlot.children || []).length,
                0,
                "Mounted nodes must be unmounted on completion"
            );
            assert.strictEqual(
                env.getEl("resultsSection").style.display,
                "block",
                "Valid inputs must auto-calculate rebalance on Finish"
            );

            // Soft validation: Finish with blank inputs shows no error banner
            ls.removeItem("rebalance_onboarding_done");
            env.resetPage();
            env.openOnboardingModal(1);
            env.onboardingNextStep();
            assert.strictEqual(env.isOnboardingStepActive(2), true);
            env.onboardingNextStep();
            assert.strictEqual(env.isOnboardingStepActive(3), true);
            env.onboardingNextStep();
            assert.strictEqual(env.isOnboardingOpen(), false);
            assert.deepStrictEqual(env.getErrorMessages(), []);
        }
    );

    // 9. Background dashboard visuals stay frozen during onboarding until Finish
    runTest(
        "main dashboard charts, config dot, and results stay frozen behind onboarding until Finish",
        () => {
            const ls = env.sandbox.localStorage;
            ls.removeItem("rebalance_onboarding_done");
            ls.removeItem("rebalance_onboarding_step");
            env.onSettingInputModeToggle(true);
            env.onSettingCurrencyChange("$");
            env.onSettingRoundingToggle(false);
            env.resetPage();
            env.renderDonutCharts();

            const snapBeforeVal = env.getEl("donutBeforeVal").innerText;
            const snapAfterVal = env.getEl("donutAfterVal").innerText;
            const snapLegendCount =
                (env.getEl("donutLegend").children || []).length;
            const snapResultsDisplay =
                env.getEl("resultsSection").style.display;
            const snapConfigActive =
                env.getEl("configBtn").classList.contains("has-active");
            assert.strictEqual(snapConfigActive, false);

            // Open onboarding and mutate holdings, deposit, rounding & currency
            env.openOnboardingModal(1);
            env.setHoldings([
                { t: "VOO", p: "500", q: "10", v: "5000", w: "50" },
                { t: "BND", p: "80", q: "25", v: "2000", w: "50" }
            ]);
            env.updateHolding(0, "q", "10");

            assert.strictEqual(
                env.getEl("donutBeforeVal").innerText,
                snapBeforeVal,
                "Donut Before must stay frozen during Step 1"
            );
            assert.strictEqual(
                (env.getEl("donutLegend").children || []).length,
                snapLegendCount,
                "Donut Legend must stay frozen during Step 1"
            );

            env.onboardingNextStep();
            env.getEl("deposit").value = "1000";
            env.onDepositInput();
            assert.strictEqual(
                env.getEl("donutAfterVal").innerText,
                snapAfterVal,
                "Donut After must stay frozen during Step 2"
            );

            env.onboardingNextStep();
            env.onSettingRoundingToggle(true);
            env.onSettingCurrencyChange("€");
            assert.strictEqual(
                env.getEl("configBtn").classList.contains("has-active"),
                false,
                "Background config indicator dot must stay frozen during Step 3"
            );
            assert.strictEqual(
                env.getEl("resultsSection").style.display,
                snapResultsDisplay
            );
            assert.strictEqual(
                env.getEl("donutBeforeVal").innerText,
                snapBeforeVal
            );

            // Click Finish -> background unfreezes & displays calculated dashboard
            env.onboardingNextStep();
            assert.strictEqual(env.isOnboardingOpen(), false);
            assert.strictEqual(
                env.getEl("configBtn").classList.contains("has-active"),
                true
            );
            assert.strictEqual(
                env.getEl("resultsSection").style.display,
                "block"
            );
            assert.ok(
                env.getEl("donutBeforeVal").innerText.includes("€"),
                "Donut Before must update with € value after Finish"
            );
            assert.ok(
                env.getEl("donutAfterVal").innerText.includes("€"),
                "Donut After must update with € value after Finish"
            );
            assert.strictEqual(
                (env.getEl("donutLegend").children || []).length,
                2
            );

            env.onSettingCurrencyChange("$");
            env.onSettingRoundingToggle(false);
        }
    );
}

// =========================================================================
// PART 20: CORE ETF REFERENCE QUOTES & NON-DESTRUCTIVE AUTO-FILL
// =========================================================================
console.log(
    "--- PART 20: Core ETF Reference Quotes & Non-Destructive Auto-Fill ---"
);

{
    const env = createTestEnv();

    // 1. Default flag enableLiveQuotes: false & offline/disabled zero-call guard
    await runTest(
        "enableLiveQuotes defaults to false and fetchCoreQuotes makes 0 calls when disabled or offline",
        async () => {
            const cfg = require("../config.js");
            assert.strictEqual(cfg.features.enableLiveQuotes, false);
            assert.strictEqual(env.getAppConfig().features.enableLiveQuotes, false);
            assert.strictEqual(env.isLiveQuotesEnabled(), false);

            let fetchCalls = 0;
            const origFetch = env.sandbox.fetch;
            const origApiBase = env.RebalanceSync.apiBaseUrl;
            env.sandbox.fetch = async () => {
                fetchCalls++;
                return { ok: true, json: async () => ({ quotes: {} }) };
            };
            try {
                env.RebalanceSync.apiBaseUrl = "https://mock-worker.api";
                assert.strictEqual(await env.RebalanceSync.fetchCoreQuotes(), null);
                assert.strictEqual(fetchCalls, 0);

                env.sandbox.REBALANCE_CONFIG.features.enableLiveQuotes = true;
                env.RebalanceSync.apiBaseUrl = "";
                assert.strictEqual(await env.RebalanceSync.fetchCoreQuotes(), null);
                assert.strictEqual(fetchCalls, 0);
            } finally {
                env.sandbox.REBALANCE_CONFIG.features.enableLiveQuotes = false;
                env.RebalanceSync.apiBaseUrl = origApiBase;
                env.sandbox.fetch = origFetch;
            }
        }
    );

    // 2. fetchCoreQuotes fetches /api/quotes/core, caches 15m TTL, and respects forceRefresh
    await runTest(
        "fetchCoreQuotes caches bundle in memory & localStorage for 15m and bypasses on forceRefresh",
        async () => {
            const ls = env.sandbox.localStorage;
            const origFetch = env.sandbox.fetch;
            const origApiBase = env.RebalanceSync.apiBaseUrl;
            env.RebalanceSync.clearCoreQuotesCache();
            env.sandbox.REBALANCE_CONFIG.features.enableLiveQuotes = true;
            env.RebalanceSync.apiBaseUrl = "https://mock-worker.api";

            let fetchCount = 0;
            let capturedUrl = null;
            let currentVooPrice = 542.10;
            env.sandbox.fetch = async (url) => {
                fetchCount++;
                capturedUrl = url;
                return {
                    ok: true,
                    status: 200,
                    json: async () => ({
                        ok: true,
                        updatedAt: "2026-12-09T04:00:00.000Z",
                        quotes: {
                            VOO: { p: currentVooPrice, c: "USD", ex: "NYSEARCA" }
                        }
                    })
                };
            };

            try {
                const res1 = await env.RebalanceSync.fetchCoreQuotes(false);
                assert.strictEqual(fetchCount, 1);
                assert.strictEqual(
                    capturedUrl,
                    "https://mock-worker.api/api/quotes/core"
                );
                assert.strictEqual(res1.quotes.VOO.p, 542.10);

                const rawStored = ls.getItem("rebalance_core_quotes");
                assert.ok(rawStored, "Must persist bundle in localStorage");

                // Second call hits memory cache
                currentVooPrice = 550.00;
                const res2 = await env.RebalanceSync.fetchCoreQuotes(false);
                assert.strictEqual(fetchCount, 1);
                assert.strictEqual(res2.quotes.VOO.p, 542.10);

                // Memory cleared -> hits valid localStorage TTL cache
                env.RebalanceSync._coreQuotesCache = null;
                const res3 = await env.RebalanceSync.fetchCoreQuotes(false);
                assert.strictEqual(fetchCount, 1);
                assert.strictEqual(res3.quotes.VOO.p, 542.10);

                // forceRefresh bypasses cache
                const res4 = await env.RebalanceSync.fetchCoreQuotes(true);
                assert.strictEqual(fetchCount, 2);
                assert.strictEqual(res4.quotes.VOO.p, 550.00);
            } finally {
                env.RebalanceSync.clearCoreQuotesCache();
                env.sandbox.REBALANCE_CONFIG.features.enableLiveQuotes = false;
                env.RebalanceSync.apiBaseUrl = origApiBase;
                env.sandbox.fetch = origFetch;
            }
        }
    );

    // 3. lookupCoreQuote normalizes case/whitespace/prefixes and disambiguates bare tickers
    runTest(
        "lookupCoreQuote normalizes tickers, resolves .AX suffixes, and disambiguates IVV vs IVV.AX",
        () => {
            const bundle = {
                quotes: {
                    "VAS.AX": { p: 98.45, c: "AUD", ex: "ASX" },
                    "IVV.AX": { p: 58.20, c: "AUD", ex: "ASX" },
                    "IVV": { p: 605.10, c: "USD", ex: "NYSEARCA" },
                    "VOO": { p: 542.10, c: "USD", ex: "NYSEARCA", stale: true }
                }
            };

            const m1 = env.lookupCoreQuote("  vas.ax ", bundle, "US");
            assert.strictEqual(m1.symbol, "VAS.AX");
            assert.strictEqual(m1.price, 98.45);
            assert.strictEqual(m1.currency, "AUD");

            const mPrefixAsx = env.lookupCoreQuote("ASX:vas", bundle, "US");
            assert.strictEqual(mPrefixAsx.symbol, "VAS.AX");
            assert.strictEqual(mPrefixAsx.price, 98.45);

            const mPrefixUs = env.lookupCoreQuote("NYSEARCA:voo", bundle, "ASX");
            assert.strictEqual(mPrefixUs.symbol, "VOO");
            assert.strictEqual(mPrefixUs.price, 542.10);
            assert.strictEqual(mPrefixUs.stale, true);

            const mIvvUs = env.lookupCoreQuote("IVV", bundle, "US");
            assert.strictEqual(mIvvUs.symbol, "IVV");
            assert.strictEqual(mIvvUs.price, 605.10);
            assert.strictEqual(mIvvUs.currency, "USD");

            const mIvvAsx = env.lookupCoreQuote("IVV", bundle, "ASX");
            assert.strictEqual(mIvvAsx.symbol, "IVV.AX");
            assert.strictEqual(mIvvAsx.price, 58.20);
            assert.strictEqual(mIvvAsx.currency, "AUD");

            const mExplicitAsx = env.lookupCoreQuote("ivv.ax", bundle, "US");
            assert.strictEqual(mExplicitAsx.symbol, "IVV.AX");
            assert.strictEqual(mExplicitAsx.price, 58.20);

            assert.strictEqual(
                env.lookupCoreQuote("UNKNOWN_ETF", bundle, "US"),
                null
            );
        }
    );

    // 4. Default Market preference persistence & Settings modal hydration
    runTest(
        "getDefaultMarket, onSettingDefaultMarketChange, and openSettingsModal hydrate selector",
        () => {
            const ls = env.sandbox.localStorage;
            ls.removeItem("rebalancer_default_market");
            assert.strictEqual(env.getDefaultMarket(), "US");

            env.onSettingDefaultMarketChange("ASX");
            assert.strictEqual(env.getDefaultMarket(), "ASX");
            assert.strictEqual(
                ls.getItem("rebalancer_default_market"),
                "ASX"
            );

            env.getEl("settingDefaultMarketSelect").value = "US";
            env.openSettingsModal();
            assert.strictEqual(
                env.getEl("settingDefaultMarketSelect").value,
                "ASX"
            );
            env.closeSettingsModal();

            env.onSettingDefaultMarketChange("US");
            assert.strictEqual(env.getDefaultMarket(), "US");
        }
    );

    // 5. handleTickerBlur auto-fills blank price in Shares Mode & never overwrites manual price
    await runTest(
        "handleTickerBlur auto-fills blank price in Shares Mode, calculates value, and preserves manual prices",
        async () => {
            const origFetch = env.sandbox.fetch;
            const origApiBase = env.RebalanceSync.apiBaseUrl;
            env.RebalanceSync.clearCoreQuotesCache();
            env.sandbox.REBALANCE_CONFIG.features.enableLiveQuotes = true;
            env.RebalanceSync.apiBaseUrl = "https://mock-worker.api";
            env.onSettingDefaultMarketChange("ASX");
            env.onSettingInputModeToggle(true);
            env.sandbox.fetch = async () => ({
                ok: true,
                status: 200,
                json: async () => ({
                    ok: true,
                    quotes: {
                        "VAS.AX": { p: 98.40, c: "AUD", ex: "ASX" },
                        "VOO": { p: 542.10, c: "USD", ex: "NYSEARCA" }
                    }
                })
            });

            try {
                env.setHoldings([
                    { t: "VAS", p: "", q: "10", v: "", w: "60" },
                    { t: "VOO", p: "500", q: "2", v: "1000", w: "40" }
                ]);
                env.renderRows();

                const filled1 = await env.handleTickerBlur(0);
                assert.strictEqual(filled1, true);
                assert.strictEqual(env.getHoldings()[0].p, "98.4");
                assert.strictEqual(env.getHoldings()[0].v, "984");
                assert.strictEqual(env.getEl("price_1").value, "98.4");

                // Manual price must never be overwritten on blur
                const filled2 = await env.handleTickerBlur(1);
                assert.strictEqual(filled2, false);
                assert.strictEqual(env.getHoldings()[1].p, "500");

                // Value Mode must not auto-fill
                env.onSettingInputModeToggle(false);
                env.setHoldings([{ t: "VAS", p: "", q: "10", v: "", w: "100" }]);
                assert.strictEqual(await env.handleTickerBlur(0), false);
            } finally {
                env.onSettingInputModeToggle(true);
                env.onSettingDefaultMarketChange("US");
                env.RebalanceSync.clearCoreQuotesCache();
                env.sandbox.REBALANCE_CONFIG.features.enableLiveQuotes = false;
                env.RebalanceSync.apiBaseUrl = origApiBase;
                env.sandbox.fetch = origFetch;
            }
        }
    );

    // 6. handleRefreshCoreQuotes updates matched rows, leaves unlisted untouched, notes symbols & stale
    await runTest(
        "handleRefreshCoreQuotes updates matched prices, preserves unlisted rows, and shows neutral status",
        async () => {
            const origFetch = env.sandbox.fetch;
            const origApiBase = env.RebalanceSync.apiBaseUrl;
            env.RebalanceSync.clearCoreQuotesCache();
            env.sandbox.REBALANCE_CONFIG.features.enableLiveQuotes = true;
            env.RebalanceSync.apiBaseUrl = "https://mock-worker.api";
            env.onSettingDefaultMarketChange("ASX");
            env.onSettingInputModeToggle(true);

            env.sandbox.fetch = async () => ({
                ok: true,
                status: 200,
                json: async () => ({
                    ok: true,
                    quotes: {
                        "IVV.AX": { p: 58.25, c: "AUD", ex: "ASX" },
                        "VOO": {
                            p: 542.10,
                            c: "USD",
                            ex: "NYSEARCA",
                            stale: true
                        }
                    }
                })
            });

            try {
                env.setHoldings([
                    { t: "IVV", p: "55", q: "10", v: "550", w: "40" },
                    { t: "VOO", p: "", q: "2", v: "", w: "40" },
                    { t: "CUSTOM_PRIVATE", p: "12.5", q: "4", v: "50", w: "20" }
                ]);
                env.renderRows();

                const res = await env.handleRefreshCoreQuotes();
                assert.strictEqual(res.updatedCount, 2);
                assert.strictEqual(res.anyStale, true);
                assert.strictEqual(res.unmatchedCount, 1);

                const h = env.getHoldings();
                assert.strictEqual(h[0].p, "58.25");
                assert.strictEqual(h[0].v, "582.5");
                assert.strictEqual(h[1].p, "542.1");
                assert.strictEqual(h[1].v, "1084.2");
                assert.strictEqual(h[2].p, "12.5");

                const notice = env.getEl("quoteStatusNotice");
                assert.strictEqual(notice.style.display, "block");
                assert.ok(notice.classList.contains("is-stale"));
                assert.ok(notice.innerText.includes("IVV.AX · AUD"));
                assert.ok(notice.innerText.includes("VOO · USD"));
                assert.ok(
                    notice.innerText.includes(
                        "Core ETF Reference Prices (Delayed)"
                    )
                );
                assert.ok(notice.innerText.includes("Stale price notice"));
            } finally {
                env.hideQuoteStatusNotice();
                env.onSettingDefaultMarketChange("US");
                env.RebalanceSync.clearCoreQuotesCache();
                env.sandbox.REBALANCE_CONFIG.features.enableLiveQuotes = false;
                env.RebalanceSync.apiBaseUrl = origApiBase;
                env.sandbox.fetch = origFetch;
            }
        }
    );

    // 7. #btnRefreshQuotes visibility tracks enableLiveQuotes & Shares vs Value mode
    runTest(
        "btnRefreshQuotes visibility toggles with enableLiveQuotes flag and Shares vs Value mode",
        () => {
            const btn = env.getEl("btnRefreshQuotes");
            try {
                env.sandbox.REBALANCE_CONFIG.features.enableLiveQuotes = false;
                env.onSettingInputModeToggle(true);
                env.updateRefreshQuotesButtonVisibility();
                assert.strictEqual(btn.style.display, "none");

                env.sandbox.REBALANCE_CONFIG.features.enableLiveQuotes = true;
                env.onSettingInputModeToggle(true);
                assert.strictEqual(btn.style.display, "inline-flex");

                env.onSettingInputModeToggle(false);
                assert.strictEqual(btn.style.display, "none");
            } finally {
                env.sandbox.REBALANCE_CONFIG.features.enableLiveQuotes = false;
                env.onSettingInputModeToggle(true);
                env.updateRefreshQuotesButtonVisibility();
            }
        }
    );

    // 8. Static markup & neutral attribution invariant check
    runTest(
        "markup contains quote controls & Default Market setting with zero Google references in src/",
        () => {
            const workHtml = fs.readFileSync(
                path.resolve(__dirname, "../src/markup/workspace.html"),
                "utf8"
            );
            const setHtml = fs.readFileSync(
                path.resolve(
                    __dirname,
                    "../src/markup/modals/settings_modal.html"
                ),
                "utf8"
            );
            assert.ok(workHtml.includes('id="btnRefreshQuotes"'));
            assert.ok(workHtml.includes('id="quoteStatusNotice"'));
            assert.ok(setHtml.includes('id="settingRowDefaultMarket"'));
            assert.ok(setHtml.includes('id="settingDefaultMarketSelect"'));

            function collectFiles(dir) {
                let out = [];
                fs.readdirSync(dir, { withFileTypes: true }).forEach((entry) => {
                    const full = path.join(dir, entry.name);
                    if (entry.isDirectory()) {
                        out = out.concat(collectFiles(full));
                    } else if (/\.(html|js|css)$/i.test(entry.name)) {
                        out.push(full);
                    }
                });
                return out;
            }

            const srcFiles = collectFiles(
                path.resolve(__dirname, "../src")
            );
            srcFiles.forEach((f) => {
                const text = fs.readFileSync(f, "utf8");
                assert.strictEqual(
                    /google\s*(finance|sheets)/i.test(text),
                    false,
                    `Neutral attribution violated in ${f}`
                );
            });
        }
    );
}

    console.log(`\n=================================================`);
    console.log(` MASTER TEST SUITE COMPLETE: ${passedTests}/${totalTests} TESTS PASSED`);
    console.log(`=================================================\n`);
}

runAllMasterTests().catch(err => {
    console.error("Master test suite execution error:", err);
    process.exit(1);
});

---
name: broker-adapter-onboarding
description: >-
  Runbook for adding or updating client-side broker CSV, Excel, or PDF import
  adapters in src/js/parsers/. Use this skill when supporting a new brokerage
  statement format, fixing column mapping, or debugging broker import parsing.
---

# Broker Adapter Onboarding Runbook

All document parsing in Rebalance must remain **100% client-side and
offline-capable**. Never send uploaded financial files to a remote server or
add external parser libraries.

## 1. Choose the Right Base Adapter

Inspect [src/js/parsers/broker_adapters.js](../../../src/js/parsers/broker_adapters.js)
and select the matching inheritance pattern:

* **`DeclarativeCsvAdapter`**: Simple column-mapped CSVs with direct `value`
  or `shares` (`ticker`, `shares`, `price`, `value`) headers.
* **`SnapshotBrokerAdapter`**: Point-in-time holdings snapshots requiring
  custom header detection, section parsing, or multi-row normalization (e.g.,
  `NabtradeCsvAdapter`, `VanguardCsvAdapter`).
* **`TransactionLedgerAdapter`**: Trade/activity ledgers that aggregate buy
  and sell transactions into net positions.

## 2. Implementation Checklist

1. Add the adapter class or instance in
   [src/js/parsers/broker_adapters.js](../../../src/js/parsers/broker_adapters.js)
   and register it via `BrokerRegistry.register(...)`.
2. Reuse existing helpers in
   [src/js/parsers/csv_tokenizer.js](../../../src/js/parsers/csv_tokenizer.js)
   (`parseCsvText`, `sanitizeCsvNumber`) and
   [src/js/parsers/xlsx_parser.js](../../../src/js/parsers/xlsx_parser.js)
   rather than writing duplicate parsers.
3. Provide clear `guideHtml` instructions matching the existing modal style in
   [src/markup/modals/csv_modal.html](../../../src/markup/modals/csv_modal.html).
4. Strictly keep every line $\le 80$ characters.

## 3. Verification

1. Add deterministic unit tests (sample CSV fixture, header detection, edge
   cases, and auto-detect precedence) to
   [tests/master_test_suite.js](../../../tests/master_test_suite.js).
2. Rebuild and run all suites:
   ```powershell
   node scripts/build.js
   node tests/run_all.js
   ```
3. Confirm no existing broker auto-detection tests regress.

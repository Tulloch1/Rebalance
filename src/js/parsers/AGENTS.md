# Client-Side Parser Rules

Scoped rules for `src/js/parsers/` (`csv_tokenizer.js`, `broker_adapters.js`,
`xlsx_parser.js`).

1. **100% Client-Side & Offline:** Never transmit uploaded CSV, Excel, or PDF
   files to a remote server, and never introduce external parsing libraries.
2. **Adapter Inheritance Pattern:** Implement new broker formats using
   `DeclarativeCsvAdapter`, `SnapshotBrokerAdapter`, or
   `TransactionLedgerAdapter` in `broker_adapters.js`, and register them with
   `BrokerRegistry.register(...)`.
3. **80-Character Limit & Build:** Keep every line $\le 80$ characters, rebuild
   via `node scripts/build.js`, and verify with `node tests/run_all.js`.

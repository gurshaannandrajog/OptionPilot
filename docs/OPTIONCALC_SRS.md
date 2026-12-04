# OptionPilot calculator requirements

Scope: local BTC options calculator, software version 2.0.0 (unreleased). Approved increment: [OP-CAL-V2-REC](increments/calculator-v2-recovery.md). This document covers the calculator.

| Area | Required behaviour |
|---|---|
| Contract and quote | Calls and puts, USD BTC entry range and strike, INR observed premium range, configurable INR per USD, annual IV, expiry in remaining hours, rates and carry. Premium quote supports per BTC and total INR at a fixed BTC reference. |
| Exits | USD TP and SL ranges with independent elapsed hours and optional signed IV changes. Allow zero volatility, zero observed premium and expiry if other inputs are valid. |
| Expected movement | USD midpoint estimate and 1σ, 2σ, 3σ terminal bands from annualised ATM IV and a configurable horizon. Warn about matching ATM IV to the horizon and horizons after expiry. |
| Pricing and Greeks | Raw Black–Scholes, INR entry calibration, simulated exit, model and manual Greek estimates. Manual USD Greeks can use per-BTC, contract or position exposure. Compare results and explain invalid or divergent estimates and near expiry. |
| Execution and fees | Optional INR/BTC spread and slippage deductions, generic percentage fee on actual simulated transaction premiums, and a fixed INR fee per contract. Charge each side once. |
| Risk and return | Gross and net P&L per BTC, contract and position, net ROI, maximum premium risk including entry fees, separate premium and BTC stop losses, capital and risk sizing caps, combined quantity and reward/risk. Use worst-case inputs and decimal lot rounding. |
| Bounds | Classify verified bounds, conservative outer bounds and sampled estimates. Use shared entry inputs in reward/risk. Return unavailable for zero ROI denominator or unqualified reward/loss cases. |
| Persistence | Versioned local drafts and saved plans, V1 and staged V2 migration, confirmed ambiguous units, JSON import/export, copy, rename, delete and explicit clear. Load and import persist as the active draft. Theme and unrelated application data survive calculator clearing. |
| Interface | Four guided steps, explicit unit labels, keyboard focus, desktop collapse and mobile navigation. System theme is the default; stored preferences take precedence. English is the only available language and Profile is inactive. |
| Validation | Distinguish incomplete drafts, input errors and calculation errors. Validate shape, currency inputs, range order, exposure, lots, timing, rates, IV and finite outputs. |

The application has no live market feed, exchange integration or order placement. Exchange quote, fee and multiplier conventions require independent confirmation. See [architecture](OPTIONCALC_ARCHITECTURE.md) for calculation proofs and [verification](VERIFICATION.md) for executed checks.

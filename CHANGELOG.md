# Changelog

## 2.0.0 — Unreleased

- Retained V2 entry, premium and exit ranges, fractional exposure and the guided layout.
- Restored USD BTC levels and expected-move bands, with explicit manual FX for INR premiums and cash flows.
- Added per-BTC and total-position quote modes with a fixed reference exposure. Restored manual and model Greeks, calibrated comparisons and reliability warnings.
- Corrected the per-side fee double count inherited from V1, restored entry-fee-aware sizing and added precision-safe decimal lots.
- Restored premium and BTC stop risk, ROI, gross and net P&L, and shared-entry reward/risk. Distinguished verified bounds, conservative intervals and sampled estimates.
- Added backward-compatible V1 loading and explicit recovery for ambiguous staged V2 records. Restored saved-plan management and active draft persistence.
- Defaulted new users to System theme, retained stored preferences and added a collapsible desktop sidebar.

## 1.0.0

Initial manual-input BTC options calculator with Black–Scholes, Greek estimates, expected move, risk sizing and local persistence.

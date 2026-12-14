# Changelog

## 3.0.0 — Platform Increment 0 (Stage A preview)

- Added market category navigation, Bitcoin workspaces, configurable grids, and independent chart and dashboard templates.
- Added demo and empty presentation modes and retained shared calculator access.
- Added workspace layout saving and restoration, chart configuration, and responsive Grid, Strip and List presentations.
- Recorded the owner’s acceptance of the five Increment 0 release limitations and verification conditions. Production release requires separate Stage B approval. See the [verification report](docs/VERIFICATION.md#remaining-limitations-accepted-by-the-owner).

## 2.0.0 — Released calculator baseline

- Retained V2 entry, premium and exit ranges, fractional exposure and the guided layout.
- Restored USD BTC levels and expected-move bands, with explicit manual FX for INR premiums and cash flows.
- Added per-BTC and total-position quote modes with a fixed reference exposure. Restored manual and model Greeks, calibrated comparisons and reliability warnings.
- Corrected the per-side fee double count inherited from V1, restored entry-fee-aware sizing and added precision-safe decimal lots.
- Restored premium and BTC stop risk, ROI, gross and net P&L, and shared-entry reward/risk. Distinguished verified bounds, conservative intervals and sampled estimates.
- Added backward-compatible V1 loading and explicit recovery for ambiguous staged V2 records. Restored saved-plan management and active draft persistence.
- Defaulted new users to System theme, retained stored preferences and added a collapsible desktop sidebar.

## 1.0.0

Initial manual-input BTC options calculator with Black–Scholes, Greek estimates, expected move, risk sizing and local persistence.

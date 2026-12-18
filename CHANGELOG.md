# Changelog

## 3.2.0 — Increment 1C Design System and Personalization (16 December 2026)

- Added adaptive section focus with canonical edits, scalar Tables and an editable Analytical Terminal template.
- Added dedicated Settings, four UI languages, local themes and fonts, profile and notifications, and scoped preference import, export and reset.
- Added shared financial display formatting and corrected attached indicator pane formatting. Added product information, Academy topics and guest account previews.
- Closed independent review findings `AUD-011–016`, including `AUD-012` bounded preference preservation and typed storage semantics. Independent review returned **Go**. The owner accepted the desktop build and hosted preview, and Stage B production verification passed. `CR-050–054`, `AUD-010` and bundle optimization remain deferred. [Production verification](docs/VERIFICATION.md#v320-stage-b-production-verification)

## 3.1.0 — Common Data Feed and technical indicators (15 December 2026)

- Added validated candle and scalar inputs, dataset rights and provenance, bounded revision history and time-aware queries.
- Connected Bitcoin workspaces to coherent synthetic price and volume history. Added calculated indicators, panes, overlays and compatible saved parameters.
- The owner accepted both increments, the independent Go recommendation and the documented limitations. Stage B passed. [Production verification](docs/VERIFICATION.md#v310-stage-b-production-verification)

## 3.0.0 — Platform Increment 0 (14 December 2026)

- Added market category navigation, Bitcoin workspaces, configurable grids, and independent chart and dashboard templates.
- Added demo and empty presentation modes and retained shared calculator access.
- Added workspace layout saving and restoration, chart configuration, and responsive Grid, Strip and List presentations.
- Recorded the owner’s acceptance of the five Increment 0 release limitations and verification conditions. Stage B passed and the [v3.0.0 release](https://github.com/gurshaannandrajog/OptionPilot/releases/tag/v3.0.0) is published. See the [production verification report](docs/VERIFICATION.md#v300-stage-b-production-verification).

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

# Calculator V2 stabilisation and recovery

| Control | Value |
|---|---|
| Specification ID | OP-CAL-V2-REC |
| Specification version | 1.0 |
| Revision date | 4 December 2026 |
| Revision summary | Approved scope to stabilise the staged V2 calculator, restore V1 behaviour and preserve local scenarios. |
| Target | OptionPilot 2.0.0, unreleased |

## Baseline and scope

Extend the existing application on `iteration-2` from HEAD `89dddba6898cd08edfdc4b4437a2b3c3508c501b`. The supplied patch is already staged across 14 files. Confirm the baseline, preserve the staged candidate, and leave new work unstaged. Follow AGENTS.md and the project documentation. This milestone includes local source, calculator documentation, and testing. It excludes platform Increment 0, market intelligence, indicators, feeds, external APIs, databases, exchange automation, trading, and strategy engines.

## Calculation requirements

- Keep BTC entry, strike, TP, SL and expected movement in USD. Model Black–Scholes in USD and convert theoretical premiums to INR before calibration. Use INR for observed and simulated premiums, capital, fees, risk, and P&L. Use manually entered INR per USD, BTC for exposure, percent for ROI and a dimensionless reward/risk ratio.
- Accept INR quotes per BTC and as total premiums for a reference position, including low/high quote values. Exposure equals contract quantity times BTC multiplier per contract. Normalise total premiums by positive reference BTC and scale by actual position BTC for totals. Preserve the quote reference when quantity changes or sizing evaluates other lots. Support fractional quantity and precise decimal lot increments.
- Keep both manual and model Greeks. Normalise USD Greeks per BTC using the original contract or position exposure when necessary. Delta and gamma use USD BTC movements, vega uses IV percentage points and theta uses days. Retain the Taylor formula, convert the USD change to INR and apply it to observed premium. Compare both estimators and the calibrated model. Allow independent TP/SL time and signed IV changes with valid resulting volatility. Warn about near expiry, negative estimates and material model divergence.
- Restore the expected-move formula, horizon and 1σ/2σ/3σ USD bands. Identify the midpoint input, match ATM IV to the horizon and distinguish terminal ranges from touch probabilities.
- Charge percentage fees on each side’s premium transaction value and fixed INR fees per contract once per side. Treat blank costs as zero. Apply spread and slippage to the simulated exit before fees, display that premium, and keep exchange fee assumptions explicit.
- Restore gross/net P&L and ROI, normalised and position values, full premium plus entry fees at risk, premium stop and BTC stop loss, separate capital/risk caps, combined quantity and reward/risk. Use entry cash including fees for ROI and capital sizing. Use conservative worst-case values for sizing, require a positive modeled loss, and restrict the final quantity to affordable lots. Mark invalid ratios and unavailable values explicitly.
- Keep all V2 input and output ranges. Verify monotonic endpoint use, evaluate the fixed-Greek stationary point where it lies inside the BTC move interval, and label verified bounds, conservative outer bounds and sampled estimates distinctly. Preserve shared entry inputs for reward/risk. Equal endpoints reproduce the corresponding scalar result except when correcting verified defects.

## Data, validation and UI

- Read V1 drafts, saved plans, exports, staged V2 formats and corrected V2 records. Expand V1 scalars into equal endpoints, use valid saved FX for known USD cash fields, and preserve IDs, names, dates and manual Greeks. For ambiguous currency, FX or quote bases, request confirmation. Retain originals and make migration safe to retry without duplicates. Save, load, rename, delete, import, export, and copy summaries. Loaded/imported scenarios become the active draft. Clearing requires confirmation and is scoped to calculator data.
- Validate structure, option type, ordered ranges, finite values, required inputs, FX, exposure, increments, expiry, holding durations, horizon and IV changes. Support valid zero premium/volatility/expiry. Separate incomplete drafts from errors and display actionable overflow failures.
- Keep the guided UI with unit labels, premium and Greek selectors, cost and FX inputs, full calculation details, warnings and saved plan actions. Default to System theme, retain saved theme preferences, keep desktop collapse and mobile navigation, and use accessible labels, focus and expanded states. English is the only active language. Profile remains inactive. Start with zero or blank inputs where appropriate.

## Verification and handoff

Restore applicable V1 tests and cover pricing, parity, expiry, Greeks, FX, quote equivalence, TP/SL, expected move, fees, sizing, fractional lots, bounds and shared inputs, invalid/extreme values, storage versions and ambiguity, saved plans, theme and navigation. Run `npm.cmd test` and `npm.cmd run build`. Run available desktop and mobile browser checks, review the final diff and report actual results and limitations.

Update README, the calculator SRS and architecture, verification notes and changelog. Preserve AGENTS.md, deployment and release guidance, workflows and tags. Keep package versions synchronised. Report staged and unstaged changes separately. Propose version, PR, release and rollback steps for review. Commits, pushes, merges, deployments, tags and release publication require explicit approval.

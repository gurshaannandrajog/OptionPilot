# OptionPilot — BTC Options Calculator

OptionPilot is a browser-local calculator for hypothetical BTC option scenarios. The unreleased V2 adds price ranges and fractional sizing while restoring V1 Greeks, risk outputs and saved plans.

## Run and verify

The repository uses Node.js 20.19+ (or 22.12+) and npm. It has no backend or required environment variables. From the project directory:

```powershell
npm.cmd ci
npm.cmd run dev
npm.cmd test
npm.cmd run build
```

Use `npm` in shells that allow it. Vite serves the local development URL and produces static files in `dist/`.

## Calculator workflow

1. Enter BTC entry prices and strike in USD. Enter the observed premium range in INR per BTC, or in total INR for an explicitly stated reference exposure. Enter INR per USD for the pricing conversion.
2. Set separate USD take-profit and stop prices, holding times and optional IV changes. Negative IV changes are valid when resulting IV stays nonnegative.
3. Enter contract quantity, BTC multiplier per contract, lot increment and available INR capital. Enter optional exit spread, slippage and fees. Planned BTC exposure is quantity times multiplier. Changing planned quantity leaves a total quote’s reference BTC fixed.
4. Review simulated premiums, P&L, ROI, sizing, reward/risk, USD expected-move bands and comparisons between calibrated Black–Scholes and manual or model Greek estimates.

A saved plan or import becomes the active draft when loaded. V1 plans and files convert known USD cash fields using the saved FX. Earlier V2 records need confirmation of their original currencies and denomination. The calculator retains originals during migration. See the [calculator architecture](docs/OPTIONCALC_ARCHITECTURE.md) for storage and calculation details.

## Model limitations

- The European-style model and Greek approximations are hypothetical. Confirm the contract’s quote units, exercise style, exposure and fees before using exchange inputs. CoinDCX conventions are unverified.
- Expected-move bands describe approximate terminal prices from the BTC entry midpoint. Use ATM IV suited to the horizon.
- Verified bounds apply within the stated model assumptions. A conservative interval can include unattainable values. Sampled Greek and divergence ranges can miss extrema.
- Blank costs and IV changes count as zero. Actual costs, execution and stops can differ.

## Documentation

- [Recovery specification](docs/increments/calculator-v2-recovery.md)
- [Calculator requirements](docs/OPTIONCALC_SRS.md)
- [Architecture and formulas](docs/OPTIONCALC_ARCHITECTURE.md)
- [Verification](docs/VERIFICATION.md)
- [Deployment workflow](docs/DEPLOYMENT_WORKFLOW.md) and [release process](docs/RELEASE_PROCESS.md)
- [Changelog](CHANGELOG.md)

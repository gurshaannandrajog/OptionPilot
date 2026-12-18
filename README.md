# OptionPilot

OptionPilot includes a local BTC options calculator and configurable Bitcoin market workspaces. Increments 1A and 1B (Common Data Feed and Technical Indicator Engine) were released in `v3.1.0`. Increment 1C (design system, Settings, four-language UI, scalar Tables, Analytical Terminal, local personalization, Academy and guest account previews) is released in [`v3.2.0`](https://github.com/gurshaannandrajog/OptionPilot/releases/tag/v3.2.0). Market demonstrations use synthetic data. Calculator results use manually entered scenarios.

Open the app and choose **Crypto → Bitcoin** to inspect the workspace. Open **Calculators** or **Options Buying** for the shared calculator. Choose **Settings** to change language, theme, typography, display formatting, workspace data mode or local profile and data controls. In the workspace, drag a card surface or panel heading and resize from the edges or corners in Grid presentation. Use **Layout** for section and presentation settings (including Table mode on scalar regions), and **Templates** to save, reset or load the editable Analytical Terminal layout. Check both `/calculators` and `/assets/bitcoin/strategies/options` with an isolated profile when testing storage.

## Run and verify

Use Node.js 22.22.2 or later in the Node 22 line and npm for full development tooling compatibility. This increment was also verified on the baseline Node.js 22.19.0 installation. It has no backend or required environment variables. From the project directory:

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

- [Platform SRS](docs/PLATFORM_SRS.md), [architecture](docs/PLATFORM_ARCHITECTURE.md), and [Increment 0 specification](docs/increments/increment-00-ui.md)
- [TradingView notice](public/licenses/tradingview-notice.txt)

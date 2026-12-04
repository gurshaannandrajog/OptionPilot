# Calculator V2 recovery verification

4 December 2026 · OP-CAL-V2-REC · OptionPilot 2.0.0, unreleased

## Automated checks

Executed on Windows with Node.js 22.19.0 and npm 10.9.3.

| Command | Result |
|---|---|
| `npm.cmd test` | 50 tests passed in four suites. |
| `npm.cmd run build` | TypeScript project checks and Vite production build passed. |
| `git diff --check` and `git diff --cached --check` | Working-tree and staged diff checks passed. |
| `git apply --cached --reverse --check <original patch>` | Passed as a read-only check. The original staged candidate was preserved. |

The suites cover the V1 pricing and Greek fixtures, normal CDF, parity, zero volatility and expiry, expected-move bands, FX and quote equivalence, range extrema and shared entry inputs, fees, ROI, stop and capital sizing, decimal lot boundaries, validation, scenario recovery and UI state. Regression checks include ₹10 fixed and 1% percentage fees on both sides, adding entry fees to capital sizing, the 0.3-contract decimal lot boundary, an interior Greek extremum, independent signed IV changes and invalid or overflowing inputs. Storage checks cover V1 and staged V2 records, ambiguous and malformed exports, idempotent recovery, preservation of draft metadata and scope-limited clearing.

## Browser checks

Headless Chrome rendered the local production preview at 1440 × 900 desktop and 360 × 800 mobile emulation. Both layouts fit horizontally. The desktop sidebar collapsed and reopened. The mobile drawer opened, moved keyboard focus and restored focus on Escape. Light and Dark settings applied, and System followed the emulated light and dark preferences. A USD/INR range scenario with decimal exposure and a negative IV change produced four result cards and three expected-move bands. Changing quantity left the total premium quote's reference exposure fixed. The mobile draft survived reload. Screenshots were reviewed at both widths.

A physical phone, additional browsers, a hosted preview, and an assistive technology audit were outside these checks. Exchange product conventions and the hypothetical fee model were not verified against CoinDCX. Sampled results retain the limitations described in the [calculator architecture](OPTIONCALC_ARCHITECTURE.md).

## Final audit corrections

Executed on Windows with the repository's installed Node.js/npm toolchain after the zero-volatility Greek and V3 storage safeguards were added.

| Command/check | Result |
|---|---|
| `npm.cmd test` | 60 tests passed in four suites. This includes deterministic call/put Greek fixtures, zero-volatility kink and expiry conventions, discounted rate/carry sensitivities, malformed V3 storage write blocking, mixed valid/invalid record preservation, UI recovery notices, and clear-data scope. |
| `npm.cmd run build` | TypeScript project checks and Vite production build passed. |
| Targeted browser check of the storage warning | Not performed in this run: the computer-use browser inventory exposed no browser or app surface. The storage recovery warning and blocked-write interaction are covered by the React/jsdom interface regression tests. |

The project owner subsequently reports completing manual browser verification of the corrected V3 saved-record preservation behavior in an isolated InPrivate session. This is owner-reported acceptance, not a browser check independently executed by Codex.

Independent zero-volatility expected values include a one-year call at spot 110 / strike 100: price 10, delta 1; a one-year put at spot 90 / strike 100: price 10, delta −1; and at the zero-rate forward kink: call/put deltas +0.5/−0.5 and vega 0.3989422804 USD per BTC per IV percentage point. With rate 5%, carry 2%, two years remaining, a call at 100 / 100 has deterministic price 5.5952021116, delta 0.9607894392 and theta/day −0.0071304335. A put at spot 80 / strike 100 has price 13.6205866714, delta −0.9607894392 and theta/day 0.0081833534. Gamma is zero away from the kink; at the kink the classical derivative is undefined and zero is reported as a sentinel. The complete conventions are recorded in the [calculator architecture](OPTIONCALC_ARCHITECTURE.md).

For storage, malformed or unsupported V3 list data remains byte-for-byte untouched and blocks saved-plan mutations. When an otherwise valid V3 list contains individual undecodable records, valid records remain usable and those records are carried forward unchanged as JSON values during save, rename and delete operations. The UI explains the protection; explicitly confirmed calculator clearing remains scoped and preserves unrelated settings.

# OptionPilot — Analysis Engine Specification: Technical indicators

**OP-AES-TI · v0.1 · Owner approved · 14 December 2026**

The owner approved this exact mathematical revision on 14 December 2026 with OP-INC-01B v0.1 and all six review decisions. The independent reference fixture is original synthetic data. Vendor parity and strategy effectiveness remain unverified.

## 1. Input, output and common conventions

- Consume normalized, validated CDF candle series from a single instrument, dataset, origin namespace, interval, currency/volume unit and methodology. Never take values from a chart, use visual-only fixtures as analytical input, combine sources implicitly, or calculate on an OI/IV/funding graph as if it were price. Use close unless specified otherwise. No user orders or recommendations.
- Index candles in ascending start time, zero-based i; timestamp each output with input candle start for chart projection, and retain observation end and availability. Input identity includes exact revision and coverage; closed, eligible candles only. For strict as-of, end and availability must be <= cutoff, unknown availability ineligible. Output availability is no earlier than all required inputs; distinguish information availability and actual calculation time. No claims of historical live capture from synthetic fixtures. Do not turn an incomplete candle into a final result.
- Explicit interval boundaries and gap detection from 1A. Crypto fixed intervals are UTC-aligned, weekly Monday. For unsupported calendars return unsupported. Do not assume weekends/holidays are missing equity bars; real-calendar handling deferred. Missing time slots terminate the contiguous segment: rolling and recursive calculations warm up again; return gap markers/segment boundaries. No forward fill, interpolation, zero fill, or compressing time. A missing volume invalidates only volume-dependent calculations; price-only calculations can continue. A true zero is valid. Conflicting duplicates or mixed inputs rejected; repository resolves valid revisions before calculation. No implicit sorting of corrupt inputs into apparently valid history.
- A point has value(s) or null plus reason (warm-up, gap, missing input, zero denominator, incomplete anchor, invalid parameters, insufficient history, unsupported or nonfinite). Multi-channel outputs may be ready at different times. Preserve alignment, plot whitespace rather than bridge gaps; do not plot null as zero. Propagate source quality, finality, completeness and restrictions; derived output retains origin lineage and cannot become actual market evidence if based on synthetic/manual inputs. Manual unverified remains unverified. Fail closed for unauthorized purposes.
- Numeric calculations use finite double precision; no intermediate display rounding. Units: SMA, EMA, MACD, ATR, BB and VWAP quote per base; volume and OBV base quantity; RSI, DMI/ADX and StochRSI normalized dimensionless ratio 0–1 (UI and reference vector below use 0–100 oscillator points explicitly). The API must identify representation, not call ratio an annualized rate. Clamp only tiny floating-point excursions within 1e-12 of theoretical bounds; larger violations are errors. Reject overflow/NaN. Use numerically stable variance (two-pass centered or equivalent); avoid sum-of-squares cancellation. No new exact monetary/accounting policy or calculator math changes.
- Periods are numbers of candles, not minutes. Integer period range 2–500 for SMA/EMA/RSI/ATR/DMI/BB, 2–500 for MACD fast/slow with fast < slow, signal 1–500; Stoch RSI length 2–500, K/D smoothing 1–500. BB multiplier finite >0 and <=10. These are prototype resource bounds, not optimal trading parameters. If unavailable history, report insufficiency; no silent parameter clamping. For helpers, SMA/EMA length 1 identity if required by signal/smoothing. Validate runtime parameters before allocation.
- A rolling window of n requires n consecutive eligible values. EMA and Wilder recursive seeds explicitly depend on history start; first calculable is not necessarily converged. Use a stable calculation seed start/anchor independent of visible window. Include seed start, coverage, version and parameters in cache identity and metadata. Use available eligible prehistory up to a bounded query budget, not visible chart length alone; record when prehistory is limited. Avoid pretending that different seed histories match. Recursive indicator restart after gap is a new segment, explicitly marked. No claim of universal 250-bar stabilization or vendor parity. Test output overlap for same seed and inputs.

## 2. Mathematical definitions

Use S_n(x) = mean of last n consecutive x. Seed EMA at index n-1 using S_n; for later values E_i = E_(i-1) + 2/(n+1)*(x_i-E_(i-1)). Wilder RMA W seeds with arithmetic mean of first n eligible x and then W_i = ((n-1)*W_(i-1)+x_i)/n. All indices below relative to a fresh eligible contiguous segment of candles. Derived values requiring a previous candle begin at i=1, not i=0. No synthetic preceding close.

| ID (dictionary candidate) | Indicator | Parameters/default | First value index / minimum candles |
|---|---|---|---|
| TI01 | SMA | n=20 | n-1 / n |
| TI02 | EMA | n=20 | n-1 / n |
| TI03 | RSI | n=14 | n / n+1 |
| TI04 | MACD | f=12,s=26,g=9 | line s-1 / s; signal/hist s+g-2 / s+g-1 |
| TI05 | OBV | explicit anchor, seed 0 | anchor / 1 |
| TI06 | DMI | n=14 | n / n+1 |
| TI07 | ADX | n=14 | 2n-1 / 2n |
| TI08 | ATR | n=14 | n / n+1 |
| TI09 | Bollinger | n=20,k=2 | n-1 / n |
| TI10 | VWAP | UTC day, HLC3*base volume | first positive cumulative volume after complete anchor coverage |
| TI12 | Stochastic RSI | r=14,s=14,k=3,d=3 | raw r+s-1; K r+s+k-2; D r+s+k+d-3 (default indices 27,29,31) |
| VF01 | Volume | base volume, native candle interval | i=0 if known |

Confirm IDs against the local metric dictionary before adding aliases; never repurpose IDs. DMI and ADX share intermediate calculations but are separate channels. TI11 (arbitrary anchored VWAP) deferred UI; explicit anchor in pure engine may be supported with same completeness requirements.

### SMA / EMA
SMA_i = S_n(close)_i. EMA as above. No price rounding or implicit future bars. Compare trend only later; no signals here.

### RSI (Wilder)
Delta_i = C_i-C_(i-1). G_i=max(delta_i,0), L_i=max(-delta_i,0). Smooth each using W_n seeded from changes 1..n. RSI = Gbar/(Gbar+Lbar) as ratio. If Gbar>0 and Lbar=0 -> 1; if Gbar=0 and Lbar>0 -> 0; both zero -> 0.5 (explicit neutral OptionPilot convention, not universal vendor convention). Valid flat prices are not missing data.

### MACD
Compute both close EMAs independently from the same stable seed history (each uses its own SMA seed). M_i = EMA_f(C)_i-EMA_s(C)_i once both defined. Signal = EMA_g(M) seeded on first g defined consecutive M values. Histogram = M-Signal. Line may be defined before signal. Some reference libraries align the fast EMA seed to slow lookback; do not assert universal parity. Use independent-seed method in this spec.

### True range and ATR (Wilder)
TR_i=max(H_i-L_i, abs(H_i-C_(i-1)), abs(L_i-C_(i-1))). i=0 unavailable, even if H-L known. ATR = W_n(TR), seed changes i=1..n. Include a gap-up/down price case with consecutive valid timestamps. A missing timestamp is not a price gap and resets segment.

### DMI and ADX (Wilder)
Up_i=H_i-H_(i-1); Down_i=L_(i-1)-L_i. +DM_i=Up_i if Up_i>Down_i and Up_i>0, else 0. -DM_i=Down_i if Down_i>Up_i and Down_i>0, else 0. Ties yield both zero. Smooth +DM, -DM and TR with W_n, same seed as ATR. +DI = W(+DM)/W(TR); -DI = W(-DM)/W(TR). If smoothed TR=0 both DI=0. DX=abs(+DI-(-DI))/(+DI+(-DI)); if denominator=0 then DX=0. ADX=W_n(DX) seeded from first n DX at i=n..2n-1. Ratio output, UI *100. No directional interpretation from ADX alone. This is an explicitly specified average-seed variant; external implementations may initialize differently.

### Bollinger Bands
Middle = S_n(C); population variance = sum((C_j-middle)^2)/n over trailing n; SD=sqrt(variance). Upper=middle+k*SD; lower=middle-k*SD. Use population not sample SD; a flat series has three equal bands. Do not clamp lower band to zero. No normal-distribution probability claim.

### Stochastic RSI
RSI_r calculated first as above. Raw = (RSI_i-min(last s RSI))/(max(last s RSI)-min(last s RSI)); if range=0 return null with zero-denominator reason (not 0 or 50). K=S_k(raw); D=S_d(K), each requires contiguous defined input. All outputs ratio, display *100. Warm-up index formula assumes no undefined raw after RSI starts. K/D smoothing differs from some libraries' unsmoothed StochRSI or FastK convention. No look-ahead.

### Volume and OBV
Volume = eligible candle baseVolume (not trade count, not quote volume, not estimated signed flow). Null stays null. For OBV, specify anchor candle and seed OBV_anchor=0 (requires anchor baseVolume known); for subsequent bars OBV_i=OBV_prev+sign(C_i-C_prev)*baseVolume_i. Equal close -> no change, zero known volume -> no change. Missing required volume or missing candle breaks anchored accumulation; do not resume same anchor by ignoring gap. Output unavailable until complete coverage is restored or a new explicit anchor is chosen. For UI use stable dataset/segment anchor declared in metadata; zooming or panning does not reset OBV. No inference of buy vs sell aggressor or CVD.

### VWAP — intraday candle approximation
Default anchor = UTC day start for 24/7 crypto. Typical price TP=(H+L+C)/3. VWAP_i=sum(TP_j*baseVolume_j)/sum(baseVolume_j) since anchor. Output labeled **Candle VWAP (HLC3 approximation)**; not execution-level VWAP. Require exact anchor boundary and all expected closed candles with known base volume from anchor through target. Do not treat truncated anchor as full session, nor use prior-day values to fill first missing day. Denominator 0 -> null; once positive, later valid zero-volume candle leaves VWAP unchanged. Missing required volume/time invalidates remainder of anchor until repaired or next day. Reset exactly at next UTC midnight, no mixing daily anchors. Supported on intraday fixed intervals that divide day and align UTC. Daily/weekly VWAP unavailable in 1B; session-aware equities, bands, arbitrary anchor UI and exact trade-level/quote-base VWAP deferred. Candle approximation may change with resolution; do not require cross-resolution VWAP equality. Future exact VWAP may use verified compatible quote turnover / base volume, but not silently substitute it here.

## 3. Tests and reference methodology

Companion `technical-indicators-reference-v0.1.json` contains expected values for a small artificial eight-candle series; output ratios are represented as 0–100 points for ease of checking, convert to ratios in assertions. Use tolerance abs <= 1e-9 + 1e-9*abs(expected) for these small reference fixtures; exact nulls, status, indices and timestamps. Values were evaluated in Python rational arithmetic (and square root for bands), not through the OptionPilot implementation. Do not generate expected values by calling production functions. Hand-check seed values and multiple subsequent recursive points, then test default-period warm-up and longer nontrivial cases. External libraries are supplementary comparison only; pin version, align seed/flat/scale and explain any known mismatch before claiming parity. No production Python dependency.

Required additional tests: constant, monotone up/down, equal high/low tie, gap up/down prices, large offset tiny variance, zero volume then positive, missing volume vs zero, anchor rollover at UTC midnight, missing anchor/partial query, invalid parameter, short history, mixed units/identity, preliminary/as-of unknown/future revision, gap resets, derived rights and origin, duplicate conflict, no input mutation, deterministic replay and prefix invariance, same seed overlap independent of chart viewport. For valid nondegenerate bounded data assert range of RSI/DI/ADX/Stoch, ATR nonnegative, band ordering, histogram identity, SMA constant, volume exact, OBV sign rule, VWAP weighted mean bounded by eligible typical prices. Include test where only volume is absent and RSI remains available. Include test where one missing Stoch raw invalidates K/D until re-warmed. Verify nonfinite intermediate is not returned as a reading.

Maturity after passing tests: technically verified against this versioned specification; financial validation of conventions may be documented separately after independent reference review; no strategy effectiveness or production live-data validation. Any convention changes require versioning and regression updates.

## 4. Reference material (reviewed 14 December 2026)

- StockCharts ChartSchool: [Moving averages](https://chartschool.stockcharts.com/table-of-contents/technical-indicators-and-overlays/technical-overlays/moving-averages-simple-and-exponential), [RSI](https://chartschool.stockcharts.com/table-of-contents/technical-indicators-and-overlays/technical-indicators/relative-strength-index-rsi), [ADX](https://chartschool.stockcharts.com/table-of-contents/technical-indicators-and-overlays/technical-indicators/average-directional-index-adx), [MACD](https://chartschool.stockcharts.com/table-of-contents/technical-indicators-and-overlays/technical-indicators/macd-moving-average-convergence-divergence-oscillator), [OBV](https://chartschool.stockcharts.com/table-of-contents/technical-indicators-and-overlays/technical-indicators/on-balance-volume-obv), [Bollinger Bands](https://chartschool.stockcharts.com/table-of-contents/technical-indicators-and-overlays/technical-overlays/bollinger-bands), [StochRSI](https://chartschool.stockcharts.com/table-of-contents/technical-indicators-and-overlays/technical-indicators/stochrsi).
- TradingView: [VWAP](https://www.tradingview.com/support/solutions/43000502018-volume-weighted-average-price-vwap/) for typical-price weighting and anchor concept.
- TA-Lib: [ATR reference implementation](https://github.com/TA-Lib/ta-lib/blob/main/src/ta_func/ta_ATR.c), [recursive warm-up notes](https://github.com/TA-Lib/ta-lib/blob/main/website/src/api/unstable-period/README.md), [EMA seed study](https://github.com/TA-Lib/ta-lib/blob/main/docs/studies/ema-seeding/README.md). These are evolving reference links, not pinned production dependencies. Exact seeds and edge cases are explicitly selected above, not claimed identical to any vendor.

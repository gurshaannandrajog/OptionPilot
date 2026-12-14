# Financial Metric Dictionary — research consolidation

14 Dec 2026 · Draft, not a validated Analysis Engine Specification (AES). Preserve the original Bitcoin analysis framework and calculator specifications; IDs below are proposed research IDs to reconcile with the actual registry. No new formulas or financial signals are approved by this document.

## Definition policy

Each metric requires stable ID, name, classification (source observation, derived, estimated, analytical inference, event/reference), subject and market scope, source/dataset, inputs and required/optional dependencies, unit and conversion, native resolution, sampling/aggregation, lookback, anchor, forecast horizon, availability, missing-data behavior, quality/coverage, methodology version, visualization, consumers, licensing status and maturity. Definitions of production algorithms belong in the AES before their implementation. Registry should implement only 1A subset, not every research item.

## Metric families and proposed identifiers

| Family | ID and definition candidates |
|---|---|
| Price PX | PX01 last trade; PX02 OHLC; PX03 absolute change; PX04 return; PX05 mark; PX06 index; PX07 bid/ask; PX08 spread; PX09 trades; PX10 depth; PX11 imbalance; PX12 estimated slippage |
| Volume and flow VF | VF01 base volume; VF02 quote volume; VF03 relative volume; VF04 aggressive buy; VF05 aggressive sell; VF06 signed delta; VF07 spot CVD; VF08 futures CVD; VF09 buy/sell ratio; VF10 spot/futures volume comparison; VF11 volume profile; VF12 point of control; VF13 value area high/low; VF14 footprint |
| Technical TI | TI01 SMA; TI02 EMA; TI03 RSI; TI04 MACD; TI05 OBV; TI06 DMI; TI07 ADX; TI08 ATR; TI09 Bollinger Bands; TI10 VWAP; TI11 anchored VWAP; TI12 Stochastic RSI; TI13 ROC; TI14 historical volatility; TI15 drawdown; TI16 relative strength |
| Futures FU | FU01 OI; FU02 absolute OI change; FU03 OI return; FU04 futures volume; FU05 funding; FU06 predicted funding; FU07 funding history; FU08 aggregate funding; FU09 basis; FU10 annualized dated basis; FU11 account long/short ratio; FU12 top trader ratios; FU13 observed long liquidation; FU14 observed short liquidation; FU15 estimated liquidation clusters; FU16 OI/volume; FU17 price/OI divergence; FU18 crowding inference |
| Options OP | OP01 chain; OP02 strike; OP03 expiry; OP04 premium; OP05 OI; OP06 volume; OP07 intrinsic; OP08 extrinsic; OP09 IV; OP10 ATM IV; OP11 delta; OP12 gamma; OP13 theta; OP14 vega; OP15 rho; OP16 term structure; OP17 smile/skew; OP18 surface; OP19 OI put/call; OP20 volume put/call; OP21 max pain; OP22 gross gamma; OP23 estimated dealer GEX; OP24 expected move; OP25 volatility index; OP26 theoretical value; OP27 projected premium; OP28 spread/liquidity |
| Crypto liquidity | ETF daily/weekly/monthly and cumulative net flows, fund holdings (not trading volume), stablecoin supply/mint/burn, exchange reserves, BTC dominance, ETH/BTC and breadth |
| On-chain | Realized cap/price, MVRV, SOPR/aSOPR, holder cohorts, whale/dormant activity, exchange flows, miner reserves/outflows, hash rate/difficulty/revenue/Puell, supply and network activity |
| Macro | Fed policy, speeches/QE/QT, CPI/PCE/PPI, employment/claims/JOLTS, ISM, GDP, retail sales, yield curve, real yields, breakevens, TGA/RRP/reserves/issuance, DXY, FX, BOJ/ECB/PBOC, money/conditions |
| Cross-market | S&P 500, Nasdaq Composite and 100, Russell, Nvidia, VIX/MOVE, credit, gold/silver, oil/copper; distinguish index, future, ETF proxy and individual security |
| Analytical AN | AN01 trend; 02 strength; 03 acceleration; 04 regime; 05 support/resistance; 06 break; 07 change of character; 08 Fibonacci; 09 channels; 10 price/CVD; 11 price/OI; 12 spot/futures; 13 crowding; 14 sweep; 15 macro; 16 risk; 17 liquidity; 18 on-chain; 19 multi-timeframe; 20 scenarios; 21 confirmation/invalidation; 22 entries; 23 historical evaluation; 24 confidence |

## High-risk definitions

OHLC price vs mark vs index separate series; OHLC rollup uses first open, max high, min low, last close, sum compatible volumes. Signed delta = buy - sell = 2*buy-total only with compatible aggressor-side data; CVD is cumulative delta from explicit anchor. Base/quote/contracts not interchangeable. Volume profile and footprint need trades or explicitly licensed price-bin observations. OHLCV alone cannot reconstruct actual CVD. OI is outstanding quantity/contract exposure, not number of buyers vs sellers; USD valuation changes with price even at constant quantity. Linear/inverse contract multipliers and reference price needed for notional. Funding actual vs predicted distinct, rate period and sign convention explicit. Observed liquidations differ from estimated clusters; no claim of exact future liquidation prices. IV annualization, expiry and convention explicit; crypto 365-day expected move approximation S*sigma*sqrt(hours/8760) not guaranteed probability or universal equity clock. Greeks units per underlying/contract/premium currency and time conventions; verify exchange specifics. Dealer sign cannot be inferred from gross option OI alone. ETF flows not trading volume; economic revision vintages and release times needed for point-in-time. Analytical confidence measures evidence completeness/quality, not unvalidated trade probability.

## Consumer model

Trader question → required evidence → calculation → visualization → relationships → interpretation and limitations. Technical engines, market engines, macro context and combined analysis share dependencies without reliance on UI visibility. Missing optional data degrades only affected evaluations; missing required data prevents that calculation. All source observations inspectable. Existing calculator formulas and units remain unchanged. 1B AES first; later market engines validated in increments 2–4; no trade instructions from experimental outputs.

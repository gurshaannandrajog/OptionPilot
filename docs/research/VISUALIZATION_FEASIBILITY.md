# Visualization feasibility — research consolidation

14 Dec 2026 · Draft. Existing Lightweight Charts 5.3.0 and generic graph container retained; no renderer migration or dependency installation approved. Consult current upstream licensing/attribution and test actual features before adoption.

| Dataset | Candidate representation |
|---|---|
| OHLC / prices | Candles, bars, line/area, overlays for levels and trend |
| Volume / signed delta / CVD | Histogram, grouped buy/sell, delta histogram, CVD line |
| Technical indicators | Scalar lines, multi-channel MACD/DMI, bands, panes |
| Trades / price profile | Price bins and POC/value area, footprint (trade-level input) |
| Depth / liquidations | Ladder, imbalance, time-price heatmap; distinguish resting, executed and estimated |
| OI / funding / basis | Lines, changes histogram, event markers |
| Options chain | Table; strike OI/volume/gross gamma; IV smile, term structure, future surface |
| Macro/ETF/on-chain | Observations, revisions, flow bars, cumulative series, yield maturity curve, calendar |
| Cross-market | Relative returns, correlation matrix, scatter |

LWC native time series/panes and primitives are first candidate. Official examples/plugins for heatmaps, profiles, grouped histograms and scatter are research leads; compatibility not tested. ECharts candidate for matrix/treemap/distributions, Plotly.js for future 3D surfaces. Research licence/attribution: LWC and ECharts Apache-2.0, Plotly.js MIT candidates; verify exact versions and notices. TradingView Advanced Charts has distinct terms, not an assumed paywalled replacement. Python/NumPy/Pandas/Matplotlib/Jupyter for research/reference calculations; not mandatory backend or renderer. Future custom Canvas/WebGL where specialization and differentiation justify cost.

Renderer capability model: data shape, time/strike/price/expiry/maturity axis, units, supported chart types, min dimensions, interaction, range/crosshair compatibility, scales, viewport, compact mode and dataset. Graph container owns layout/lifecycle/header, renderer handles visual encoding. No time sync with strike axis. Unsupported controls explicit. Small tiles use summary/sparkline; expanded mode supports dense formats. Timeframe vs lookback vs anchor vs expiry and bins distinct. Existing regular-only manual vertical restoration accepted; no new viewport scope now.

Performance: incremental updates, shared cache, bounded history, backfill on pan, OHLC-aware downsampling, lazy mount/dispose and workers only when measured. Heatmap rough size bins × seconds / cadence × 4 or 8 bytes, excluding metadata/compression. POCs VIS01 large history; 02 profile; 03 heatmap; 04 strike; 05 matrix; 06 update/cache; 07 resize/memory/disposal; 08 template compatibility; 09 licences; 10 keyboard/color/table. No POC executed. Choose based on actual analytical workload rather than chart count.

Upstream references: https://tradingview.github.io/lightweight-charts/ ; https://echarts.apache.org/ ; https://plotly.com/javascript/ .

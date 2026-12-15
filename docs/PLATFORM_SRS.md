# OPTIONPILOT

## Software Requirements Specification

Bitcoin Market Intelligence & Trading Analysis Platform

SRS Iteration 3  •  Version 3.3  •  14 December 2026  •  Final desktop acceptance refinement

### Revision history

| Iteration | Version | Change date | Summary of changes |
| --- | --- | --- | --- |
| 1 | 1.0 | 02 Dec 2026 | Initial specification: market data, analysis, history, dashboard, strategy modules, monitoring and quality requirements. |
| 2 | 2.0 | 04 Dec 2026 | Overview, chart indicators (including DMI), shared data feed, UI controls and modularity. |
| 3 | 3.0 | 04 Dec 2026 | Approved Increment 0 scope for category navigation, bounded grids, chart conversion, templates, search and design tokens. Retains existing IDs and calculator requirements. |
| 3 | 3.1 | 05 Dec 2026 | Refines direct grid manipulation, viewport sizing, standalone indicator graphs and dashboard compatibility within Increment 0. |
| 3 | 3.2 | 14 Dec 2026 | Reconciles the dynamic workspace scope with RQ-001–011 and DQ-001–008. Supersedes the fixed primary inner grids and adds overflow, focus and workspace isolation requirements. |
| 3 | 3.3 | 14 Dec 2026 | Traces the final desktop acceptance refinements to existing requirements and the Increment 0 test plan. |
| 3 | 3.3 *(Milestone B note)* | 14 Dec 2026 | Links consolidated Milestone B research and the separately approved [Increment 1A specification](increments/increment-01a-common-data-feed.md) (`OP-INC-01A` v0.1, `CR-027`). Existing FR/NFR IDs govern the parent scope. |

### Contents

1. Purpose, scope and conventions

2. System overview and interfaces

3. Functional requirements (FR-001–FR-118)

4. Non-functional requirements (NFR-001–NFR-025)

5. Acceptance criteria

6. Constraints, dependencies and open decisions

## 1. Purpose, scope and conventions

OptionPilot shall evolve from an options calculator into a unified web-based Bitcoin intelligence and decision-support platform. It shall collect, validate, store and analyse current and historical data, preserve previous reports and provide strategy-specific interpretations, levels, conditional entries, targets and invalidations.

Scope: Bitcoin, relevant global markets, intraday options buying (CoinDCX), futures trading and spot accumulation, evolving incrementally toward a comprehensive financial intelligence platform covering cryptocurrency, Indian equities and US equities (`CR-016`). Bitcoin and its analysis framework remain the immediate priority; Ethereum and Solana are included in the proposed instrument universe alongside reusable market-independent infrastructure. Automated order execution and guaranteed predictions are outside the initial scope. Existing calculators are to be retained and integrated.

Analytical capabilities follow trader-centric design (`CR-017`)—evaluating trader question, required evidence, financial calculation, appropriate visualization, metric relationships, and interpretation/limitations—prioritizing workflow efficiency over indicator count. Feature maturity is explicitly distinguished across **Experimental**, **Technically verified**, **Financially validated**, **Analytically validated**, and **Production-ready** (`CR-019`); experimental financial functionality shall never be presented as validated analytical intelligence.

FR identifies a functional requirement; NFR identifies a quality requirement. P0 = essential; P1 = important enhancement; P2 = advanced/future. “Shall” defines the intended capability at its assigned priority; priorities do not prescribe implementation order. Numerical service targets are provisional pending feasibility testing. SRS iteration numbering is independent of software release numbering. Iteration 3 retains the previous identifiers and amends Increment 0 presentation requirements; detailed implementation sequence, formulas and acceptance tests belong in the roadmap, Analysis Engine Specification (AES) and increment specifications.

## 2. System overview and interfaces

A common market intelligence layer shall serve all strategy modules. The dashboard shall present current observations separately from frozen analysis snapshots; an independent scheduled ingestion process shall support historical continuity. A shared feed and indicator engine shall supply the market analysis and strategy modules independently of the interface. BTC is the initial primary asset; related assets are monitored for context.

| Subsystem | Responsibility |
| --- | --- |
| M01 Data acquisition | Exchange, derivatives, macro, ETF, news and calendar sources |
| M02 Data management | Validation, normalisation, storage and data quality; shared feed and data distribution |
| M03 Analysis engine | Quantitative signals, interpretation, levels and scenarios; reusable technical indicators and pattern detection |
| M04 Historical intelligence | Prior analysis retrieval, comparisons and lifecycle tracking |
| M05 Reporting | Scheduled/on-demand reports, versions and archive |
| M06 Dashboard | Interactive charting, key insights and detailed reports; related markets, ETF/news summaries and detail panels |
| M07 Options strategy | IV, Greeks, strike/expiry comparison and risk |
| M08 Futures strategy | Leverage, positioning and trade planning |
| M09 Spot strategy | Accumulation zones, allocations and cycle context |
| M10 Events | Macro calendar and expiries |
| M11 Monitoring | Market and data-health alerts |
| M12 Evaluation | Scenario outcomes and analytical effectiveness |
| M13 Administration | Providers, settings, health and access |

### 2.1 External interfaces

User interface: responsive browser-based workspace with overview, detailed analyses, strategy views, historical records, levels/setups, calendar, monitoring and data health. Initial user is the individual analyst/trader; administrator privileges are required for provider configuration.

Software interfaces: exchange and data-provider APIs, persistent database, scheduling/ingestion services, analytical services and optional AI inference. Interfaces shall carry timestamped and typed observations and expose errors. HTTPS and secure streaming connections shall be used where supported. No specialised hardware is required. Final stack and provider contracts remain TBD.

## 3. Functional requirements

### 3.1 Market data acquisition

**FR-001  [P0]  Bitcoin price.** Retrieve current and historical BTC prices, OHLCV, changes and exchange-specific quotes; support 1m, 5m, 15m, 30m, 1h, 4h, 1D and 1W timeframes. Also support 3m candles where available; distinguish candle interval from observation refresh cadence.

**FR-002  [P0]  Futures data.** Retrieve aggregate/exchange OI and changes, funding, volume, futures CVD, long/short ratios, basis and perpetual premium/discount; distinguish USD, contract and BTC-equivalent OI.

**FR-003  [P0]  Spot data.** Retrieve spot volume, CVD, aggressive buy/sell volume, exchange activity and spot/futures volume ratios; extend to exchange flows and depth where available.

**FR-004  [P0]  Liquidations.** Retrieve long, short and total liquidations by exchange and interval, estimated clusters and heatmaps; distinguish actual liquidations from estimated future clusters.

**FR-005  [P0]  Options data.** Retrieve OI/volume by strike and expiry, call/put OI, ratios, ATM IV, DVOL, realised volatility, term structure, skew, max pain, gamma estimates, Greeks and bid/ask/mark; distinguish global data from CoinDCX contracts.

**FR-006  [P0]  Global markets.** Monitor Nasdaq Composite/100/futures, S&P 500, Nvidia, DXY, US 2Y/10Y yields, VIX, gold, oil and USD/INR; support configurable assets. Include silver, Ethereum and ETH/BTC; retain relevant session status and timestamps. The initial primary analysis asset remains BTC; the design shall allow additional assets later.

**FR-007  [P0]  Institutional flows.** Retrieve daily and individual fund ETF flows, cumulative/weekly/monthly flows and streaks; retain preliminary and finalised readings.

**FR-008  [P0]  News.** Collect relevant headlines, publication/event timestamps, sources, links, categories and summaries; consolidate duplicate reports. Classify relevance to BTC, affected markets and factual status (verified, developing, unverified or scheduled); distinguish potential impact from confirmed facts.

**FR-009  [P1]  On-chain data.** Support exchange reserves, whale activity, realised price, MVRV, SOPR, holder activity and realised P/L for higher-timeframe analysis.

**FR-010  [P0]  Provider abstraction.** Support multiple providers via consistent interfaces; use alternatives where comparable data and permissions allow.

### 3.2 Freshness and reliability

**FR-011  [P0]  Freshness metadata.** Record observation/retrieval times, provider, exchange, unit and quality status; calculate observation age before analysis.

**FR-012  [P0]  Automatic refresh.** Configure refresh cadence independently for each metric according to source capability and rate limits; see target table below.

**FR-013  [P0]  Data status.** Label observations fresh, delayed, stale, preliminary, finalised, estimated, historical or unavailable; do not display stale observations as current. Clearly identify fictional demonstration data and never use it as live or historical market evidence.

**FR-014  [P0]  Validation.** Detect missing/duplicate/invalid readings, anomalies, timestamp errors, unit mismatches and discrepancies between comparable sources.

**FR-015  [P0]  Synchronisation.** Align comparative observations to compatible timeframes and timestamps; disclose misalignment.

**FR-016  [P0]  Missing data.** Try configured fallback providers; mark gaps, reduce completeness/confidence and request manual input when appropriate. Never invent readings.

**FR-017  [P1]  Manual observations.** Accept screenshots or typed observations with timestamp, source and manual/unverified status.

| Metric | Proposed refresh target |
| --- | --- |
| BTC price / candles | 1–5 s / timeframe-dependent |
| Spot & futures CVD; liquidations | 5–30 s |
| OI | 15–60 s |
| Funding / heatmap | 1–5 min |
| Options IV & Greeks | 5–30 s |
| Global quotes | 15–60 s during relevant sessions |
| News | 1–5 min |
| ETF / on-chain | Source-dependent; poll ETF until finalised |

Refresh frequency does not imply source freshness. Delayed market feeds and closed sessions must be labelled; exact targets and availability remain provisional.

### 3.3 Historical data management

**FR-018  [P0]  Historical database.** Persist time-series observations; query by date/time, asset, exchange, indicator, timeframe and provider.

**FR-019  [P0]  Frozen snapshots.** Preserve the exact inputs used for each analysis so later price changes and revisions do not alter historical evidence.

**FR-020  [P1]  Backfilling.** Retrieve permitted historical data and distinguish backfilled observations from real-time captures.

**FR-021  [P0]  Normalisation.** Standardise timestamps, currencies, contract units, percentages, funding intervals and Greek conventions; preserve differences in scope/methodology.

**FR-022  [P0]  Versioned observations.** Retain revised values and support both as-originally-known and corrected/finalised views.

### 3.4 Core Bitcoin analysis engine

**FR-023  [P0]  Comprehensive analysis.** Combine available price, derivatives, options, ETF, macro and news evidence to assess structure, momentum, volatility, pressure, risk and opportunities. Use shared technical indicators and relevant cross-market observations; specify required and optional inputs for each evaluation.

**FR-024  [P0]  Multi-timeframe analysis.** Detect trends, ranges, swing structure, breakouts/breakdowns, support/resistance and momentum changes; highlight timeframe conflicts. Use candle-based indicators across configured timeframes; distinguish directional movement, trend strength, momentum and volume evidence.

**FR-025  [P0]  Order flow.** Analyse price, spot/futures CVD, OI, funding, volume and liquidations; identify plausible spot/futures-led moves, covering, liquidation, positioning, absorption, accumulation and traps without claiming certainty.

**FR-026  [P0]  Divergences.** Detect price/CVD, price/OI, spot/futures CVD, ETF/price and cross-market divergences; provide timeframe, magnitude and evidence.

**FR-027  [P0]  Macro analysis.** Assess monetary policy, inflation, employment, yields, dollar, equities, oil and geopolitical developments; separate immediate and medium-term implications.

**FR-028  [P0]  Institutional analysis.** Evaluate ETF trends, institutional participation and price/flow divergences.

**FR-029  [P0]  Options positioning.** Assess IV changes, term structure, call/put positioning, strikes, expiries and hedging; do not infer dealer gamma direction solely from OI.

**FR-030  [P0]  Price levels.** Identify support/resistance, swings, psychological/volume levels, liquidation clusters, strike concentrations, max pain and prior levels; retain source, time, timeframe, significance and status.

**FR-031  [P1]  Market regimes.** Classify bullish/bearish trend, range, volatility expansion/compression, liquidation/event-driven conditions and accumulation/distribution candidates.

**FR-032  [P0]  Directional bias.** Provide separate intraday, short-term, higher-timeframe, macro and institutional biases with supporting and opposing evidence.

**FR-033  [P0]  Conditional scenarios.** Generate bullish, bearish and consolidation hypotheses with entry/activation zone, confirmation, targets, invalidation, timeframe, evidence, contradictions, confidence and validity period; not automatic execution signals.

**FR-034  [P0]  Confidence.** Assess freshness, coverage, consistency, agreement and conditions; distinguish confidence from calibrated success probability.

**FR-035  [P1]  Hybrid analysis.** Perform deterministic calculations programmatically; separate AI interpretation and link it to supporting observations.

### 3.5 Reporting

**FR-036  [P0]  Scheduled analysis.** Generate reports on configurable schedules; initially support the existing daily workflow.

**FR-037  [P0]  On-demand analysis.** Allow manual runs; retrieve and validate fresh inputs before analysis.

**FR-038  [P1]  Incremental updates.** Generate concise updates highlighting significant changes without regenerating full reports unnecessarily.

**FR-039  [P0]  Report structure.** Include executive summary, snapshot, changes, multi-timeframe analysis, macro/news, order flow, liquidations, ETF flows, options positioning, expected moves, levels, scenarios, upcoming events, checklist, bias, reliability and sources.

**FR-040  [P0]  Archive.** Save unique ID, generation/data-cutoff times, snapshot, conclusions, levels, scenarios, sources, limitations and engine version; support browsing, search and filters.

**FR-041  [P0]  Report versions.** Preserve originals when reports are updated or corrected.

**FR-042  [P1]  Run status.** Show pending, running, completed, partial or failed states and missing sections.

### 3.6 Historical intelligence

**FR-043  [P0]  Previous-run comparison.** Automatically compare relevant observations with the preceding report; calculate absolute and percentage differences where valid.

**FR-044  [P0]  Multi-period comparison.** Compare previous analysis, hour, day, week, month and custom periods.

**FR-045  [P0]  Conclusion tracking.** Track whether earlier conclusions remain valid, strengthen, weaken or become invalid.

**FR-046  [P0]  Level lifecycle.** Persist levels and track identified, approached, tested, respected, broken, reclaimed, invalidated and expired states; support reclassification following confirmation.

**FR-047  [P1]  Scenario lifecycle.** Track awaiting confirmation, activated, target reached, invalidated, expired and inconclusive states against subsequent observations.

**FR-048  [P2]  Historical analogues.** Identify comparable historical conditions using volatility, CVD, funding, OI, liquidations and macro context.

**FR-049  [P1]  Context retrieval.** Retrieve relevant prior reports, levels, observations and unresolved hypotheses for new runs without relying on conversational memory.

**FR-050  [P2]  Point-in-time reconstruction.** Reconstruct historical markets using information known at the selected time, excluding later observations.

### 3.7 Dashboard and user interface

**FR-051  [P0]  Overview.** Show BTC price/change, bias, regime, volatility, OI, CVD, funding, liquidations, critical levels, active scenarios, catalysts and freshness without requiring full report reading. Also show ETF net flow and trend, important BTC-related news, economic events, and related-asset trends. Provide compact market metrics including separate spot and futures CVD readings and their comparison periods.

**FR-052  [P0]  Interactive price chart.** Provide candles, zoom/pan, timeframes, history, indicator overlays, levels, liquidation/scenario overlays and event markers. Support candlestick, line and area views, independently selectable indicator overlays/panes, parameter controls and expanded chart viewing. Default enabled series: volume, RSI, MACD, OBV, spot CVD and futures CVD; include DMI (+DI, −DI, ADX) as a selectable indicator.

**FR-053  [P0]  Aligned charts.** Show price, spot/futures CVD, OI, funding and liquidations with synchronised time ranges and crosshairs where supported. Allow independent visibility of each series; preserve synchronized timestamps and missing-data gaps across panels.

**FR-054  [P0]  Report result screen.** Provide expandable sections, summary cards, interactive charts, comparisons, scenario visuals, supporting evidence, links and timestamps. Distinguish the latest report from a historical report; provide section navigation and a route to supporting evidence without replacing preserved report data.

**FR-055  [P0]  Key insights.** Prioritise what changed, why it matters, bias, critical levels, active scenarios, catalysts and invalidated assumptions.

**FR-056  [P0]  Comparison interface.** Compare two or more reports with charts, tables and highlighted differences.

**FR-057  [P1]  Timeline.** Show chronological observations, reports, level events, scenario outcomes and news.

**FR-058  [P1]  Detail views.** Provide dedicated derivatives, options, macro, ETF and liquidation pages. Include dedicated spot, futures, news/events and historical-data views. Provide quick detail panels from Overview metrics and related assets, with full-page navigation.

**FR-059  [P0]  Custom workspace.** Allow rectangular drag, edge and corner resize and keyboard placement in the 3 × 3 outer grid and the bounded inner grids under FR-110 and FR-112. Provide direct surface or header dragging, previews, locks and independent visibility. Swap equal rectangles and resolve unequal allocations deterministically. Commit a valid complete configuration, including retained overflow when permitted by FR-116.

**FR-060  [P0]  Live versus historical.** Clearly separate live observations from a selected report's preserved snapshot.

### 3.8 Options strategy

**FR-061  [P0]  Options workspace.** Present bias, expected move, IV and its direction, expiries, strikes, Greeks, spread and conditional setups.

**FR-062  [P0]  Expected move.** Calculate IV-based movement for configurable holding periods including 1, 2, 4, 8 and 24 hours using price, annualised IV and horizon.

**FR-063  [P0]  Existing calculators.** Retain OptionPilot calculators; populate inputs with available verified market/contract data. Make the calculator available on a dedicated page and within the options-buying strategy workspace using shared components. Preserve existing financial behaviour and saved scenarios except for explicitly approved corrections; retain manual operation without live feeds.

**FR-064  [P1]  Strike/expiry comparison.** Compare ATM, OTM, ITM and deep ITM contracts by premium, Greeks, spread, fees, ROI and break-even move.

**FR-065  [P0]  Premium projection.** Estimate premium changes from signed BTC movement, delta, gamma, theta, vega, IV changes and holding time; disclose approximation limits.

**FR-066  [P0]  Costs.** Estimate net profitability including applicable fees, spread, taxes and multipliers; version and configure fee schedules.

**FR-067  [P1]  Trade planning.** Evaluate conditional BTC entry, target, invalidation, corresponding premiums and holding periods.

**FR-068  [P0]  Risk warnings.** Flag theta decay, wide spreads, IV contraction, insufficient movement, poor liquidity and imminent expiry.

### 3.9 Futures strategy

**FR-069  [P1]  Futures workspace.** Provide futures-oriented analysis using price structure, funding, OI, CVD and liquidation data.

**FR-070  [P1]  Sizing and leverage.** Estimate position size, margin, leverage, risk per trade and reward/risk ratio.

**FR-071  [P1]  Liquidation estimate.** Estimate liquidation price under exchange-specific margin rules and assumptions.

**FR-072  [P1]  Trade planning.** Support conditional long/short entry zones, targets, stops and estimated net P/L.

**FR-073  [P1]  Crowding.** Identify potential crowded positions, excessive funding, leverage accumulation and cascade risks.

### 3.10 Spot accumulation strategy

**FR-074  [P1]  Spot workspace.** Present longer-term market intelligence for accumulation rather than leveraged intraday trading.

**FR-075  [P1]  Accumulation zones.** Identify potential zones using higher-timeframe structure, ETF flows, valuation, historical support and on-chain data.

**FR-076  [P1]  Accumulation planning.** Support staggered purchases, capital allocation and average acquisition price calculations.

**FR-077  [P2]  Cycle analysis.** Evaluate historical cycles, drawdowns, recoveries and valuation conditions.

**FR-078  [P2]  Portfolio records.** Allow tracking of holdings, acquisition prices and unrealised P/L.

### 3.11 Economic calendar and expiries

**FR-079  [P0]  Economic events.** Maintain economic releases, central bank meetings, speeches and relevant financial events.

**FR-080  [P1]  Release outcomes.** Record previous, consensus, actual and revised values when available.

**FR-081  [P0]  Options expiries.** Track daily, weekly, monthly and quarterly expiries with notional OI, max pain and settlement times where available.

**FR-082  [P0]  Timezone.** Store consistent timestamps and display IST by default.

**FR-083  [P1]  Event impact.** Measure BTC price and volatility before and after major events.

### 3.12 Monitoring and alerts

**FR-084  [P1]  Level monitoring.** Monitor selected support, resistance, liquidation and scenario levels.

**FR-085  [P1]  Indicator alerts.** Support configurable changes in OI, CVD, funding, volatility, liquidations and macro indicators.

**FR-086  [P1]  Scenario alerts.** Notify when configured confirmation or invalidation conditions are met.

**FR-087  [P1]  Event reminders.** Provide configurable reminders for releases and significant expiries.

**FR-088  [P0]  Data failures.** Notify when critical feeds are unavailable or exceed permitted freshness thresholds.

**FR-089  [P1]  Alert management.** Create, modify, disable and review alerts; suppress duplicates as appropriate.

### 3.13 Evaluation and improvement

**FR-090  [P1]  Scenario outcomes.** Evaluate activated scenarios against subsequent market behaviour.

**FR-091  [P2]  Analytical performance.** Measure directional accuracy, target achievement, invalidation frequency and confidence calibration where justified.

**FR-092  [P2]  Level effectiveness.** Evaluate frequency and magnitude of price reactions at identified levels.

**FR-093  [P2]  Backtesting.** Test defined strategies using point-in-time data, fees, slippage and disclosed execution assumptions.

**FR-094  [P1]  Feedback.** Allow annotations, observations and identification of inaccurate or incomplete conclusions.

**FR-095  [P1]  Framework versions.** Version analysis rules, scoring, prompts and models; link outcomes to the original framework.

### 3.14 Administration

**FR-096  [P0]  Provider registry.** Maintain providers, metrics, refresh intervals, quotas and connection status.

**FR-097  [P0]  System health.** Show API health, last successful retrieval, availability, failed jobs and database health.

**FR-098  [P1]  Settings.** Configure schedules, timeframes, strategy preferences and indicators. Support local UI preferences for light/dark/system themes (system default), English initially, layout, indicator selection and sidebar visibility. Keep analysis settings distinct from presentation preferences.

**FR-099  [P1]  Export.** Support CSV, JSON and printable reports subject to data rights.

**FR-100  [P0]  Access control.** Protect personal settings, historical analyses and trading records through authentication and authorisation.

### 3.15 Shared analytical capabilities and workspace controls

**FR-101  [P0]  Common data feed.** Provide a shared, typed data interface for validated and normalised raw observations and derived metrics. Support mock/manual, live and historical sources through compatible interfaces as those sources become available. Expose timestamps, units, coverage, source and availability; avoid duplicating collection and calculations across consumers.

**FR-102  [P0]  Technical indicator engine.** Provide reusable calculations from appropriately sourced candle/volume history: RSI, MACD, OBV, SMA, EMA, VWAP, ATR, Bollinger Bands, DMI (+DI, −DI, ADX), Stochastic RSI and volume. Support volume profile and CVD panels where the necessary trade/volume data is available; do not substitute OHLCV-derived estimates for actual aggressor-side CVD. Define parameters, warm-up, units, formulas, limits and tests in the AES.

**FR-103  [P0]  Cross-module access.** Make relevant BTC, spot, futures, options, technical indicators, ETF flows, related assets, news, economic events and historical context accessible to all market and strategy analysis modules. Each evaluation shall declare its required and optional inputs; missing inputs shall degrade only affected evaluations. Do not require all metrics for every calculation.

**FR-104  [P0]  Presentation independence.** Hiding indicators, switching chart timeframes or changing layouts shall change only the presentation, not the configured analysis timeframes, data acquisition or calculations. Analysis shall not depend on dashboard components being mounted or a browser remaining open once scheduled backend services are implemented.

**FR-105  [P0]  Workspace layout and navigation.** Provide direct dashboard layout editing, named dashboard templates and a reset to the original layout. Retain a collapsible desktop sidebar, responsive mobile drawer, dismissible related markets, section expansion and local preferences.

**FR-106  [P0]  Related markets and contextual summaries.** Provide a related-assets watchlist with latest value, change, trend chart, selectable comparison timeframe, timestamps and session/freshness status. Show ETF daily net flow, inflows/outflows, recent trend, cumulative flow and streak where available, distinguishing preliminary and final data. Show important BTC-relevant news summaries plus expandable detail, source, timestamp and original link.

**FR-107  [P0]  Quick inspection.** Selecting a supported metric or related asset shall open a detail drawer on desktop or bottom sheet on mobile without losing workspace state; show values, comparison period, chart, explanation, timestamps, source and full-page navigation as available.

**FR-108  [P0]  Demonstration and empty states.** Provide switchable demonstration and empty-data modes for development and UI inspection. Mark demonstration content visibly, show unavailable observations without misleading zero values, and distinguish future placeholder functionality from operational capabilities. Demonstration datasets shall not enter production analyses, alerts or historical records as real observations.

**FR-109  [P0]  Market categories and asset registry.** Home shall link to Indian markets, US markets, Crypto, Commodities, Metals and Coming soon. All category pages shall be navigable. Initially, Crypto alone shall offer Bitcoin. The asset registry shall define identities, symbols, quote units, catalogues, charts, pages and defaults. Compose workspaces from this registry and preserve compatible calculator and Bitcoin routes.

**FR-110  [P0]  Dynamic primary grids.** Each primary workspace shall allocate Cards, Graphs and Markets as valid nonoverlapping rectangles in a 3 × 3 outer grid without entity-specific orientation limits. Retain the reset allocations. Each entity shall adapt between 3 × 2 and 2 × 3 inner subdivisions per outer tile, yielding six inner cells per allocated outer tile. Apply capability-specific minimum item dimensions. Support zero to 54 configured items per entity and Grid, scrollable vertical List and scrollable horizontal Strip presentations. Configured items and their settings survive mode switches. Grid visibility depends on placement, dimensions and capacity. Permit repeated graph instances with independent settings and limit ordinary metric or market definitions to one instance per entity, including when converted. Catalogue size is independent of the configured-item limit.

**FR-111  [P0]  Linked and converted charts.** Eligible Cards and Markets shall add linked charts through actions or by dragging into Graphs. Keep the original card when adding a graph. Existing cards shall switch between compact metrics and chart-only rendering. When converting, compact and reflow ordinary cards where possible, retain all visible cards, and reject placements that cannot fit. Converted charts shall support larger rectangles where space permits.

**FR-112  [P0]  Information workspace.** Retain one separately configurable and persistent 3 × 3 Workspace 2 below the two primary workspaces, with its page-specific searchable catalogue and add, remove, drag and resize interactions. Defer detailed analytical content.

**FR-113  [P0]  Independent search.** Provide specific search controls for app navigation, assets, metrics, markets, graphs, chart indicators and information panels. Item search shall identify displayed entries and allow independent visibility changes.

**FR-114  [P0]  Dashboard, workspace and chart templates.** Provide separate versioned template models for complete dashboards, individual primary workspaces and single charts, with applicable global and page directories and save, save as, load, rename, duplicate, delete and reset operations. Retain last-used settings independently. Snapshot chart settings by value. Permit compatible cross-page loads after complete destination validation. Reject incompatible loads without partial changes. Migrate legacy primary configurations into 1A, initialize 1B and retain Workspace 2, selected items, chart settings and usable legacy records. Preserve calculator data.

**FR-115  [P0]  Chart display and synchronization.** Provide chart display, indicator parameters, appearance and panes, overlay and critical-level controls. Approved metrics and indicators shall support standalone graph entities with independent settings, timeframes and templates. Chart catalogues shall distinguish attaching a pane from creating a standalone graph. Charts shall have independent views by default and optional range and crosshair synchronization. In Increment 0 unsupported fixture parameters shall report unavailable, manual vertical viewport persistence applies to `regular` scale mode, and `logarithmic` and `percentage` modes restore horizontal history with automatic vertical scaling (`CR-026`).

**FR-116  [P0]  Resize overflow.** When explicit resizing or capacity reduction cannot place all affected items after rearrangement and eligible compaction, retain displaced items and settings in non-destructive overflow. Preview the result, show an overflow count and access, and explain committed overflow with OK and Do not show again. Suppression affects the explanation only. Attempt deterministic restoration when capacity becomes available. Reject ordinary moves and conversions that cannot produce a safe layout without creating overflow.

**FR-117  [P0]  Entity focus.** Provide one-click entity maximize, minimize and restore in each primary workspace. Maximize one entity per workspace temporarily with all nine outer tiles and 54 inner cells. Keep minimized entities accessible by compact header restore buttons. Allow chart-setting edits during focus, disable geometry edits, preserve normal geometry and end focus on refresh. Preserve the individual chart expansion modal. In-section individual graph maximization is deferred.

**FR-118  [P0]  Primary workspace instances.** Compose independent 1A and 1B workspaces in that order on all applicable existing AssetWorkspace pages, reusing the same workspace components and grid engine. Preserve page-specific catalogues and functions. Each instance has independent geometry, items, chart settings, presentation, transient interactions and chart synchronization. Initially 1B has empty configurable entities. Support an extensible instance model. Additional user-created workspaces are deferred.

The owner-approved [Increment 1C specification](increments/increment-01c-design-system.md) refines these requirements through UX-01–20. UX-01 updates the focused projection and editing conditions under FR-117. UX-17 and UX-18 extend the presentation and template behavior under FR-110, FR-112 and FR-114. The [1C traceability matrix](increments/increment-01c-traceability.md) identifies the applicable FR and NFR for each acceptance check.

## 4. Non-functional requirements

**NFR-001  [P0]  Freshness.** Set configurable maximum observation age by metric and distinguish retrieval cadence from underlying latency.

**NFR-002  [P0]  Accuracy.** Use validated formulas, consistent units and numerical precision; automate tests for critical calculations.

**NFR-003  [P0]  Performance.** Meet the provisional targets below under normal tested conditions; report degraded performance.

**NFR-004  [P0]  Reliability.** Use bounded retries, fallbacks and partial operation; a single provider outage shall not crash the system.

**NFR-005  [P0]  Availability.** Target 99.5% monthly platform availability; track provider outages separately. Target subject to infrastructure validation.

**NFR-006  [P1]  Scalability.** Support growing time-series volumes, exchanges and indicators without fundamental redesign.

**NFR-007  [P0]  Maintainability.** Keep integrations, calculation logic, analytics, strategy modules and presentation independently maintainable. Calculation modules shall consume structured inputs independently of data-provider and UI implementation details.

**NFR-008  [P1]  Extensibility.** Allow additional analytical modules and strategies without redesigning the core. Support the initial BTC-focused product while allowing additional primary assets in future without fundamental redesign.

**NFR-009  [P0]  Security.** Keep credentials server-side; use encrypted transport, secure authentication and database permissions. No trading permissions required.

**NFR-010  [P0]  Integrity.** Use validation and database constraints to avoid duplicate, corrupted or inconsistent records.

**NFR-011  [P0]  Traceability.** Link conclusions to supporting observations, sources, timestamps and framework version.

**NFR-012  [P0]  Reproducibility.** Preserve inputs/configuration for deterministic replay and retain original AI output where regeneration is not identical.

**NFR-013  [P0]  Usability.** Prioritise rapid comprehension, readable displays and efficient navigation during market activity.

**NFR-014  [P0]  Responsiveness.** Support desktop, tablet and mobile browsers; optimise dense charts for desktop and critical content for mobile.

**NFR-015  [P0]  Visual consistency.** Use consistent terminology, units, chart and directional conventions; do not rely on colour alone.

**NFR-016  [P0]  Observability.** Log ingestion, analysis execution, provider failures and processing errors.

**NFR-017  [P0]  Cost efficiency.** Measure and minimise repeated retrieval, storage and AI-generation costs.

**NFR-018  [P0]  Backup and recovery.** Provide automated backups and tested restoration; proposed RPO 24 hours and RTO 4 hours.

**NFR-019  [P0]  Analytical safeguards.** Distinguish facts, calculations, estimates, hypotheses and gaps; prohibit fabricated observations, sources and signals.

**NFR-020  [P0]  Licensing.** Collect, store, display and export third-party data only as permitted by provider terms.

**NFR-021  [P0]  Evaluation integrity.** Prevent look-ahead bias; disclose missing data, methods and execution assumptions.

**NFR-022  [P0]  Accessibility.** Support keyboard navigation, visible focus, labelled controls, readable contrast and responsive chart containers. Provide non-colour status labels and usable mobile detail panels.

**NFR-023  [P0]  Compatibility and isolation.** Preserve existing calculator behaviour, scenario storage compatibility and user preferences through incremental changes unless explicitly approved. Keep demonstration, empty, live and historical data states distinct; prevent fictional data from being interpreted as observed market data.

**NFR-024  [P0]  Workspace design tokens.** Centralize the approved dark palette and typography in the Increment 0 specification. Use an accessible provisional light palette and system preference. Keep financial text contrast legible and retain the approved base gain and loss chart colours.

**NFR-025  [P0]  Adaptive grid sizing.** Measure the usable area after sidebar, topbar, page and workspace controls. Fit each primary workspace’s regions inside its supported desktop allocation. Provide keyboard alternatives to pointer geometry editing. Preserve readable narrow stacking, navigation and scrolling while retaining desktop configurations. Advanced mobile configuration, touch manipulation and cross-device synchronization are deferred.

### 4.1 Provisional performance targets

| Operation | Target |
| --- | --- |
| Initial dashboard load | ≤ 3 seconds |
| Cached historical report | ≤ 2 seconds |
| Chart timeframe switch | ≤ 2 seconds |
| Display update after ingestion | ≤ 2 seconds |
| Comprehensive analysis | ≤ 120 seconds |

Targets are planning objectives, not verified service guarantees. Test conditions, data volumes, provider latency and acceptable degradation must be defined during system design.

## 5. Acceptance criteria

The [final desktop acceptance record](REQUIREMENTS_CHANGE_REGISTER.md#final-desktop-acceptance-refinement) maps UAT-001 through UAT-038 to the existing functional, non-functional and Increment 0 requirements. The approved refinements preserve the integer outer 3×3 grid, adaptive subdivisions, six inner cells per outer tile and 54 configured items per entity. The [Increment 0 test plan](increments/increment-00-workspace-test-plan.md) defines the evidence required for acceptance.

The dynamic workspace refinement uses the [Increment 0 acceptance criteria](increments/increment-00-ui.md#8-acceptance-and-verification-matrix), [planned checks](increments/increment-00-workspace-test-plan.md) and [requirements traceability matrix](increments/increment-00-workspace-traceability.md). Approval and verification apply to the relevant increment scope.

- Automatic market ingestion with timestamps and explicit stale/missing states.

- Persistent historical observations and immutable/versioned analysis snapshots.

- New analyses compare relevant previous readings and preserve supporting evidence.

- Interactive overview and result screens expose bias, levels, scenarios and sources.

- Existing options tools are integrated; strategy-specific information remains distinct.

- Individual feed failures degrade affected sections without fabricating current values.

- Critical calculations and snapshot retrieval pass repeatable tests.

- Overview includes ETF flows, relevant news, related assets and configurable technical indicator panels; default layout and navigation match approved preferences.

- Shared raw and derived observations can be consumed by futures, spot and options modules without UI dependency or duplicate calculation logic.

- Quick inspection, demo/empty modes, theme/preferences and responsive navigation work without disrupting calculator functionality or misrepresenting data.

## 6. Constraints, dependencies and open decisions

Data subscriptions, coverage, historical retention, storage rights, rate limits and CoinDCX-specific contract access require verification. Heatmaps and gamma exposure are estimates; source delays and market closures are unavoidable. AI analysis is uncertain and shall not guarantee outcomes. The initial product is read-only decision support.

| Open decision | Required resolution |
| --- | --- |
| API coverage / cost | Validate endpoint availability, timeframes, latency, quotas and licensing; choose sources and fallbacks. Preliminary unverified candidate leads are consolidated in [API feasibility](research/API_FEASIBILITY.md) and [Commercial data rights](research/COMMERCIAL_DATA_RIGHTS_AND_COSTS.md). |
| Deployment and database | Retain the existing React/TypeScript application and Cloudflare Pages deployment for the UI foundation; verify future backend topology, storage/retention, backup and operating budget. Preliminary sizing estimates are in [Database and storage feasibility](research/DATABASE_AND_STORAGE_FEASIBILITY.md). |
| Analysis engine | Specify metric definitions, formulas, signals, thresholds, scenario rules, confidence and test datasets in the AES. No thresholds are validated by this SRS. Candidate metric IDs are drafted in [Financial Metric Dictionary](research/FINANCIAL_METRIC_DICTIONARY.md) (unvalidated). |
| User access and UI | Overview layout, default indicators, quick inspection, themes and navigation are agreed; confirm private/public scope and permissions before account/backend implementation. Visualization leads are in [Visualization feasibility](research/VISUALIZATION_FEASIBILITY.md). |
| Implementation sequence | Follow the agreed increments: UI skeleton (released in v3.0.0); common feed (approved in [Increment 1A spec](increments/increment-01a-common-data-feed.md)); shared technical indicators; futures, spot, options calculations; API integration; database/history; remaining features. Detail scope and tests in each increment specification; confirm service levels. |

Structural references: supplied academic SRS (Insurance Claim Processing and Fraud Detection System, Iteration 1) and Karl E. Wiegers SRS template (1999). Adapted for concise product requirements; academic-only sections omitted. Detailed architecture, API feasibility, database schema, UI mockups and implementation roadmap are separate design deliverables. Iteration 3 incorporates the approved Increment 0 design. The calculator-specific recovery specifications remain authoritative for calculator behavior. The UI foundation does not require live data, new financial calculations or a database. Full product acceptance remains distinct from incremental acceptance.

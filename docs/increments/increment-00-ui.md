# OPTIONPILOT
## Increment 0 — Application Foundation & UI Skeleton
Bitcoin Market Intelligence & Trading Analysis Platform

OP-IS-000 • Version 1.0 • 04 December 2026 • Draft for review

### Revision history
| Version | Date | Summary |
| --- | --- | --- |
| 1.0 | 04 Dec 2026 | Consolidated approved UI preferences, DMI amendment, implementation scope, architecture, acceptance and release gates. |

## 1. Objective and implementation baseline
Transform the existing calculator into an extensible, navigable Bitcoin market intelligence workspace. Preserve the calculator's existing approved functionality, user records and release infrastructure. Implement interface behaviour, not new analytical algorithms or live services. Relevant product requirements: PLATFORM_SRS.md Iteration 2, especially FR-051–055, 058–060, 063, 098, 102–108 and NFR-007, 013–015, 022–023. Product requirements are only partially satisfied by this UI increment.

Prerequisite: complete V2 audit corrections, approve and verify the stable calculator baseline, then approve this specification. At issue, V2 is unreleased and two audit corrections are underway. Confirm actual branch, commit, source tree, dependencies, clean or understood Git state, existing tests and build before work. Proposed feature branch: feature/platform-increment-0-ui, based on the approved stable baseline. Do not select a software version yet.

## 2. Approved design decisions
| Aspect | Decision |
| --- | --- |
| Visual style | Hybrid trading terminal and analytics dashboard; compact, readable financial data. |
| Default layout | Balanced; also Chart focus and Data focus presets. |
| Navigation | Collapsible desktop sidebar, mobile drawer, Overview landing page. |
| Related assets | Visible by default on desktop; collapsible, independent comparison timeframe. |
| Default indicators | Volume, RSI, MACD, OBV, separate spot CVD and futures CVD. |
| Additional indicators | DMI (+DI, −DI, ADX) selectable; other planned indicators available as appropriate. |
| Details and news | Quick detail drawer/sheet with full-page link; news summary and expandable detail. |
| Calculator | Dedicated page and Options Buying integration using shared implementation. |
| Settings | System theme default; light/dark options, English initially, IST display; preserve saved settings. |
| Data and assets | Switchable demo/empty modes; BTC primary with extensible asset model. |

DMI is the corrected interpretation of the earlier “drive” indicator. It is selectable, not part of the confirmed default series. Retain the existing V2 contract quantity, BTC multiplier and quantity increment fields; a simplification is deferred unless separately approved.

<!-- page -->
## 3. Functional implementation requirements
IDs below retain the previously discussed UI-001–052 numbering. Requirements apply to interface functionality; mock data and placeholders must not be presented as operational analysis.

### 3.1 Application shell
| ID | Requirement |
| --- | --- |
| UI-001 | Shared application shell across pages. |
| UI-002 | Collapsible desktop navigation sidebar. |
| UI-003 | Mobile navigation drawer with accessible focus management. |
| UI-004 | Persistent common header. |
| UI-005 | Client routing, direct links, browser back/forward and safe unknown-route handling. |
| UI-006 | Overview as default landing page. |
| UI-007 | Light, dark and system themes; system default for new users. |
| UI-008 | Persist interface preferences locally without changing calculator records. |
| UI-009 | Extensible asset selection; BTC initially the only primary analysis asset. |

### 3.2 Overview dashboard
| ID | Requirement |
| --- | --- |
| UI-010 | Balanced, Chart focus and Data focus predefined layouts. |
| UI-011 | Balanced default. |
| UI-012 | Compact market metric tiles, with units and comparison periods. |
| UI-013 | Central interactive candlestick workspace. |
| UI-014 | Independently selectable indicator panels and overlays. |
| UI-015 | Default Volume, RSI, MACD, OBV and separate spot/futures CVD panels; DMI selectable. |
| UI-016 | Related assets panel, visible by default on desktop and collapsible. |
| UI-017 | ETF flow summaries and historical flow chart containers. |
| UI-018 | Important BTC-related news summaries and expandable news detail. |
| UI-019 | Spot/futures order-flow summaries. |
| UI-020 | Market insights, important levels, scenarios and significant changes. |
| UI-021 | Upcoming economic events and options expiries. |
| UI-022 | Expansion of individual dashboard sections. |

### 3.3 Charting and visualisation
| ID | Requirement |
| --- | --- |
| UI-023 | Candlestick, line and area chart modes. |
| UI-024 | Timeframes 1m, 3m, 5m, 15m, 30m, 1h, 4h, 1D, 1W; missing demo series explicitly unavailable. |
| UI-025 | Zoom, pan and crosshair inspection. |
| UI-026 | Synchronized visible ranges and timestamps/crosshairs across indicator panes. |
| UI-027 | Indicator visibility and settings controls; no new indicator calculations. |
| UI-028 | Chart expansion/full-screen viewing with return to previous layout. |
| UI-029 | Reusable sparklines and bar charts. |
| UI-030 | Chart visibility independent of calculation/analysis settings. |

<!-- page -->
### 3.4 Quick detail panels
| ID | Requirement |
| --- | --- |
| UI-031 | Select supported metrics or related assets to open details. |
| UI-032 | Preserve dashboard state while inspecting details. |
| UI-033 | Desktop right drawer, mobile bottom sheet. |
| UI-034 | Metric description, value/change, chart, period, timestamps and source fields. |
| UI-035 | Working link to corresponding detailed page. |

### 3.5 Remaining pages
| ID | Requirement |
| --- | --- |
| UI-036 | Reusable market intelligence page template. |
| UI-037 | Futures, Spot, Options, Macro and ETF pages. |
| UI-038 | News and Economic Events views (combined route with sections). |
| UI-039 | Comprehensive analysis report template. |
| UI-040 | Analysis history and historical market data views. |
| UI-041 | Levels and scenarios view. |
| UI-042 | Options Buying, Futures Trading and Spot Accumulation strategy views. |
| UI-043 | Existing calculator on dedicated route and within Options Buying, shared logic and state. |
| UI-044 | Alerts, Data Health, Profile and Settings views. |
| UI-045 | Clearly distinguish placeholders from implemented functionality. |

### 3.6 Data presentation and demonstration
| ID | Requirement |
| --- | --- |
| UI-046 | Switchable demonstration and empty modes. |
| UI-047 | Visible demo labels on fictional content. |
| UI-048 | Missing observations shown as unavailable, not zero. |
| UI-049 | Source, timestamp, unit and comparison-period fields. |
| UI-050 | Fresh, delayed, stale, unavailable and demo display states; preliminary/final/session labels as relevant. |
| UI-051 | Separate demo datasets from components. |
| UI-052 | Structured display interfaces ready for later common feed integration. |

## 4. Non-functional implementation requirements
| ID | Requirement |
| --- | --- |
| UI-NFR-01 | Responsive desktop, tablet and mobile layouts. |
| UI-NFR-02 | No existing calculator regression. |
| UI-NFR-03 | UI independent of new market calculation logic. |
| UI-NFR-04 | Readable contrast in all themes. |
| UI-NFR-05 | Keyboard navigation, visible focus and accessible labels. |
| UI-NFR-06 | Chart resizing without container overflow. |
| UI-NFR-07 | Preferences survive refresh. |
| UI-NFR-08 | Existing saved calculator scenarios remain accessible. |
| UI-NFR-09 | Automated tests and production build pass. |
| UI-NFR-10 | No external market API or paid services required. |
| UI-NFR-11 | Demonstration data never represented as current market observations. |
| UI-NFR-12 | Static Cloudflare Pages deployment compatibility. |

<!-- page -->
## 5. Navigation and page templates
| Group | Page | Route |
| --- | --- | --- |
| Workspace | Overview | / |
| Workspace | Comprehensive analysis | /analysis |
| Market intelligence | Futures | /markets/futures |
| Market intelligence | Spot | /markets/spot |
| Market intelligence | Options | /markets/options |
| Market intelligence | Macro | /markets/macro |
| Market intelligence | ETF flows | /markets/etf |
| Market intelligence | News & events | /markets/events |
| Strategies | Options buying | /strategies/options |
| Strategies | Futures trading | /strategies/futures |
| Strategies | Spot accumulation | /strategies/spot |
| Research | Analysis history | /history/analysis |
| Research | Historical data | /history/market |
| Research | Levels & scenarios | /research/levels |
| Utilities | Calculators | /calculators |
| Utilities | Alerts | /alerts |
| Utilities | Data health | /data-health |
| Account | Profile | /profile |
| Account | Settings | /settings |

19 primary routes. A liquidation detail section belongs within Futures initially; related assets link to the relevant market view (with selected asset context where feasible). Dedicated liquidation subroutes and additional full asset analysis pages may follow. Preserve access to existing calculator saved plans, Help and mathematical notes through the calculator workspace. Verify direct URL refresh under static hosting.

### 5.1 Market intelligence and analysis
Use a common market-page layout: asset/exchange/timeframe/status header, market metrics, aligned charts, individual metric analysis, combined patterns, changes, cross-market context, conclusions and sources. Futures, Spot and Options specialise the metrics; ETF and Macro use appropriate session/series views. All unsupported calculations remain labelled placeholders.

Comprehensive analysis: latest vs historical modes, report identity, generation/cutoff times, executive summary, change summary, market structure, spot/futures, options, macro/ETF/news, levels, scenarios, events, monitoring and data quality. Provide a section index and expand/collapse controls; comparison, generation, archival and export actions remain unavailable unless explicitly simulated in demo mode. Never imply real stored reports exist.

Strategy templates: separate market description from trading suitability. Options Buying includes the working calculator; Futures Trading and Spot Accumulation display clearly marked future planning and risk sections. No new trading signals or execution. Research, alerts, data health and profile routes are structured placeholders; Settings has working local UI preferences.

<!-- page -->
## 6. Overview layout and interaction contract
### 6.1 Desktop arrangement
Use a shared header, left navigation, compact metric strip, central chart and right context watchlist. The chart occupies roughly 70–75% of the chart/context area when both panels are visible; adapt to viewport. Below: order flow, ETF and news/events cards, followed by analytical intelligence tabs or expandable sections. Header/navigation remain accessible while content scrolls. Collapsing the right panel or navigation frees chart space. Avoid excessive fixed heights and horizontal page overflow.

| Region | Contents |
| --- | --- |
| Metric strip | BTC price/change, bias/regime, OI, spot/futures CVD change, ATM IV, funding, ETF net flow and liquidations. Clearly show period and status. |
| Main chart | BTC candles, interval/type controls, indicator selection, expand and reset. Default six series; independently hide, collapse or scroll panes rather than squeezing all into an unreadable chart. |
| Right context | Related markets: ETH, ETH/BTC, gold, silver, oil, Nasdaq 100, S&P 500, Nvidia, DXY, VIX, US 2Y/10Y yields; other SRS assets as supported. Mini trends, units, periods, session and freshness. |
| Market summary | Spot/futures CVD, OI, funding/liquidations; daily ETF net/gross flows, recent cumulative trend/streak; important news and upcoming catalysts/expiries. |
| Intelligence | Patterns, levels, scenarios and changes since previous analysis. Demo evidence and limitations; empty mode shows unavailable. |

Balanced shows all regions. Chart focus maximises the chart and panes; Data focus prioritises metric/summary panels. Preserve navigation, selected settings and access to other content in each preset. Fully draggable/resizable widgets and arbitrary saved layouts are deferred.

### 6.2 Charts and detail views
Financial chart series use consistent timestamps and demo fixture values. Price overlays include EMA/SMA, VWAP and Bollinger Bands when supplied. Separate panes include volume, RSI, MACD, OBV, ATR, DMI/ADX, Stochastic RSI, spot/futures CVD, OI and funding where fixtures are supplied. Volume profile and level/scenario overlays may show clearly labelled examples; actual calculations and drawing tools are deferred. DMI displays +DI, −DI and ADX. Parameter changes may select existing demo fixtures, or show that calculation is not available; never fabricate recalculated indicator readings. Preserve gaps and synchronize panes. Cross-asset comparison and additional chart overlays are later capabilities unless supported by a simple coherent demo.

A metric/asset click opens a right drawer (desktop) or bottom sheet (mobile), not immediate navigation. Show value, change, comparison period, chart, explanation, source, observation time and status as available. Provide close, Escape, focus restoration and a working full-page link. The underlying chart and layout state remain intact. News has visible headlines plus expandable details; fictional news must not link to invented sources.

### 6.3 Responsive behaviour
Desktop layout adapts to tablet; mobile uses a navigation drawer and vertical page flow: BTC summary, scrollable metric strip, chart, critical insights, order flow, related assets, ETF, news/events, levels/scenarios. Chart expansion remains usable in landscape. Collapse or scroll indicator panes independently without clipping axes or hiding required controls. Use readable type, tabular numbers, consistent status labels and non-colour cues. Test 360px mobile, tablet and desktop, including keyboard and theme switching.

<!-- page -->
## 7. Implementation boundaries and work packages
Use PLATFORM_ARCHITECTURE.md for component boundaries and presentation contracts. Reuse React/TypeScript/Vite/CSS/Lucide. Proposed additions: React Router and Lightweight Charts; general chart library only if needed; compatible component/browser test tooling as appropriate. Confirm dependencies, licences, attribution and chart support before installation. Avoid broad upgrades. Retain calculator financial modules, migration behaviour and existing release workflows. Preserve package version unless release version explicitly approved.

| Package | Work and output |
| --- | --- |
| WP-01 | Verify stable V2 baseline, read AGENTS.md and approved docs, inspect actual files, test/build before edits, confirm dependencies. |
| WP-02 | Implement shell, routes, responsive nav, theme and local preferences; preserve calculator state. |
| WP-03 | Build shared metric/status/chart/detail components, display contracts and coherent demo/empty adapter. |
| WP-04 | Build Overview, three presets, charts, context, ETF/news/order flow and intelligence views. |
| WP-05 | Create remaining templates/routes and integrate the existing calculator without duplicating logic. |
| WP-06 | Run regression and new interaction tests, browser checks, update architecture/status/verification and report diff. |
| WP-07 | Propose release and rollback; execute staging/commit/push/PR/merge/deploy only with separate approval. |

Out of scope: production APIs, common feed implementation, actual technical indicators or new financial calculations, database, live quotes, real alerts, backend authentication, automated analysis, strategy execution, freeform widget customisation, advanced drawing tools and CoinDCX integration. Placeholders cannot simulate successful backend operations. No application code changes are authorised until the owner approves implementation.

## 8. Acceptance and verification matrix
| Test | Pass condition | Trace |
| --- | --- | --- |
| AC-01 Baseline | Approved V2 commit identified; existing test suite/build recorded; all intended source files included. | WP-01 |
| AC-02 Navigation | All 19 primary routes reachable; direct reload and back/forward work; sidebar/drawer operate with keyboard. | UI-001–009, 036–045 |
| AC-03 Layout | Balanced default, all 3 modes functional; desktop context collapsible; mobile usable. | UI-010–011, 016, 022 |
| AC-04 Charts | Type/interval, visibility, zoom/pan, synchronized crosshair/range and expand work with coherent fixtures; default series and selectable DMI verified. | UI-013–015, 023–030 |
| AC-05 Overview | All specified summaries, related assets, ETF, news and catalysts present; detail interactions and navigation work. | UI-012, 017–021, 031–035 |
| AC-06 Modes | Demo label and empty data everywhere applicable; no fake live data or misleading zeros; no demo writes to calculator/history. | UI-046–052 |
| AC-07 Preferences | Theme follows system by default; stored choices, layout and chart visibility survive reload. | UI-007–008, NFR-04/07 |
| AC-08 Calculator | Both routes share implementation; financial regression tests, draft/load/import, saved plans and settings work; no unapproved math/storage changes. | UI-043, NFR-02/08 |
| AC-09 Responsive | Desktop, tablet, 360px mobile, keyboard/focus, labels, contrast, chart resizing checked. | NFR-01/04–06 |
| AC-10 Build/review | npm test and npm run build pass (npm.cmd on Windows if needed); actual checks and limitations reported; static routing verified in preview before release. | NFR-09–12 |

Use independent calculator fixtures; report unexecuted tests and limitations. Increment acceptance is not full SRS acceptance. Follow DEVELOPMENT_WORKFLOW.md and RELEASE_PROCESS.md. Approve Git actions, including merge-triggered release/deployment, separately; verify the deployed version and rollback point.

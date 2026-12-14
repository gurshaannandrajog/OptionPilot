# OPTIONPILOT
## Increment 0 — Application Foundation & UI Skeleton
Bitcoin Market Intelligence & Trading Analysis Platform

OP-IS-000 • Version 1.4 • 14 December 2026 • Final desktop acceptance specification

### Revision history
| Version | Date | Summary |
| --- | --- | --- |
| 1.4 | 14 December 2026 | Reconciled the owner-approved desktop acceptance refinements with the existing grid and storage contracts. |
| 1.0 | 04 Dec 2026 | Consolidated approved UI preferences, DMI amendment, implementation scope, architecture, acceptance and release gates. |
| 1.1 | 04 Dec 2026 | Incorporates the released baseline, asset navigation, approved palette, bounded grids, chart conversion, catalogues and independent templates. |
| 1.2 | 05 Dec 2026 | Replaces presets with direct drag and resize, adds occupied-target arrangement and standalone indicator graphs, and sizes the grid to the usable workspace. |
| 1.3 | 14 Dec 2026 | Reconciles RQ-001–011 and DQ-001–008, supersedes fixed primary inner grids, and provides low-level design and planned acceptance checks. |

## 1. Objective and implementation baseline
Transform the existing calculator into an extensible, navigable Bitcoin market intelligence workspace. Preserve the calculator's existing approved functionality, user records and release infrastructure. Implement interface behaviour, not new analytical algorithms or live services. Relevant product requirements: Platform SRS Iteration 3, including FR-051–055, 058–060, 063, 098, 104–115 and NFR-007, 013–015, 022–025. Product requirements are only partially satisfied by this UI increment.

The implementation starts from the released V2.0.0 main merge `bdf8a642d7ff2e1faf4130df07543edbf9434785` on `feature/platform-increment-0-ui`. Baseline checks on Windows passed 60 tests and the build. Preserve the calculator, existing review copies and release history. Record implementation evidence in [verification](../VERIFICATION.md).

The local WP-A through WP-D baseline passed 102 tests across ten suites and built successfully. This revision incorporates the owner's approval to implement the final desktop acceptance scope. Owner acceptance and independent review follow local verification.

## 2. Approved design decisions
| Aspect | Decision |
| --- | --- |
| Visual style | Hybrid trading terminal and analytics dashboard; compact, readable financial data. |
| Default layout | Cards at top left, Graphs below, Markets at right. Customize directly or through a saved dashboard. Reset restores the original geometry. |
| Navigation | Collapsible desktop sidebar, mobile drawer, market category home and Bitcoin workspace routes. |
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
| UI-006 | Market categories at the root. Overview is the default asset page. |
| UI-007 | Light, dark and system themes; system default for new users. |
| UI-008 | Persist interface preferences locally without changing calculator records. |
| UI-009 | Extensible asset-specific navigation from the typed registry. Bitcoin is the only selectable asset in Crypto initially. |

### 3.2 Overview dashboard
| ID | Requirement |
| --- | --- |
| UI-010 | Customize through direct placement, keyboard actions and named dashboard templates. |
| UI-011 | Reset restores the original Cards, Graphs and Markets allocation. Existing preset-selected and custom rectangles remain valid. |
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

### 3.7 Bounded workspaces and templates

| ID | Requirement | SRS trace |
| --- | --- | --- |
| UI-053 | Home links to Indian markets, US markets, Crypto, Commodities, Metals and Coming soon. Every category opens. | FR-109 |
| UI-054 | Typed asset definitions supply both reusable primary workspaces on applicable AssetWorkspace pages, preserving page-specific functions, catalogues and defaults. | FR-109, FR-118 |
| UI-055 | Each primary workspace uses a 3 × 3 outer grid with valid nonoverlapping rectangular regions without entity-specific orientation limits. Each allocated outer tile contributes six inner cells. Adapt between 3 × 2 and 2 × 3 subdivisions. | FR-059, FR-110 |
| UI-056 | Use direct pointer dragging, eight resize hit areas, validated previews, Escape cancellation, locking and keyboard geometry actions. | FR-059, FR-110 |
| UI-057 | Separately searchable app, asset, card, graph, market, information and indicator catalogues with display state for selectable items. | FR-113 |
| UI-058 | All three entities provide Grid, scrollable vertical List and scrollable horizontal Strip, independent visibility and context actions. List and Strip follow configured order. Preserve identity and settings on switching modes. | FR-104, FR-110 |
| UI-059 | Link a chart from a supported metric or market via an action or drop in Graphs. Retain the original card. | FR-111 |
| UI-060 | Convert eligible cards in place to a chart-only view and restore compact metrics. Preserve source identity and the converted-chart floor. Use eligible compaction/reflow and reject conversion if it cannot fit without overflow. | FR-110–111, FR-116 |
| UI-061 | Render Workspace 2 once below both primary workspaces. Preserve its header, searchable page-specific panels, persistence and editable 3 × 3 placement. Panel analysis is deferred. | FR-112 |
| UI-062 | A complete dashboard template snapshots both primary workspaces and Workspace 2. An individual-workspace template snapshots one primary workspace and applies only to its chosen destination. Include normal geometry, item order, visibility, overflow and chart settings by value. | FR-114 |
| UI-063 | Chart templates store chart type, timeframe, parameters, panes, appearance, display/scale, overlays and levels. Loading targets a single chart. | FR-114, FR-115 |
| UI-064 | Separate dashboard, workspace and chart template kinds with applicable global and page directories. Preserve save, save as, load, rename, duplicate, delete and reset and independent last-used records. | FR-114 |
| UI-065 | Independent chart ranges and crosshairs with opt-in timestamp synchronization confined to the owning primary workspace. Use internal scrolling or the existing chart modal. | FR-115, FR-118 |
| UI-066 | Shared dark and provisional light tokens. Section headings for Cards, Graphs and Markets use the canvas and the dark-blue status-label colour. | NFR-024 |
| UI-067 | Swap equal allocations, rearrange unequal allocations and compact eligible neighbours during resize when necessary. Invalid or cancelled candidates leave the current arrangement intact. Resize may create retained overflow under UI-070. | FR-059, FR-110, FR-116 |
| UI-068 | Graphs supports approved standalone metric and indicator series with independent geometry, toolbar, timeframe and template settings. The chart catalogue distinguishes attached panes from standalone graphs. | FR-115 |
| UI-069 | Enforce capability-specific placement minimums. Freeze geometry during gestures and cancel if the frozen track mapping becomes invalid. | FR-059, FR-110 |
| UI-070 | Preview overflow on a valid resize or capacity reduction. Retain unplaced items with identity, settings and preferred geometry, and restore them deterministically when space permits. Keep overflow access and count visible when the explanatory notice is suppressed. Ordinary moves and conversions cannot create overflow. | FR-116 |
| UI-071 | Enforce zero to 54 configured items per primary entity, including hidden and overflowed items. Permit repeated graphs as independent instances. Reject duplicate ordinary metric or market definitions and additions above the cap without changing state. | FR-110 |
| UI-072 | Render independent 1A and 1B in order. Initialize 1B with empty configurable entities. Scope configuration, chart settings and interactions by workspace and item instance. | FR-118 |
| UI-073 | Maximize one entity at a time per workspace temporarily to nine outer tiles and 54 inner cells. Provide compact header restore controls for minimized entities. While focused, allow chart settings and disable geometry edits. Restore normal geometry and end temporary focus on refresh. Preserve individual chart expansion through its existing modal. | FR-117 |
| UI-074 | Permit compatible cross-page template loads after validating the whole destination candidate. An incompatible load changes no affected slice. | FR-114 |
| UI-075 | Migrate valid v1 records to 1A and preserve Workspace 2 and chart settings. Initialize 1B and retain recoverable v1 originals. Migration is idempotent and preserves usable records on validation or write failure. | FR-114, NFR-023 |
| UI-076 | Keep the graph container independent of the demo renderer. Preserve demo chart controls, indicators, templates, expansion and resource cleanup. | FR-108, FR-115, FR-117, NFR-007 |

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
| UI-NFR-13 | Prioritize desktop geometry editing. Preserve readable basic tablet/mobile stacking, navigation and scrolling with desktop configurations intact. Advanced mobile configuration, touch manipulation and cross-device synchronization are deferred. |
| UI-NFR-14 | Measure dense-workload geometry, preview latency and chart lifecycle under the planned desktop protocol. Targets are provisional until measured and reviewed. |

<!-- page -->
## 5. Navigation and page templates
| Group | Page | Route |
| --- | --- | --- |
| Home | Market categories | / |
| Home | Category | /category/:categoryId |
| Workspace | Overview | /assets/bitcoin |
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

Bitcoin routes in this table use the `/assets/bitcoin` prefix for asset pages below Overview. Existing unprefixed routes continue to resolve. `/calculator` and `/calculators` open the same calculator. A liquidation detail section belongs within Futures initially; related assets link to the relevant market view (with selected asset context where feasible). Dedicated liquidation subroutes and additional full asset analysis pages may follow. Preserve access to existing calculator saved plans, Help and mathematical notes through the calculator workspace. Verify direct URL refresh under static hosting.

### 5.1 Market intelligence and analysis
Use a common market-page layout: asset/exchange/timeframe/status header, market metrics, aligned charts, individual metric analysis, combined patterns, changes, cross-market context, conclusions and sources. Futures, Spot and Options specialise the metrics; ETF and Macro use appropriate session/series views. All unsupported calculations remain labelled placeholders.

Comprehensive analysis: latest vs historical modes, report identity, generation/cutoff times, executive summary, change summary, market structure, spot/futures, options, macro/ETF/news, levels, scenarios, events, monitoring and data quality. Provide a section index and expand/collapse controls; comparison, generation, archival and export actions remain unavailable unless explicitly simulated in demo mode. Never imply real stored reports exist.

Strategy templates: separate market description from trading suitability. Options Buying includes the working calculator; Futures Trading and Spot Accumulation display clearly marked future planning and risk sections. No new trading signals or execution. Research, alerts, data health and profile routes are structured placeholders; Settings has working local UI preferences.

<!-- page -->
## 6. Overview layout and interaction contract
### 6.1 Visual tokens and grid placement

Use Inter, a 24 px bold brand, 14 px bold uppercase group headings, 13 px navigation, 220 px sidebar and 64 px topbar on desktop. Selected navigation uses weight 500. The dark workspace canvas and accent use Cornflower Blue #7B9FF5. Cards, chart surfaces, sidebar, topbar and workspace headers use #000000 with #FFFFFF text and 1 px white shell separators. The selected surface is #141C2B. Charts use Emerald Green #10B981 and Crimson Red #DC2626 for positive and negative candle colours. Use contrast-adjusted variants for value text. The light palette is provisional. The full-width Bitcoin Overview and Workspace 2 header bars remain black in the dark theme. The three inner headings sit directly on the canvas with compact semibold dark-blue labels and adjacent actions. Cards have an 8 px radius, 4 px spacing and adaptive padding with 16 px standard. Keep the sidebar, topbar and Overview header flush. Use the Figma references for composition and hierarchy.

The reset geometry gives Cards the upper-left two tiles, Graphs the other four left tiles and Markets the full right column. Apply these outer defaults to both primary workspaces. 1A retains the page-specific content defaults and 1B starts empty. A sole default graph occupies the available inner allocation where valid. Measure usable space after shell and workspace controls, then constrain tracks and scroll dense contents locally. The current 700 × 390 CSS px fitted threshold is a calibration baseline. Workspace 2 sits below both primary workspaces.

[UpLift shell format](https://www.figma.com/design/BHQPcAKATLr6bPJTxmmj0e/) · [Axiom dark composition](https://www.figma.com/design/6EedwqbDhu0MiaC6iabp9Y/) · [Finance Dashboard hierarchy](https://www.figma.com/design/kYd8U3bDQuU53yZ2jtSgwG/)

| Region | Catalogue and presentation |
| --- | --- |
| Cards | Start with price, OI, funding, spot/futures CVD and liquidations on Overview. ATM IV, ETF flows, regimes, bias, levels, scenarios, catalysts and news are in the catalogue. |
| Graphs | Default eligible series from the page plus searchable supported charts. Chart panels can be sized independently. |
| Markets | Related assets include ETH, ETH/BTC, gold, silver, oil, Nasdaq 100, S&P 500, Nvidia, DXY, VIX and US Treasury yields. Use a separate comparison period. |
| Workspace 2 | Page-specific information panels with a separate persisted layout. Analytical details are deferred. |

### 6.2 Charts and detail views

Graph entries include BTC price, Volume, RSI, MACD, OBV, Spot CVD, Futures CVD, OI, Funding, Liquidations, DMI/ADX, ATR and Stochastic RSI. A standalone graph has independent toolbar, timeframe, templates and geometry. DMI and MACD show multiple synthetic channels in one panel. Technical studies use line and area views. Price overlays and attached indicator panes remain available on eligible charts.
Financial chart series use consistent timestamps and demo fixture values. Price overlays include EMA/SMA, VWAP and Bollinger Bands when supplied. Separate panes include volume, RSI, MACD, OBV, ATR, DMI/ADX, Stochastic RSI, spot/futures CVD, OI and funding where fixtures are supplied. Volume profile and level/scenario overlays may show clearly labelled examples; actual calculations and drawing tools are deferred. DMI displays +DI, −DI and ADX. Parameter changes may select existing demo fixtures, or show that calculation is not available; never fabricate recalculated indicator readings. Preserve gaps and synchronize panes. Cross-asset comparison and additional chart overlays are later capabilities unless supported by a simple coherent demo.

A metric/asset click opens a right drawer (desktop) or bottom sheet (mobile), not immediate navigation. Show value, change, comparison period, chart, explanation, source, observation time and status as available. Provide close, Escape, focus restoration and a working full-page link. The underlying chart and layout state remain intact. News has visible headlines plus expandable details; fictional news must not link to invented sources.

### 6.3 Responsive behaviour
Narrow or short workspaces stack sections. Phones retain the navigation drawer and compact card rows. Saved desktop rectangles remain authoritative. On desktop, use an ordinary card surface or chart or section heading to drag, and edges and corners to resize in Grid. List and Strip reorder the explicit item order. Escape cancels previews. On an item with keyboard focus, arrows move it in Grid, Shift resizes the right or bottom edge, and Shift with Alt resizes the left or top edge. Shift F10 opens context actions. Keep chart expansion usable and preserve readable controls, scrolling, focus and non-colour status. For this refinement, tablet and phone checks cover basic responsive presentation and navigation.

<!-- page -->
## 7. Implementation boundaries and work packages
Use [Platform Architecture](../PLATFORM_ARCHITECTURE.md) for component and storage boundaries. Retain existing financial modules, scenario migration, package release version and release infrastructure.

| Package | Planned work and output |
| --- | --- |
| WP-A | Parameterize geometry, then implement subdivision, placement, overflow and restoration policies. |
| WP-B | Add item identity, scoped workspace state, template formats and versioned migration. |
| WP-C | Compose both primary workspaces and Workspace 2, and wire dynamic grids, direct manipulation and presentation modes. |
| WP-D | Add focus transitions and the generic graph boundary, then integrate and verify browser behaviour, performance and chart lifecycle. |

For each package, link requirements to behavioural tests. Where practical, record an expected failing test before the smallest correct production change. Record the passing targeted check, refactor while preserving verified behaviour, and rerun focused and calculator regressions. Keep independent expectations when actual behaviour deviates. The [test plan](increment-00-workspace-test-plan.md) and [RTM](increment-00-workspace-traceability.md) govern the package checks.

Scope exclusions include live market APIs, production databases, backend authentication, real-time analytical services, new financial calculation engines, automated reports, execution, real alerts and detailed Workspace 2 content.

## 8. Acceptance and verification matrix

Use [verification](../VERIFICATION.md) for executed checks and partial coverage.
| Test | Pass condition | Trace |
| --- | --- | --- |
| AC-01 Baseline | Approved V2 commit identified; existing test suite/build recorded; all intended source files included. | A |
| AC-02 Navigation | All category, Bitcoin and utility routes reachable; direct reload and back/forward work; sidebar/drawer operate with keyboard. | UI-001–009, 036–045 |
| AC-03 Layout | Original reset geometry, nested swaps and edge or corner resizing, invalid-drop rollback, chart conversion, locking, persistence and keyboard positioning. | UI-010–011, 016, 022, 055–056, 067 |
| AC-04 Charts | Type/interval, visibility, zoom/pan, synchronized crosshair/range and expand work with coherent fixtures; default series, selectable DMI and standalone graphs verified. | UI-013–015, 023–030, 068 |
| AC-05 Overview | All specified summaries, related assets, ETF, news and catalysts present; detail interactions and navigation work. | UI-012, 017–021, 031–035 |
| AC-06 Modes | Demo label and empty data everywhere applicable; no fake live data or misleading zeros; no demo writes to calculator/history. | UI-046–052 |
| AC-07 Preferences | Theme follows system by default; stored choices, layout and chart visibility survive reload. | UI-007–008, NFR-04/07 |
| AC-08 Calculator | Both routes share implementation; financial regression tests, draft/load/import, saved plans and settings work; no unapproved math/storage changes. | UI-043, NFR-02/08 |
| AC-09 Responsive | Desktop, tablet, 360px mobile, keyboard/focus, labels, contrast, chart resizing checked. | NFR-01/04–06 |
| AC-10 Build/review | npm test and npm run build pass (npm.cmd on Windows if needed); actual checks and limitations reported; static routing verified in preview before release. | NFR-09–12 |
| AC-11 Dynamic geometry | All eight regular rectangular sizes and the focused 3 × 3 size yield 6WH cells in both orientations. Invalid geometry changes no state. | UI-055–056, UI-067, UI-069 |
| AC-12 Overflow | Valid resize previews and retains displaced items, explains committed overflow and restores eligible items deterministically. Reject unsafe ordinary moves and conversions. | UI-059–060, UI-067, UI-070 |
| AC-13 Items and modes | Verify limits, duplicates, visibility, explicit order and settings across all modes, with synthetic definitions where needed. | UI-057–058, UI-071 |
| AC-14 Isolation | Verify 1A, initially empty 1B, their chart settings and synchronization, applicable page functions, and fixed Workspace 2. | UI-054, UI-061, UI-065, UI-068, UI-072 |
| AC-15 Focus and chart regression | Verify per-workspace maximize, minimize, restore, focus editing and refresh, and preserved individual chart modal and demo renderer behaviour. | UI-022, UI-028, UI-073, UI-076 |
| AC-16 Persistence | Verify three isolated template scopes, validated cross-page application, idempotent legacy migration, storage-failure recovery and calculator isolation. | UI-062–064, UI-074–075, UI-NFR-02/07/08 |
| AC-17 Browser and performance | Verify desktop input, sidebar, zoom, narrow navigation and stacking, then record measured latency and chart lifecycle against provisional targets. | UI-056, UI-NFR-01/05/06/13/14 |

Use independent calculator fixtures; report unexecuted tests and limitations. Increment acceptance is not full SRS acceptance. Follow DEVELOPMENT_WORKFLOW.md and RELEASE_PROCESS.md. Approve Git actions, including merge-triggered release/deployment, separately; verify the deployed version and rollback point.

## 9. Dynamic workspace low-level design

### Final desktop acceptance

[UAT-001 through UAT-038](../REQUIREMENTS_CHANGE_REGISTER.md#final-desktop-acceptance-refinement) refine the existing requirements. Primary entity headers adapt to allocated width. All consolidated actions are reachable through entity settings. Item periods inherit from their owning entity unless explicitly overridden. Workspace 2 keeps the independent 3×3 information grid and projects each focused panel over all nine tiles without changing its saved geometry. Dashboard, workspace and chart named templates remain separate from automatically saved working configuration. See UX-01 through UX-06 in the [test plan](increment-00-workspace-test-plan.md).

| Package | Scope |
| --- | --- |
| WP-E | Responsive primary entity headers, merged catalogue search, compact settings, geometry and visibility controls |
| WP-F | Scoped timeframe inheritance, chart settings and persisted chart viewport |
| WP-G | Individual Workspace 2 controls, temporary focus, geometry and recoverable visibility |
| WP-H | Named layout controls and searchable directories for the dashboard, workspace and chart scopes |
| WP-I | Compact chart and card rendering, isolated previews and production performance measurement |
| WP-J | Requirement-linked test-first checks, production browser regression and lifecycle verification |

### 9.1 Geometry and interaction contract

The existing `Size` and `Rect` use integer cell counts and zero-based coordinates. Pass explicit bounds into `bounded`, `fits`, `positions`, `resizeRect` and placement helpers. Keep 3 × 3 bounds for outer geometry and Workspace 2. For primary entity width W and height H, compute either 3W × 2H or 2W × 3H, with capacity 6WH. Ordinary three-entity layouts preserve the existing reserved outer rectangles, including hidden entities. A 3 × 3 entity is exercised in the temporary focus projection.

Evaluate both subdivisions using usable content width and height after headers, borders and gaps. For C columns and R rows, compare (usableWidth − (C − 1) × columnGap) / C and (usableHeight − (R − 1) × rowGap) / R. Prefer orientations that meet eligible minimums, then the one with less cell distortion from square. Retain the current orientation near a tie. For equally eligible candidates, an initial aspect-ratio deadband of 0.90–1.10 is available for calibration. At a tie with no prior orientation choose 3 × 2. Exact switching bounds and fitted thresholds must be measured, and tests should exercise injected thresholds before those values are ratified. Persist the normal coordinate basis with geometry. Refit or stack a transient projection on viewport changes without writing normal geometry.

Resolve capabilities in the configuration/renderer adapter, outside the placement engine. The initial design uses a 1 × 1 minimum span for ordinary metrics and markets, and 2 × 2 for converted charts, with the existing 220 × 175 CSS px converted-chart content surface and local scroll. The demo graph compatibility starting point is a 1 × 1 legal span with existing internal scrolling or modal expansion, subject to readable chart and toolbar trials. A chart specialist can later provide a different minimum without altering the grid algorithm. A candidate below its cell minimum is invalid. Pixel affordances, graph readability and exact fit thresholds remain calibration items.

A proposal takes a configuration revision, measured track revision, operation, active instance and requested rectangle. It yields rejection or a complete candidate with affected placements, overflow counts and eligible restoration. Use the same candidate builder for mouse, keyboard and menu actions. Capture tracks at gesture start, retain the six-pixel activation convention, and revalidate at drop. Cancel on revision, track, focus or lock changes, Escape, lost capture, pointer cancellation, blur and unmount. Cancellation discards preview and makes no persistent write. Cap candidate work, cache repeated snapped targets, and publish visual updates at frame cadence where needed.

### 9.2 Placement and overflow policy

Store the configured sequence independently of placement. Each item retains an instance ID, definition ID, capability, visibility intent, preferred rectangle and optional current grid placement. Charts retain settings by instance ID. Grid tiles are shown only when enabled and placed. Hidden records remain configured and do not block occupancy. Enabled items without a placement appear in the Grid overflow inventory and are available in List and Strip.

Reserve the active requested rectangle if valid. Retain unaffected legal placements, then process unresolved visible items in configured order. Try a legal preferred rectangle at the current span, then nearest legal origin by Manhattan distance with row and column tie-breaks. Resize may try smaller eligible spans with greater area first, then prefer greater width on equal area. Use a small occupancy matrix for variable inner bounds. Preserve direct swaps for explicit moves and use a deterministic candidate-count budget for local search when justified, keeping existing 3 × 3 behaviour covered. Calibrate the search budget using the performance plan. The solver can return a stable feasible arrangement without proving a globally optimal packing.

| Operation | Placement and overflow rule |
| --- | --- |
| Ordinary move, Grid add, reveal in Grid, or chart conversion | Try a safe placement using the operation's permitted reflow and, for conversion, eligible compaction. Reject when placing the active item or preserving currently placed items would fail. Existing retained overflow survives. A converted tile keeps its instance ID and definition. |
| Explicit inner or outer resize | Keep active geometry legal. Try rearrangement and eligible compaction. Retain displaced items that still cannot fit. Outer resize evaluates every region whose allocation or subdivision changes, including neighbours. Reject an invalid active allocation. |
| Capacity reduction or increase | For an accepted reduced layout or temporary projection, retain items that cannot fit. When space opens through expansion, removal or hiding, try enabled unplaced items in configured order, keeping existing legal placements. Attempt preferred span before any permitted compact span. |
| List or Strip add and reorder | Add within the configured cap and retain the item even if it has no Grid placement. Place it if legal and otherwise expose it in the Grid inventory. Drag or keyboard reorder updates configured order. Grid moves and mode changes preserve that order. |
| Focus, viewport and mode projection | Derive displayed geometry and temporary overflow from the saved normal model. Returning to the normal view restores its exact coordinates and retained items. Changing the viewport alone does not rewrite stored records. |

On an overflow-producing resize, mark retained items or their count in preview, distinguishing valid-with-overflow from invalid. After commit, expose the resulting overflow count and an accessible control to inspect items and settings. Show an explanatory notice with **OK** and **Do not show again** on committed new resize overflow. OK dismisses the current notice. Do not show again also stores a browser-local platform preference scoped to this notice type, outside snapshots. A failed preference write keeps suppression for the current session and reports the storage limitation. Suppression never removes status, count or access. A preview, cancelled edit, restore or temporary responsive projection does not set or change suppression.

### 9.3 Identity, composition and focus

A page dashboard maps stable primary IDs `1a` and `1b` to independent normal configurations and includes one separate information configuration. Use asset/page, workspace, entity and stable item instance identity as applicable for commands and chart lookup. React keys are stable within each rendered collection. Allow graph duplicates under distinct instance IDs. Enforce uniqueness across ordinary items within each entity, including hidden and unplaced items and their converted form. Add at 54 rejects the candidate before allocating any persistent chart settings. Scope mutations to the latest page state so a chart edit cannot overwrite another workspace's intervening change. Give each workspace separate transient controls, preview revision and synchronization bus.

| Focus event | Session-local transition |
| --- | --- |
| Maximize an available entity | Cancel any gesture and present the selected entity in the full workspace allocation. A previously maximized entity returns to normal when another takes focus. Preserve the normal layout and other workspace's state. |
| Minimize or restore an entity | Cancel affected preview. Minimize clears maximize if it was the target and presents a labelled compact restore button in that workspace header. Restoring a minimized entity returns it to normal and exits any maximize projection in that workspace so the restored entity is visible. Restoring a maximized entity returns it to its prior normal rectangle. Keep explicit minimization of other entities. |
| While entity focus is active | Disable geometry editing in the affected workspace, including drag, resize, reorder and placement actions. Chart settings remain editable and persist to the normal instance. View-only focus controls remain available when the saved layout is locked. |
| Template or reset | Save snapshots from normal configuration. A successful dashboard or workspace load/reset cancels affected gestures and clears focus on the affected scope. A chart template updates only the targeted chart and keeps entity focus. Validation failure leaves existing state and focus intact. |
| Refresh, navigation and focus return | Refresh or page unmount clears temporary focus and previews. Move keyboard focus to the corresponding visible control after minimize or restore, with the workspace header as fallback. Preserve the existing chart modal and its focus return. |

### 9.4 Chart container and responsive projection

Pass instance identity and content into a generic container with geometry, accessibility and focus actions. The existing renderer callback supplies the demo chart adapter and resolves definition, configuration and chart commands. Keep chart-specific settings, chart template actions, renderer size handling, demo series, and the chart modal within the adapter and existing chart components. Preserve chart attribution, empty/demo labels and indicator behaviour. Dispose canvases and subscriptions on unmount. Preserve active chart view ranges where a renderer remount is necessary for focus or projection. Use lifecycle counts to decide whether offscreen mounting changes are justified. Specialized visualizations and compact formats remain deferred.

Each primary workspace measures usable dimensions and renders normal, focus or stacked projection. Use canonical region order for narrow stacking, retain accessible navigation and scroll containment, and restore desktop placement on return to desktop size. Workspace 2 remains the existing independent 3 × 3 model even where CSS presents its panels in a narrow flow. No new phone geometry controls or touch drag/resize are in scope. Browser-local persistence serves the current browser profile.

### 9.5 Snapshot and migration contracts

A complete dashboard snapshots 1A, 1B and Workspace 2. A workspace snapshot contains one primary configuration and loads into a chosen primary instance. A chart snapshot contains only one chart's settings. Preserve three independent template namespaces and applicable page/global directories. Use the destination page's definitions, capabilities and panel compatibility. For information panels, do not treat a positional `panel-N` ID alone as semantic compatibility across pages. Match an equivalent definition or reject the load. A workspace snapshot reuses its internal instance identities within the target namespace, updates only that target and has no link to a named chart template. Validate each affected configuration and stage the complete replacement before changing state. A rejected load changes neither state nor storage.

A named Chart template records the effective displayed interval and applies it as a custom interval on the target chart when loaded. Resetting chart settings preserves the chart's interval preference, including follow-entity and existing custom intervals. Horizontal chart history restores per instance, dataset and interval for all supported scale modes. The regular primary price axis can also restore a valid manual vertical range. Logarithmic and percentage charts reload with automatic vertical scaling. A damaged optional vertical range does not invalidate compatible horizontal history. See [AUD-001 and AUD-004](increment-00-audit-remediation.md).

Use a versioned platform envelope and separate v2 dashboard/workspace keys. Existing chart template and inspection keys remain readable. Prefer a valid v2 record. When only v1 is available, decode with the legacy validator, retain the raw v1 record, and convert in memory. Discard obsolete preset labels while retaining outer rectangles. Map v1 tile and chart keys to stable page/workspace/entity-local instance identities. Preserve known dormant chart settings as legacy-associated settings where required for reselecting an item. Copy Workspace 2 and its validated coordinates unchanged and derive empty 1B defaults. Named v1 dashboard templates migrate on read or explicit upgrade, with originals retained.

For each v1 rectangle, project normalized edges independently: use floor(old start × new track count / 3) for the leading edge and ceil(old end × new track count / 3) for the trailing edge. Clamp to valid bounds, apply capability minimums, then pack deterministically with the same overflow policy. Preserve the full span of a sole legacy full-region graph when it fits. Keep preferred geometry for displaced entries and carry over visible, hidden, converted and chart state. Derive migration orientation from the outer allocation and the deterministic initial orientation rule, then use measured layout projection at render time. Same inputs and catalogue yield the same migrated record. A second successful load uses v2 and does not duplicate items.

A malformed, unsupported or incompatible record remains recoverable in its original key. Show an explicit recovery state and require a deliberate reset or recovery choice before replacing invalid data. Keep malformed directory siblings and block writes to an unreadable whole directory. If a valid interactive edit cannot persist, surface the failure, keep the durable record intact and label active edits as session-only. For snapshot loads, stage the full affected scope and perform a single last-used write, with rejection and unchanged active state on write failure. A rollback can reopen the retained v1 state. Changes made only in v2 do not automatically flow back to v1. Keep all calculator, theme and unrelated keys outside migration and template writes.

# OPTIONPILOT
## Platform System Architecture
Bitcoin Market Intelligence & Trading Analysis Platform

OP-ARCH-001 • Version 1.5 • 14 December 2026 • Final desktop acceptance design

### Revision history
| Version | Date | Summary |
| --- | --- | --- |
| 1.0 | 04 Dec 2026 | Initial platform architecture, Increment 0 design, shared-data boundaries and future integration plan. |
| 1.1 | 04 Dec 2026 | Updated current calculator audit and verification status; architecture and planned increment boundaries unchanged. |
| 1.2 | 04 Dec 2026 | Records the V2.0.0 merge baseline and implemented asset registry, grid, chart and storage boundaries. |
| 1.3 | 05 Dec 2026 | Records the fitted workspace, direct grid interactions, legacy-layout handling and independent indicator graphs. |
| 1.4 | 14 Dec 2026 | Adds planned dynamic workspace ownership, geometry, focus, renderer and migration boundaries. |
| 1.5 | 14 Dec 2026 | Defines container-responsive controls, isolated preview rendering, period inheritance, per-chart views and scoped named layouts. |

## 1. Purpose and baseline
This document describes the expanded platform. The design references Platform SRS Iteration 3 v3.3, Roadmap v1.4 and Development Workflow v1.2. The calculator requirements and architecture govern the existing calculator. Section 4 describes the workspace design, and section 5 covers the final desktop refinement and storage boundaries.

Calculator V2.0.0 is the released implementation baseline at merge commit `bdf8a642d7ff2e1faf4130df07543edbf9434785`. The feature branch starts at that commit. Baseline verification on Windows passed 60 tests and the production build. Existing records remain browser-local. See [verification](VERIFICATION.md) for separate browser and deployment evidence.

## 2. Architectural principles
- Incremental development: extend the existing application and retain tested pricing, risk and scenario storage modules. Introduce new boundaries only when needed.
- Shared data and calculation services: no analytics logic inside rendering components; no separate duplicate indicator engines for spot, futures and options.
- Source independence: calculation inputs use typed, normalised observations rather than API-specific responses. The interface is a consumer, not the source of analysis data.
- Traceability: preserve timestamps, scope, units, provenance, availability, quality and analytical versions. Distinguish observations, calculations, estimates and hypotheses.
- Fail safely: missing or stale data degrades the affected evaluation only; demo data must never enter real analysis or historical records.
- Low-cost reversibility and future renderer extensibility: maintain modular calculation engines, provider adapters, renderer abstraction, versioned contracts, regression tests, and reproducible data lineage to reduce correction costs (`CR-018–019`). Retain Lightweight Charts and the generic graph container for Increment 0 while preserving the architectural ability to introduce specialized renderers, custom Canvas/WebGL renderers, or Python/NumPy/Pandas/Matplotlib research and validation tools in later increments without mandating new runtime dependencies now.

## 3. Target component model
| Layer | Responsibility |
| --- | --- |
| Presentation | Application shell, Overview, market pages, strategy workspaces, report/history views, detail panels and settings. |
| Shared presentation adapter | Maps typed observations/results to display models, units, chart series and status labels; initially supplies demo or empty data. |
| Common data feed | Provider adapters, metric registry, validation, normalisation, deduplication, time alignment, access and distribution. |
| Analytical engines | Shared technical indicators; futures, spot and options modules; combined patterns, context and scenario generation. |
| Strategy and reporting | Strategy-specific evaluations, existing calculator reuse, report generation, monitoring and historical comparisons. |
| Persistence and operations | Time-series storage, report snapshots, versions, level/scenario lifecycle, jobs, access control, health and backups. |

<!-- page -->
## 4. Increment 0 architecture

Increment 0 extends the existing Vite single-page app. Computation, scenario migration and calculator records remain owned by the existing calculator modules. The calculator is mounted through a shared component at the dedicated route and in Options Buying. Each mount reads the same active draft and saved-plan library.

| Location | Responsibility |
| --- | --- |
| `src/main.tsx` and `src/platform/Platform.tsx` | Browser routing, responsive shell, app search, category screens and utilities. |
| `src/platform/registry.ts` | Typed asset identity, quote currency, page and metric catalogues, chart availability and defaults. |
| `src/platform/AssetWorkspace.tsx` and `Workspace.tsx` | Shared page factory, demo/empty rendering, chart slots, grids and placement interactions. |
| `grid.ts` | Pure bounds, collision checks, directional resize, swap and deterministic rectangle packing. |
| `gridGesture.ts`, `GridControls.tsx` and `useWorkspaceSpace.ts` | Pointer capture, snapped previews, eight edge/corner targets, keyboard actions and workspace measurement. |
| `chartConfig.ts` and `charts/` | Chart configuration, Lightweight Charts rendering, panes and opt-in synchronization. |
| `configuration.ts`, `templateStorage.ts` and `Templates.tsx` | Validation, versioned local storage, directory and template operations. |
| `preferences.ts` and `platform.css` | Compatible theme preference and shared platform tokens. |
| `src/App.tsx`, `src/components/`, `src/domain/`, `src/math/`, `src/risk/` and `src/storage/` | Existing calculator, math, validation, risk and scenario records. |

### 4.1 Grid behavior

The outer grid holds three axis-aligned rectangles. Hidden sections retain their rectangles. Each region and Workspace 2 has an independent internal grid. A visible item occupies its rectangle, while a hidden item retains its last placement and may move to the first available rectangle when shown. Placement is shared across viewport sizes. Use the actual workspace scrollport and the measured overview and status heights to select the fitted layout at 700 px available width and 390 px remaining height. Narrower or shorter layouts flow vertically. List and strip presentations project the same coordinates into reading order. Context actions and keyboard shortcuts edit the underlying geometry.

The local conversion uses a 2 × 2 minimum and a 220 × 175 px chart content surface with local scrolling when needed. The packing search retains every visible card and may shrink ordinary cards to compact dimensions. Converting back restores a 1 × 1 card at its current origin. Linking preserves the source card and stores independent graph settings. A single full-size graph can share an edge row when a second graph is added through the catalogue. The local fixed nine-cell implementation rejects an operation when it cannot fit all required visible items. FR-116 specifies the planned resize-overflow exception.

Pointer gestures start with a 6 px threshold, exclude interactive controls and chart plots, and capture the pointer when active. Mouse moves use computed CSS track geometry. Previews describe the candidate rectangles and stay outside saved state. On release, validate all allocations together. Grid placement tries a direct swap, then bounded deterministic packing. Resizing may compact neighbours down to their minimums. Pointer cancel, Escape, invalid fit or lock retain the saved arrangement. Movement animations respect reduced motion.

### 4.2 Planned dynamic workspace architecture

Retain React, TypeScript, CSS Grid, the custom geometry engine and Lightweight Charts. The existing page coordinator in `AssetWorkspace.tsx` owns one validated persistent dashboard for each asset/page. It composes the same primary workspace twice in 1A and 1B order, then one independent Workspace 2. The calculator mount and page-specific functions remain at page scope. Register the two instances through stable IDs to accommodate later extension.

| Boundary | Planned responsibility and data flow |
| --- | --- |
| Page coordinator and configuration | Read and migrate the page record, resolve the page catalogue, and dispatch workspace-scoped commands against current state. Validate the complete affected candidate before committing. The page owns whole-dashboard loads and saves. |
| Primary workspace and Workspace 2 | Each primary renders its configuration and owns local gestures, focus, responsive projection and chart synchronization. It emits scoped commands. Workspace 2 uses its existing fixed 3 × 3 information model and its own configuration slice. |
| Geometry and interactions | Pass column and row counts into the existing pure geometry primitives. Keep the 3 × 3 outer and information callers. Separate configured order and identity from placement and overflow. The same deterministic reflow result drives preview and commit. The gesture controller maps measured CSS tracks to logical coordinates and cancels stale candidates. |
| Graph container and demo rendering | Build on `WorkspaceRenderer` in `Workspace.tsx` and the adapter in `AssetWorkspace.tsx`. The generic container owns item placement and interactions. Existing `FinancialChart` and `ChartCanvas` own the chart configuration UI, data presentation, expansion modal and disposable library resources. Give each primary workspace a separate synchronization bus. |
| Persistence and templates | Extend `configuration.ts`, `templateStorage.ts` and `Templates.tsx` with validated workspace and dashboard snapshots and a versioned platform migration boundary. Preserve the chart template model and independent calculator storage. |

User events flow from workspace controls to a scoped command, through geometry or configuration validation, and back as the updated slice and status. A resize plan may include non-destructive overflow. Preview, focus and viewport changes remain transient. Templates stage and validate a complete result before publication. Keep calculator calculations, scenario keys and clearing logic outside the workspace persistence boundary.

The Brownfield risks are coupled 3-track assumptions in CSS, gesture snapping and validation, leaf settings keyed by catalogue ID, page-wide chart synchronization, and v1 records tied to the original primary workspace. Preserve the direct-swap and cancellation paths, existing demo charts, page capabilities and calculator tests during the change. Review the [increment low-level design](increments/increment-00-ui.md#9-dynamic-workspace-low-level-design) and [test plan](increments/increment-00-workspace-test-plan.md) before coding.

Architecture decisions are recorded in [dynamic geometry](decisions/0001-dynamic-geometry-and-overflow.md), [workspace ownership and migration](decisions/0002-workspace-ownership-and-migration.md), [focus and responsive projection](decisions/0003-focus-and-responsive-projection.md) and [graph renderer boundary](decisions/0004-graph-container-and-renderer.md).

## 5. Presentation and persistence

### Final desktop refinement

Container-width budgets reserve the title and menu, then admit direct controls in priority order. The menu exposes every action. Entity periods and nullable item overrides extend the existing working snapshot with optional fields. A null override explicitly follows the entity and avoids reapplying an older chart interval after reset. Workspace 2 focus and the drag overlay are transient view state. Per-chart-instance viewport records remain separate from template snapshots and are keyed by page, workspace and instance. Named template associations use the same scope boundaries. A parent template load clears subordinate associations to prevent named autosave from overwriting an unrelated layout.

### 5.1 Display contracts

Metric catalogues identify units and chart availability. Fixtures supply deterministic timestamps and OHLC values, independent demonstration indicator series, and a small set of qualitative examples. Observations are marked Demo or Unavailable, with comparison period and source/time metadata in inspection. UTC timestamps display in IST. Production feeds will need richer availability, market-session, publication and quality metadata under FR-013, FR-101 and FR-106. Workspace 2 headings are placeholders for page-specific analytical details.

Chart synchronization is opt-in per workspace. On a supported time overlap, visible range events use timestamps. Crosshairs share observed timestamps when the destination chart has a matching bar and use that chart’s own value. Missing matches clear the receiving marker. Technical indicators can render independently as graph entities, including multi-channel DMI/ADX, MACD and Stochastic RSI. The same chart engine continues to render attached panes and price overlays. Compact charts show the main series and offer attached panes in expanded viewing. Layout changes use a ResizeObserver-backed automatic chart size. Each canvas unregisters subscriptions and removes its chart on teardown.

Apply edits using the latest accepted workspace slice and validate it against the page coordinator before publishing. Pointer candidates carry the snapshot used to calculate placement, and a stale candidate cannot commit. Returning Graphs to Grid reserves valid placements and uses the existing reflow solver for eligible retained items. Per-instance viewport records restore horizontal history separately from optional manual vertical bounds. The regular price scale supports manual restoration. Logarithmic and percentage scales use automatic vertical scaling after reload. See the [audit remediation register](increments/increment-00-audit-remediation.md).

### 5.2 Local v1 state and storage boundaries

New records use `optionpilot.platform.*.v1`. Dashboard last-used records and saved templates describe layout, item states, presentations and chart settings keyed by grid and metric. Dashboard templates store independent chart setting snapshots. Loading a dashboard restores these settings without changing the separately stored named chart templates. Loading a chart template updates only the target chart association. Inspection charts use their own last-used keys. A chart name conveys no link to the template after loading. The v1 dashboard and chart keys remain compatible. Former presets persisted rectangles, so the loader keeps that geometry and strips obsolete preset labels when a working configuration is loaded. Templates in storage are preserved until explicitly saved. Independent chart configurations can optionally add series settings for a technical study.

Template directories are global or asset/page-specific. Global charts can be loaded by compatible chart consumers. A global dashboard is offered only on pages whose catalogues validate its snapshot. Valid entries can be edited alongside malformed siblings while preserving those siblings. An unreadable whole directory blocks mutations. A malformed last-used record falls back to defaults with a status message and is replaced on the next valid change. Reset applies defaults to the current configuration. Use Delete to remove a named record.

The original `optionpilot.theme` preference and calculator storage and migration keys remain compatible. Workspace 1 and 2 are stored together as a dashboard. The calculator's clear action remains scoped to its own records. See FR-104, FR-108, FR-114 and FR-115.

## 6. Technical choices for Increment 0

| Technology | Decision and compatibility |
| --- | --- |
| React Router 7.18.7, MIT | BrowserRouter with React/React DOM 19.3.1. Its peer floor is React 18 and it requires Node 20 or later. Client routes use the static host's index fallback. |
| React Grid Layout v2, MIT | Evaluated v2.4.0 source and API. Its React peer floor is 16.3. The library supports bounded moves, responsive widths, no-compaction/collision settings and external drops. Nested use would still need coordination, strict rectangular validation, chart conversion packing and a keyboard editing surface. CSS Grid and a small shared placement model cover these needs without additional runtime packages. |
| Lightweight Charts 5.3.0, Apache-2.0 | No React peer. Uses pane APIs, auto-size and explicit disposal. TradingView logo and link are available on rendered charts. Manual vertical viewport persistence is scoped to `regular` scale mode; `logarithmic` and `percentage` restore horizontal history with automatic vertical scaling (`CR-026`). The distributed license and notice are in `public/licenses/`. |
| Inter Variable 5.3.0, SIL OFL 1.1 | Self-hosted font from Fontsource. Vite emits static font assets. |
| Existing toolchain | React 19.3.1, TypeScript 7.0.2, Vite 8.3.8 and Vitest 5.1.1. Verified on Node 22.19.0 and npm 10.9.3. Existing jsdom 31.0.1 and its serializer declare a later Node 22 minimum, even though the baseline tests run on the installed version. |

[React Router](https://reactrouter.com/) · [React Grid Layout](https://github.com/react-grid-layout/react-grid-layout) · [Lightweight Charts](https://tradingview.github.io/lightweight-charts/) · [Cloudflare Pages routing](https://developers.cloudflare.com/pages/configuration/serving-pages/)

<!-- page -->

## 7. Evolution of the data and analysis architecture
| Increment | Architectural change |
| --- | --- |
| 1A | Replace temporary presentation source (`src/platform/demo.ts`) with a common feed and data dictionary behind a narrow presentation adapter. Mock/manual adapters, validation, aligned UTC timestamps, conservative `asOfMs` / rights / revision rules, and bounded in-memory repository. Approved in [Increment 1A spec](increments/increment-01a-common-data-feed.md), [CDF architecture](research/COMMON_DATA_FEED_ARCHITECTURE.md), and [ADR-0005](decisions/0005-provider-independent-typed-feed.md)–[ADR-0008](decisions/0008-financial-fixtures-vs-display-fixtures.md). |
| 1B | Calculate deterministic technical indicator channels over eligible candle and volume input. Retain seed, revisions, rights and origin on derived results. Render through the shared presentation adapter. [Approved increment and RTM](increments/increment-01b-technical-indicator-engine.md) · [Mathematical AES](analysis-engine/technical-indicators-v0.1.md) |
| 2–4 | Add futures, spot and options calculation engines consuming required/optional shared inputs. Market-specific CVD requires suitable aggressor-side trade data. Reuse existing calculator math where applicable. |
| 5 | Connect approved external APIs through provider adapters. Add server-side secret management and appropriate scheduling/streaming; choose topology based on real rate limits and cost. |
| 6 | Add persistent observations, versioned reports/snapshots and historical queries; establish backups, restore tests and migrations. |
| 7+ | Extend combined patterns, macro/ETF/news processing, strategy evaluation, report orchestration, alerts and historical effectiveness evaluation. |

Logical flow: providers → acquisition/validation → shared feed → shared indicators and market engines → derived observations → combined analysis → strategy/report outputs → UI and persistence. Engines can consume relevant shared results without relying on dashboard visibility or one another's UI. Explicit dependency declarations prevent circular calculations. Missing optional data lowers completeness; absent required data makes only the dependent evaluation unavailable.

Once backend ingestion and scheduling exist, processing must continue without an open browser. Store frozen inputs and framework versions for reproducibility. AI interpretation, if added, must reference evidence and remain separate from deterministic numerical calculations.

## 8. Deployment, security and operations
Increment 0 retains static Cloudflare Pages deployment through the existing GitHub workflow. Validate direct-route reloads, preview builds and base path behaviour; retain fallback routing if required by the host. No credentials, paid services or live requests are required for this increment.

Future backend, database, scheduler and provider choices remain open. A modular service with separate continuous collection if necessary is a candidate, not an approved infrastructure purchase. Verify data licensing, availability, rate limits, costs, retention and security during the appropriate increments. Keep credentials server-side, authenticate protected data access and separate provider outages from platform health. Do not introduce order execution permissions.

## 9. Verification and open decisions

### Increment 1C presentation and browser-local records

The approved UX-01–20 refinements are specified in [OP-INC-01C v0.2](increments/increment-01c-design-system.md). [ADR-0010](decisions/0010-layout-projection-and-local-preferences.md) describes the canonical grid projection, Table display and browser record boundaries. The shared preference domain applies language, theme and display settings across routes. Preferences, profile, and notification history own separate browser records. The financial display policy consumes released data values and indicator series. It leaves calculation inputs, availability semantics and cache identity to the existing engines. [ADR-0011](decisions/0011-account-infrastructure-roadmap.md) records future identity, authorization and administration boundaries.
Verify Increment 0 against its implementation specification: calculator parity and saved data, routing, accessible responsive shell, chart interactions, demo isolation, preference persistence and successful tests/build. Performance and availability targets in the SRS remain provisional; test under defined conditions before making claims.

The decisions in [Increment 1A](increments/increment-01a-common-data-feed.md), [Increment 1B](increments/increment-01b-technical-indicator-engine.md) and ADR-0005–0009 are approved. Later formula and threshold candidates remain in the [Financial Metric Dictionary](research/FINANCIAL_METRIC_DICTIONARY.md). Backend, persistence, access and costs (5–6) are open with preliminary estimates in [Database and storage feasibility](research/DATABASE_AND_STORAGE_FEASIBILITY.md). Future analytics and strategies (7+) remain open. Graph readability, fitted thresholds, placement search budget, latency targets and the light palette still require calibration or owner review.

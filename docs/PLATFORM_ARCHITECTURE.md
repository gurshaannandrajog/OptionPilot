# OPTIONPILOT
## Platform System Architecture
Bitcoin Market Intelligence & Trading Analysis Platform

OP-ARCH-001 • Version 1.1 • 04 December 2026 • Draft for review

### Revision history
| Version | Date | Summary |
| --- | --- | --- |
| 1.0 | 04 Dec 2026 | Initial platform architecture, Increment 0 design, shared-data boundaries and future integration plan. |
| 1.1 | 04 Dec 2026 | Updated current calculator audit and verification status; architecture and planned increment boundaries unchanged. |

## 1. Purpose and baseline
This document describes the expanded platform, not the calculator's financial formulas. Baselines: PLATFORM_SRS.md (Iteration 2), ROADMAP.md (v1.1), DEVELOPMENT_WORKFLOW.md (v1.1), OPTIONCALC_SRS.md and OPTIONCALC_ARCHITECTURE.md. The calculator-specific documents remain authoritative for the existing calculator. Read AGENTS.md before implementation.

The existing React/TypeScript/Vite application is the starting point; Cloudflare Pages remains the intended static host. Calculator V2 recovery and both final audit corrections are complete on `iteration-2`; the latest reported verification is 60 passing automated tests and a successful production build. The project owner reports manual browser verification; Codex did not independently execute that check. V2 remains unreleased, and production deployment is not confirmed. Reinspect the released baseline before changing code. The architecture below is a proposed target, not an inspection of the corrected local code.

## 2. Architectural principles
- Incremental development: extend the existing application and retain tested pricing, risk and scenario storage modules. Introduce new boundaries only when needed.
- Shared data and calculation services: no analytics logic inside rendering components; no separate duplicate indicator engines for spot, futures and options.
- Source independence: calculation inputs use typed, normalised observations rather than API-specific responses. The interface is a consumer, not the source of analysis data.
- Traceability: preserve timestamps, scope, units, provenance, availability, quality and analytical versions. Distinguish observations, calculations, estimates and hypotheses.
- Fail safely: missing or stale data degrades the affected evaluation only; demo data must never enter real analysis or historical records.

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
Increment 0 is a static, client-side UI foundation. No production feed, backend authentication, new financial algorithms or database is introduced. The existing calculator continues to work on manually entered values, regardless of demo/empty mode.

### 4.1 Component boundaries
| Component | Contract and responsibility |
| --- | --- |
| Application shell | Header, navigation, routes, responsive sidebar/drawer and content region. Owns layout state, not market calculations. |
| Preferences provider | System/light/dark theme, layout mode, indicator visibility, related-assets panel and display settings. Local persistence; calculator preferences preserved. |
| Presentation adapter | Deterministic demo fixtures or empty results. Supplies the same display contracts to all pages. No network calls. |
| Overview composition | Metric strip, chart workspace, related assets, ETF, news/events, order flow and intelligence summaries. Composes shared components. |
| Chart components | Consume timestamped candle/series data; manage visual range, crosshair, chart type, panes, visibility and expansion. Dispose resources on unmount. |
| Detail panel | Receives a metric or asset identity, opens drawer/sheet and links to a full view. Retains underlying page state. |
| Existing calculator | Reusable feature mounted on Calculators and Options Buying routes. One implementation and coherent draft/library state. No demo data injected into real saved plans. |
| Other pages | Market/report templates and clearly marked future capability placeholders, with navigation and available demo/empty views. |

### 4.2 Proposed source organisation
| Location | Responsibility |
| --- | --- |
| src/App.tsx, src/main.tsx | Composition root and entry point; preserve bootstrapping. |
| src/app/, src/layouts/, src/pages/ | Routing, providers, shell and page compositions. |
| src/components/, src/features/ | Shared display/chart primitives and feature components, including extracted calculator UI. |
| src/types/, src/mocks/, src/hooks/ | Display contracts, deterministic fixtures and reusable UI behaviour. |
| src/styles/, src/styles.css | Theme tokens, responsive layout and scoped legacy styles. |
| src/domain/, src/math/, src/risk/ | Preserve existing calculator contracts, validation and financial logic. |
| src/storage/, src/utils/, tests/ | Preserve calculator storage; isolate new preference storage; formatting and verification. |

Paths are proposed, not mandatory empty folders. Inspect the actual V2 source tree first and reuse existing components such as CalculatorResults and LegacyRecovery where present. Do not relocate financial files merely to match this table. Record material deviations.

<!-- page -->
## 5. Presentation data and UI state
### 5.1 Display contracts
Use small TypeScript display models in Increment 0; they are not the final common-feed schema or database schema.
| Model | Minimum information |
| --- | --- |
| MetricDisplay | Stable metric ID, asset, label, nullable numeric value, unit, change and comparison period, observation time, provider/scope, display status. |
| CandleDisplay | Asset, interval, timestamp and OHLCV values; ordered series with explicit gaps. |
| IndicatorSeries | ID, unit, timeframe, parameters, pane/overlay type and timestamped nullable points. |
| RelatedAssetDisplay | Asset identity, quote, unit, return period, trend series, market session and status. |
| ETFFlowDisplay / NewsDisplay | Session and provisional/final status, net/gross flows; or headline, relevance, event/publication time, source and original link. |
| SignalDisplay / LevelDisplay / ScenarioDisplay | Identity, timeframe, evidence references, status, limitations; fictional examples in demo mode only. |
| ReportDisplay | Report identity, generation and cutoff times, sections, evidence, quality and version; historical reports separate from live views. |

Null means unavailable; zero is a valid numeric observation. Use unambiguous ISO timestamps internally and IST by default in the interface. Label comparison periods and distinguish observation time from retrieval time. Synthetic data must be visibly marked and internally coherent across tiles, charts and quick details.

### 5.2 State and storage boundaries
Page-level controls own chart timeframe, selected asset and expansion. Global preferences own theme, navigation and display mode. Related-asset comparison timeframe is independent of the BTC chart. Indicator visibility does not control analytical processing. Use React state/context where sufficient; avoid a new global store unless justified.

Keep calculator storage and migration keys unchanged, including corrected V2 schema/version and existing theme preferences. New UI preference keys must be namespaced and versioned. Clearing calculator data must not clear unrelated settings. Use the same calculator state and storage implementation across both entry points; test route changes, loaded drafts and saved plans. Do not automatically migrate or discard existing records as part of UI work.

## 6. Technical choices for Increment 0
| Technology | Decision |
| --- | --- |
| React, TypeScript, Vite, CSS, Lucide | Retain existing stack and lockfile baseline. |
| React Router | Proposed for client routes and history; verify installed-version compatibility and direct links on static hosting. |
| Lightweight Charts | Proposed for financial candles, overlays and synchronised panes; verify supported APIs and licence/attribution obligations. |
| Recharts or simpler existing primitives | Proposed for non-financial charts; avoid redundant dependency if a small reusable component suffices. |
| Vitest; component/browser test tooling | Retain tests; add only compatible test tools needed for meaningful interaction checks. |

No library version is mandated. Verify peer dependencies, build, licence and required behaviour before adoption; do not perform broad dependency upgrades. Document the final selection and any scope impact.

<!-- page -->
## 7. Evolution of the data and analysis architecture
| Increment | Architectural change |
| --- | --- |
| 1A | Replace temporary presentation source with a common feed and data dictionary. Mock/manual adapters, validation, aligned timestamps and typed query/distribution interfaces. Research provider feasibility. |
| 1B | Add deterministic shared technical indicator functions over suitable candle/volume inputs. Publish derived series separately from raw observations. Define AES entries and tests before coding. |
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
Verify Increment 0 against its implementation specification: calculator parity and saved data, routing, accessible responsive shell, chart interactions, demo isolation, preference persistence and successful tests/build. Performance and availability targets in the SRS remain provisional; test under defined conditions before making claims.

Open decisions: final charting/routing dependencies; shared-feed schema and provider contracts (1A); indicator definitions and thresholds (1B onward); backend, persistence, access and costs (5–6); future analytics and strategies (7+). Calculator V2 release approval and exact post-audit baseline remain prerequisites. No new source code, API subscriptions or hosting changes are authorised by this document.

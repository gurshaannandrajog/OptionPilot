# OPTIONPILOT

## Development Roadmap

Bitcoin Market Intelligence & Trading Analysis Platform

OP-RM-001  •  Version 1.1  •  04 December 2026  •  Draft for review

### Revision history

| Version | Date | Summary |
| --- | --- | --- |
| 1.0 | 04 Dec 2026 | Initial roadmap: prerequisite recovery, incremental platform development, dependencies and verification gates. |
| 1.1 | 04 Dec 2026 | Updated current preparation status and release-gate wording; increment sequence unchanged. |

## 1. Planning principles

Baseline: Platform SRS Iteration 2 (v2.0, 04 Dec 2026; FR-001–108 and NFR-001–023). This roadmap defines sequence, not new product requirements. Detailed implementation specifications and the Analysis Engine Specification (AES) define the work and formulas for each increment.

Develop the existing application incrementally. Plan the current increment in depth, the next sufficiently for compatibility, and later work only at milestone level. SRS iterations, roadmap versions, platform increments and software release versions are independent. No calendar deadlines or release versions are assigned here.

## 2. Development sequence

Current status update (4 December 2026): Calculator V2 recovery and final audit corrections are complete; latest reported verification is 60 passing tests and successful production build. The project owner reports manual browser verification. V2 remains unreleased pending approved merge, automated release and production deployment. Platform Increment 0 remains planned and implementation has not started.

| Stage | Outcome | Status at issue |
| --- | --- | --- |
| Preparation | Calculator V2 stabilisation, audit and approved release; platform documentation | Audit pending; docs in progress at v1.0 issue |
| 0 | UI skeleton and calculator integration | Planned; UI decisions agreed |
| 1A | Common data feed network | Planned |
| 1B | Shared technical indicator engine | Planned |
| 2 | Futures calculations | Planned |
| 3 | Spot calculations | Planned |
| 4 | Options calculations | Planned |
| 5 | External API integration | Planned |
| 6 | Database and historical intelligence | Planned |
| 7+ | Remaining analysis, strategy, reporting, alerts and evaluation | Planned; sequence to refine |



## 3. Preparation and UI foundation

### Preparation — release baseline and documentation

Calculator V2 recovery is reported implemented locally on iteration-2, with 50 automated tests, successful build and desktop/mobile emulation. The original patch and recovery changes remain uncommitted; final independent audit is underway. Treat V2 as unreleased until approved.

- Resolve audit blockers; review the complete staged and unstaged diff, including new files; confirm manual acceptance and test evidence. Preserve AGENTS.md, Git history and existing release/rollback workflow.
- Obtain explicit approval for staging, commit, push, PR, merge, deployment and release as applicable; confirm preview/CI and rollback points.
- Consolidate the platform SRS, roadmap, development workflow, initial architecture, Increment 0 specification and project status. Keep calculator-specific SRS and recovery documents intact.
Exit gate: verified calculator baseline and approved current-increment documents. No platform implementation before baseline approval.

### Increment 0 — application foundation and UI skeleton

Goal: turn the existing calculator into a navigable, responsive platform while preserving its functionality. SRS focus: FR-051–055, 058–060, 063, 104–108; NFR-007, 013–015, 022–023. These are partial UI implementations, not full product acceptance.

- Application shell: shared header, collapsible desktop navigation, mobile drawer, routes, local preferences, light/dark/system theme (system default). BTC initially; extensible asset structure.
- Overview: Balanced default; Chart focus and Data focus. Compact metric strip, candlestick chart, related assets visible/collapsible on desktop, ETF flows, order flow, news summaries and expandable news, events, levels, scenarios and changes.
- Chart workspace: timeframe and indicator controls, synchronized panes, zoom/pan and expansion. Default volume, RSI, MACD, OBV and separate spot/futures CVD; selectable DMI (+DI, −DI, ADX) and other planned indicators. Use demonstration series, not new analysis algorithms.
- Reusable quick detail drawer/bottom sheet; market intelligence and report templates; strategy, research, alerts, health, profile and settings routes. Calculator accessible on its own page and in Options Buying through shared components.
- Switchable demo/empty modes with explicit status, source/time/unit fields and no misleading zeros. Keep demo data isolated. Defer live APIs, new calculations, database, backend authentication, automatic reports and advanced custom layouts.
Exit gate: approved Increment 0 specification implemented; responsive and keyboard checks; all intended navigation, chart and preference interactions verified; calculator and saved scenarios preserved; test/build pass and preview reviewed. Deliver UI components, mock presentation adapters and updated architecture/verification notes.



## 4. Shared data and calculation foundations

### Increment 1A — common data feed network

Depends on Increment 0 presentation interfaces. SRS focus: FR-010–017, 021, 101, 103–104; NFR-001–002, 007–008, 011, 019, 023.

- Define typed observation contracts and metric registry: asset, market, instrument, provider, exchange, timestamp, interval, unit, coverage, availability and provenance. Separate raw and derived values.
- Build provider-independent mock/manual adapters, validation, normalization, deduplication, freshness status and time alignment. Expose compatible query/distribution interfaces to UI and analytical consumers; distinguish demo from real observations.
- Declare required/optional inputs and missing-data behavior; do not couple calculations to visible charts. Keep schema compatible with future persistence and asynchronous ingestion.
- Perform early API feasibility research: endpoint coverage, units, data history, costs, licensing, refresh limits and fallbacks. No production API integration or database yet.
Exit gate: common feed specification and data dictionary approved; deterministic fixtures flow through shared interfaces to UI; tests cover units, timing, missing/invalid data and isolation. Provider assumptions and gaps documented.

### Increment 1B — common technical indicator engine

Depends on 1A. SRS focus: FR-024, 052–053, 102–104; NFR-002, 011–012. Define AES entries before implementation: formulas, input series, parameters, warm-up, units, edge cases and tests.

- Implement shared OHLCV-based indicators in approved batches: volume, RSI, MACD, OBV, SMA/EMA, ATR, DMI/ADX, VWAP, Bollinger Bands and Stochastic RSI. VWAP and volume profile must use appropriate data and explicitly stated assumptions.
- Expose calculated series through the shared interface; separate display toggles from calculation schedules. Actual aggressor-side CVD belongs to market-specific trade data processing, not an OHLCV proxy.
Exit gate: validated numerical fixtures/reference outputs, warm-up and missing-data handling, independent UI toggles, shared consumption by later engines; test/build pass.

## 5. Market calculation increments

| Increment | Scope and deliverable |
| --- | --- |
| 2 — Futures | OI, funding, futures CVD, volume, liquidations, change detection and price/positioning patterns. AES and tested futures calculations using shared feed fixtures. |
| 3 — Spot | Spot CVD, volume, demand/imbalance, price structure and spot/futures divergence. AES and tested spot calculations using shared inputs. |
| 4 — Options | IV, term structure, skew, chain positioning, Greeks, expected moves and expiry metrics. Reuse verified calculator math; AES and tested options calculations. |

Dependencies: 1A/1B precede market calculations; later modules reuse earlier outputs as needed. For each increment, approve metric-specific formulas, thresholds, evidence, units and test fixtures before implementation. No unvalidated signal is presented as a trade instruction. SRS focus: FR-023–035, 061–078 as relevant; full strategy evaluations follow later.



## 6. Integration and later capabilities

| Increment | Scope / completion condition |
| --- | --- |
| 5 — API integration | Connect approved providers to the common feed; validate actual endpoint data, quotas, source timestamps, session closures, fallback, licensing and error handling. Complete when supported live inputs reach calculation engines with verified provenance and freshness. Unsupported sources remain explicitly unavailable. |
| 6 — Database and history | Implement persistence for permitted time series, analysis snapshots, report versions, levels and scenario lifecycle; queries, comparisons, backfill, migrations, backup and recovery. Complete when historical records are reproducible and restore tests pass. |
| 7+ — Remaining features | Complete macro, news, ETF and on-chain analysis; combined patterns, regimes, levels/scenarios; scheduled/on-demand reports; strategy-specific evaluations; calendar, alerts, authentication, health, exports and evaluation/backtesting. Split into approved increments as needed. |

SRS focus: Increment 5 — FR-001–017, 096–097; Increment 6 — FR-018–022, 040–050; Increment 7+ — remaining analytical, reporting, strategy, monitoring and administration capabilities. These references indicate emphasis, not exclusive assignments. Full traceability and exact scope belong in each increment specification.

## 7. Common completion and release gates

| Gate | Evidence required |
| --- | --- |
| Plan and approve | Scope, SRS references, dependencies, acceptance criteria, AES/data specifications where relevant. |
| Implement | Existing project, feature/iteration branch, modular changes, preserved calculator and user data. Follow AGENTS.md. |
| Verify | Requirement coverage, regression and new tests, npm test and npm run build (npm.cmd on Windows if needed), appropriate UI/data checks; report actual failures and limits. |
| Review | Review diff and implementation report; resolve release blockers; record deferred issues and update verification records. |
| Release if approved | Explicitly authorize Git/release actions; CI, preview, package-version review, known-good rollback and production verification. The existing workflow creates the immutable version tag and GitHub Release after approved merge; do not duplicate it manually. |

## 8. Dependencies and open decisions

Data availability, licensing and budget are unverified; real-time marketwide CVD, liquidation heatmaps and CoinDCX-specific conventions may require paid or unavailable feeds. Validate early during 1A; refine in 5. Before persistent or live production operation, resolve backend/security, access control, retention, availability and cost. No live or demo data may be mistaken for one another. Service targets in the SRS remain provisional.

The roadmap adds no new financial formulas or validated thresholds. It records the agreed order and proposes milestone gates; exact future implementation scopes, versions and dates remain open. Review and revise this roadmap as increments finish.
